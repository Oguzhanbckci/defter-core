import {
  StorageReadError,
  StorageWriteError,
  type StorageAdapter,
} from '../storage/StorageAdapter';
import type { WorkspaceEventHandler, WorkspaceEventMap, WorkspaceEventName } from './events';
import { createSeedItems } from './seedData';
import { matchesQueryTr } from './turkishText';
import {
  CoreValidationError,
  type NoteItem,
  type TaskItem,
  type TaskStatusFilter,
  type WorkspaceItem,
} from './types';

export const ITEMS_STORAGE_KEY = 'defter:core:items:v1';
export const SEEDED_STORAGE_KEY = 'defter:core:seeded:v1';
export const CORRUPTED_BACKUP_KEY = 'defter:core:corrupted_backup';

const MAX_TITLE_LENGTH = 200;

export interface WorkspaceStoreOptions {
  seedOnEmpty?: boolean;
  now?: () => Date;
}

export interface WorkspaceSnapshot {
  items: readonly WorkspaceItem[];
  lastError: Error | null;
}

type Listener = () => void;

function isValidItem(value: unknown): value is WorkspaceItem {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const obj = value as Record<string, unknown>;
  if (
    typeof obj.id !== 'string' ||
    typeof obj.title !== 'string' ||
    typeof obj.createdAt !== 'string' ||
    typeof obj.updatedAt !== 'string'
  ) {
    return false;
  }
  if (obj.kind === 'note') {
    return typeof obj.content === 'string';
  }
  if (obj.kind === 'task') {
    return typeof obj.notes === 'string' && typeof obj.completed === 'boolean';
  }
  return false;
}

function generateId(prefix: 'note' | 'task'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Çekirdek not ve görev deposu.
 * Veri erişimini StorageAdapter üzerinden yapar ve değişiklikleri abonelere bildirir.
 */
export class WorkspaceStore {
  private readonly adapter: StorageAdapter;
  private readonly now: () => Date;
  private readonly listeners = new Set<Listener>();
  private readonly eventListeners = new Map<WorkspaceEventName, Set<(payload: never) => void>>();
  private items: WorkspaceItem[] = [];
  private lastError: Error | null = null;
  private snapshot: WorkspaceSnapshot;

  constructor(adapter: StorageAdapter, options: WorkspaceStoreOptions = {}) {
    this.adapter = adapter;
    this.now = options.now ?? (() => new Date());
    const seedOnEmpty = options.seedOnEmpty ?? true;
    this.load(seedOnEmpty);
    this.snapshot = { items: [...this.items], lastError: this.lastError };
  }

  private load(seedOnEmpty: boolean): void {
    let raw: string | null = null;
    try {
      raw = this.adapter.getItem(ITEMS_STORAGE_KEY);
    } catch (err) {
      this.lastError = err instanceof Error ? err : new StorageReadError();
      this.items = [];
      return;
    }

    if (raw !== null) {
      try {
        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed) || !parsed.every(isValidItem)) {
          throw new StorageReadError('Kayıtlı veri biçimi geçersiz. Güvenli boş liste açıldı.');
        }
        this.items = parsed;
      } catch (err) {
        this.lastError =
          err instanceof StorageReadError
            ? err
            : new StorageReadError('Kayıtlı veriler okunamadı. Bozuk veri yedeklendi.');
        try {
          this.adapter.setItem(CORRUPTED_BACKUP_KEY, raw);
        } catch {
          // Yedekleme başarısız olsa bile uygulama çalışmaya devam eder.
        }
        this.items = [];
      }
      return;
    }

    if (seedOnEmpty && this.adapter.getItem(SEEDED_STORAGE_KEY) !== '1') {
      const seeded = createSeedItems(this.now());
      this.items = seeded;
      try {
        this.adapter.setItem(ITEMS_STORAGE_KEY, JSON.stringify(seeded));
        this.adapter.setItem(SEEDED_STORAGE_KEY, '1');
      } catch (err) {
        this.lastError = err instanceof Error ? err : new StorageWriteError();
      }
    }
  }

  private updateSnapshot(): void {
    this.snapshot = { items: [...this.items], lastError: this.lastError };
  }

  private emit(): void {
    this.updateSnapshot();
    for (const listener of this.listeners) {
      listener();
    }
  }

  private persist(nextItems: WorkspaceItem[]): void {
    try {
      this.adapter.setItem(ITEMS_STORAGE_KEY, JSON.stringify(nextItems));
      this.items = nextItems;
      this.lastError = null;
      this.emit();
    } catch (err) {
      const writeErr = err instanceof Error ? err : new StorageWriteError();
      this.lastError = writeErr;
      this.emit();
      throw writeErr;
    }
  }

  private validateTitle(rawTitle: string): string {
    const cleaned = rawTitle.trim();
    if (!cleaned) {
      throw new CoreValidationError('Başlık boş bırakılamaz.');
    }
    if (cleaned.length > MAX_TITLE_LENGTH) {
      throw new CoreValidationError(`Başlık en fazla ${MAX_TITLE_LENGTH} karakter olabilir.`);
    }
    return cleaned;
  }

  private emitEvent<K extends WorkspaceEventName>(event: K, payload: WorkspaceEventMap[K]): void {
    const handlers = this.eventListeners.get(event);
    if (!handlers) {
      return;
    }
    for (const handler of [...handlers]) {
      try {
        (handler as WorkspaceEventHandler<K>)(payload);
      } catch {
        // Hatalı bir dinleyici çekirdek veri kaydını etkilememelidir.
      }
    }
  }

  onEvent<K extends WorkspaceEventName>(
    event: K,
    handler: WorkspaceEventHandler<K>,
  ): () => void {
    let set = this.eventListeners.get(event);
    if (!set) {
      set = new Set();
      this.eventListeners.set(event, set);
    }
    const wrapped = handler as (payload: never) => void;
    set.add(wrapped);
    return () => {
      set?.delete(wrapped);
    };
  }

  getNow(): Date {
    return this.now();
  }

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): WorkspaceSnapshot => {
    return this.snapshot;
  };

  getLastError(): Error | null {
    return this.lastError;
  }

  clearError(): void {
    if (this.lastError === null) {
      return;
    }
    this.lastError = null;
    this.emit();
  }

  getAllItems(): readonly WorkspaceItem[] {
    return this.items;
  }

  getItemById(id: string): WorkspaceItem | undefined {
    return this.items.find((item) => item.id === id);
  }

  getTasks(options: { status?: TaskStatusFilter; query?: string } = {}): TaskItem[] {
    const status = options.status ?? 'all';
    const query = options.query ?? '';
    return this.items
      .filter((item): item is TaskItem => item.kind === 'task')
      .filter((task) => {
        if (status === 'active') return !task.completed;
        if (status === 'completed') return task.completed;
        return true;
      })
      .filter((task) => matchesQueryTr(`${task.title} ${task.notes}`, query))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  getNotes(options: { query?: string } = {}): NoteItem[] {
    const query = options.query ?? '';
    return this.items
      .filter((item): item is NoteItem => item.kind === 'note')
      .filter((note) => matchesQueryTr(`${note.title} ${note.content}`, query))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  createTask(input: { title: string; notes?: string }): TaskItem {
    const title = this.validateTitle(input.title);
    const stamp = this.now().toISOString();
    const task: TaskItem = {
      id: generateId('task'),
      kind: 'task',
      title,
      notes: input.notes ?? '',
      completed: false,
      createdAt: stamp,
      updatedAt: stamp,
    };
    this.persist([task, ...this.items]);
    this.emitEvent('task:created', { item: task });
    return task;
  }

  toggleTask(id: string): TaskItem {
    const existing = this.items.find((item): item is TaskItem => item.kind === 'task' && item.id === id);
    if (!existing) {
      throw new CoreValidationError('Güncellenmek istenen görev bulunamadı.');
    }
    const updated: TaskItem = {
      ...existing,
      completed: !existing.completed,
      updatedAt: this.now().toISOString(),
    };
    this.persist(this.items.map((item) => (item.id === id ? updated : item)));
    this.emitEvent('task:toggled', { item: updated });
    return updated;
  }

  updateTask(id: string, patch: { title?: string; notes?: string; completed?: boolean }): TaskItem {
    const existing = this.items.find((item): item is TaskItem => item.kind === 'task' && item.id === id);
    if (!existing) {
      throw new CoreValidationError('Düzenlenmek istenen görev bulunamadı.');
    }
    const title = patch.title !== undefined ? this.validateTitle(patch.title) : existing.title;
    const updated: TaskItem = {
      ...existing,
      title,
      notes: patch.notes ?? existing.notes,
      completed: patch.completed ?? existing.completed,
      updatedAt: this.now().toISOString(),
    };
    this.persist(this.items.map((item) => (item.id === id ? updated : item)));
    this.emitEvent('task:updated', { item: updated });
    return updated;
  }

  deleteTask(id: string): void {
    const exists = this.items.some((item) => item.kind === 'task' && item.id === id);
    if (!exists) {
      throw new CoreValidationError('Silinmek istenen görev bulunamadı.');
    }
    this.persist(this.items.filter((item) => item.id !== id));
    this.emitEvent('task:deleted', { itemId: id });
  }

  createNote(input: { title: string; content?: string }): NoteItem {
    const title = this.validateTitle(input.title);
    const stamp = this.now().toISOString();
    const note: NoteItem = {
      id: generateId('note'),
      kind: 'note',
      title,
      content: input.content ?? '',
      createdAt: stamp,
      updatedAt: stamp,
    };
    this.persist([note, ...this.items]);
    this.emitEvent('note:created', { item: note });
    return note;
  }

  updateNote(id: string, patch: { title?: string; content?: string }): NoteItem {
    const existing = this.items.find((item): item is NoteItem => item.kind === 'note' && item.id === id);
    if (!existing) {
      throw new CoreValidationError('Düzenlenmek istenen not bulunamadı.');
    }
    const title = patch.title !== undefined ? this.validateTitle(patch.title) : existing.title;
    const updated: NoteItem = {
      ...existing,
      title,
      content: patch.content ?? existing.content,
      updatedAt: this.now().toISOString(),
    };
    this.persist(this.items.map((item) => (item.id === id ? updated : item)));
    this.emitEvent('note:updated', { item: updated });
    return updated;
  }

  deleteNote(id: string): void {
    const exists = this.items.some((item) => item.kind === 'note' && item.id === id);
    if (!exists) {
      throw new CoreValidationError('Silinmek istenen not bulunamadı.');
    }
    this.persist(this.items.filter((item) => item.id !== id));
    this.emitEvent('note:deleted', { itemId: id });
  }
}
