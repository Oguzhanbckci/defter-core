import type { ReactNode } from 'react';
import {
  type NoteItem,
  type TaskItem,
  type WorkspaceEventHandler,
  type WorkspaceEventName,
  type WorkspaceItem,
  type WorkspaceStore,
} from '../core';
import type {
  DefterPlugin,
  ExtensionSlotName,
  PluginContext,
  PluginManifest,
  SlotRenderContext,
  SlotRenderer,
} from '../plugin-api';
import { ScopedStorage, type StorageAdapter } from '../storage';
import { PluginLifecycleError } from './errors';
import { PluginRegistry } from './PluginRegistry';

export const PLUGIN_STATES_STORAGE_KEY = 'defter:plugins:enabled:v1';

export type PluginStatus = 'enabled' | 'disabled' | 'error' | 'incompatible';

export interface PluginDescriptor {
  readonly id: string;
  readonly manifest: PluginManifest;
  readonly status: PluginStatus;
  readonly errorMessage: string | null;
  readonly renderMarginPreview?: (ink: string) => ReactNode;
  readonly renderPreview?: (ink: string) => ReactNode;
}

export interface RenderedSlotItem {
  readonly pluginId: string;
  readonly pluginName: string;
  readonly ink: string;
  readonly inkText: string;
  readonly inkAccent: string;
  readonly content: ReactNode;
}

export interface RenderedSlotResult {
  readonly items: RenderedSlotItem[];
  readonly pluginNames: string[];
}

export interface PluginManagerSnapshot {
  readonly revision: number;
  readonly descriptors: readonly PluginDescriptor[];
  readonly lastError: string | null;
}

interface RegisteredSlotEntry {
  pluginId: string;
  pluginName: string;
  ink: string;
  inkText: string;
  inkAccent: string;
  renderer: SlotRenderer;
}

interface NamedTransform<T> {
  pluginId: string;
  id: string;
  fn: T;
}

type Listener = () => void;

/**
 * Eklenti yaşam döngüsünü, etkinleştirme/devre dışı bırakma durumlarını,
 * arayüz yuvalarını, filtre/sıralayıcıları ve eklenti bazlı hata izolasyonunu yönetir.
 */
export class PluginManager {
  private readonly registry: PluginRegistry;
  private readonly store: WorkspaceStore;
  private readonly storageAdapter: StorageAdapter;
  private readonly listeners = new Set<Listener>();

  private readonly states = new Map<string, PluginStatus>();
  private readonly errors = new Map<string, string | null>();
  private readonly slotEntries = new Map<ExtensionSlotName, RegisteredSlotEntry[]>();
  private readonly eventCleanups = new Map<string, Array<() => void>>();
  private readonly taskFilters: Array<NamedTransform<(task: TaskItem) => boolean>> = [];
  private readonly noteFilters: Array<NamedTransform<(note: NoteItem) => boolean>> = [];
  private readonly taskSorters: Array<NamedTransform<(a: TaskItem, b: TaskItem) => number>> = [];
  private readonly searchExtractors: Array<NamedTransform<(item: WorkspaceItem) => string>> = [];

  private revision = 0;
  private initialized = false;
  private lastError: string | null = null;
  private snapshot: PluginManagerSnapshot = { revision: 0, descriptors: [], lastError: null };

  constructor(
    registry: PluginRegistry,
    store: WorkspaceStore,
    storageAdapter: StorageAdapter,
  ) {
    this.registry = registry;
    this.store = store;
    this.storageAdapter = storageAdapter;
  }

  private readPersistedStates(): Record<string, boolean> {
    let raw: string | null = null;
    try {
      raw = this.storageAdapter.getItem(PLUGIN_STATES_STORAGE_KEY);
    } catch (err) {
      this.lastError =
        err instanceof Error ? err.message : 'Eklenti durumları yerel depolamadan okunamadı.';
      return {};
    }
    if (!raw) {
      return {};
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, boolean>;
      }
    } catch {
      // Bozuk durum kaydı durumunda varsayılan ayarlara dönülür.
    }
    return {};
  }

  private persistStates(): void {
    const map: Record<string, boolean> = {};
    for (const plugin of this.registry.getAllPlugins()) {
      map[plugin.manifest.id] = this.states.get(plugin.manifest.id) === 'enabled';
    }
    try {
      this.storageAdapter.setItem(PLUGIN_STATES_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // Yazma hatası çekirdeği düşürmemeli.
    }
  }

  private emitChange(): void {
    this.revision += 1;
    this.snapshot = {
      revision: this.revision,
      descriptors: this.buildDescriptors(),
      lastError: this.lastError,
    };
    for (const listener of this.listeners) {
      listener();
    }
  }

  private buildDescriptors(): PluginDescriptor[] {
    const registered: PluginDescriptor[] = this.registry.getAllPlugins().map((plugin) => ({
      id: plugin.manifest.id,
      manifest: plugin.manifest,
      status: this.states.get(plugin.manifest.id) ?? 'disabled',
      errorMessage: this.errors.get(plugin.manifest.id) ?? null,
      renderMarginPreview: plugin.renderMarginPreview?.bind(plugin),
      renderPreview: plugin.renderPreview?.bind(plugin),
    }));

    const rejected: PluginDescriptor[] = this.registry.getRejectedPlugins().map((entry) => ({
      id: entry.manifest.id,
      manifest: entry.manifest,
      status: 'incompatible',
      errorMessage: entry.reason,
    }));

    return [...registered, ...rejected];
  }

  private cleanupRegistrations(pluginId: string): void {
    for (const [slot, entries] of this.slotEntries.entries()) {
      const remaining = entries.filter((entry) => entry.pluginId !== pluginId);
      if (remaining.length > 0) {
        this.slotEntries.set(slot, remaining);
      } else {
        this.slotEntries.delete(slot);
      }
    }

    const cleanups = this.eventCleanups.get(pluginId);
    if (cleanups) {
      for (const unsubscribe of cleanups) {
        unsubscribe();
      }
      this.eventCleanups.delete(pluginId);
    }

    for (let i = this.taskFilters.length - 1; i >= 0; i -= 1) {
      if (this.taskFilters[i].pluginId === pluginId) this.taskFilters.splice(i, 1);
    }
    for (let i = this.noteFilters.length - 1; i >= 0; i -= 1) {
      if (this.noteFilters[i].pluginId === pluginId) this.noteFilters.splice(i, 1);
    }
    for (let i = this.taskSorters.length - 1; i >= 0; i -= 1) {
      if (this.taskSorters[i].pluginId === pluginId) this.taskSorters.splice(i, 1);
    }
    for (let i = this.searchExtractors.length - 1; i >= 0; i -= 1) {
      if (this.searchExtractors[i].pluginId === pluginId) this.searchExtractors.splice(i, 1);
    }
  }

  private createContext(plugin: DefterPlugin): PluginContext {
    const { manifest } = plugin;
    const scoped = new ScopedStorage(this.storageAdapter, manifest.id);
    const declaredSlots = new Set<ExtensionSlotName>(manifest.slots);

    const notifyChange = () => this.emitChange();

    const registerSlot = (slot: ExtensionSlotName, renderer: SlotRenderer) => {
      if (!declaredSlots.has(slot)) {
        throw new PluginLifecycleError(
          `"${manifest.id}" eklentisi manifestte beyan etmediği "${slot}" yuvasını kullanmaya çalıştı.`,
        );
      }
      const list = this.slotEntries.get(slot) ?? [];
      list.push({
        pluginId: manifest.id,
        pluginName: manifest.name,
        ink: manifest.ink,
        inkText: manifest.inkText ?? '#FFFFFF',
        inkAccent: manifest.inkAccent ?? manifest.ink,
        renderer,
      });
      this.slotEntries.set(slot, list);
    };

    const events = {
      on: <K extends WorkspaceEventName>(event: K, handler: WorkspaceEventHandler<K>) => {
        const unsubscribe = this.store.onEvent(event, handler);
        const list = this.eventCleanups.get(manifest.id) ?? [];
        list.push(unsubscribe);
        this.eventCleanups.set(manifest.id, list);
        return unsubscribe;
      },
    };

    return {
      manifest,
      storage: {
        get: <T,>(key: string, fallback: T) => {
          try {
            return scoped.get(key, fallback);
          } catch (err) {
            this.lastError =
              err instanceof Error ? err.message : 'Eklenti verisi okunamadı.';
            throw err;
          }
        },
        set: <T,>(key: string, value: T) => {
          try {
            scoped.set(key, value);
            notifyChange();
          } catch (err) {
            this.lastError =
              err instanceof Error ? err.message : 'Değişiklik kaydedilemedi. Depolama alanı dolu olabilir.';
            notifyChange();
            throw err;
          }
        },
        remove: (key: string) => {
          try {
            scoped.remove(key);
            notifyChange();
          } catch (err) {
            this.lastError =
              err instanceof Error ? err.message : 'Eklenti verisi silinemedi.';
            notifyChange();
            throw err;
          }
        },
        keys: () => scoped.keys(),
      },
      workspace: {
        getAllItems: () => this.store.getAllItems(),
        getTasks: () => this.store.getTasks(),
        getNotes: () => this.store.getNotes(),
        getItemById: (id: string) => this.store.getItemById(id),
        getNow: () => this.store.getNow(),
      },
      events,
      registerSlot,
      registerTaskFilter: (id, predicate) => {
        this.taskFilters.push({ pluginId: manifest.id, id, fn: predicate });
      },
      registerNoteFilter: (id, predicate) => {
        this.noteFilters.push({ pluginId: manifest.id, id, fn: predicate });
      },
      registerTaskSorter: (id, comparator) => {
        this.taskSorters.push({ pluginId: manifest.id, id, fn: comparator });
      },
      registerSearchText: (id, extractor) => {
        this.searchExtractors.push({ pluginId: manifest.id, id, fn: extractor });
      },
      reportError: (message: string) => {
        this.lastError = message;
        notifyChange();
      },
      notifyChange,
    };
  }

  initialize(): void {
    if (this.initialized) {
      return;
    }
    this.initialized = true;
    const persisted = this.readPersistedStates();

    for (const plugin of this.registry.getAllPlugins()) {
      const id = plugin.manifest.id;
      const shouldEnable = persisted[id] ?? plugin.manifest.defaultEnabled ?? true;
      if (shouldEnable) {
        this.activateInternal(plugin, false);
      } else {
        this.states.set(id, 'disabled');
        this.errors.set(id, null);
      }
    }
    this.emitChange();
  }

  private activateInternal(plugin: DefterPlugin, shouldPersist: boolean): boolean {
    const id = plugin.manifest.id;
    this.cleanupRegistrations(id);
    const context = this.createContext(plugin);
    try {
      plugin.activate(context);
      this.states.set(id, 'enabled');
      this.errors.set(id, null);
      if (shouldPersist) {
        this.persistStates();
        this.emitChange();
      }
      return true;
    } catch (err) {
      this.cleanupRegistrations(id);
      this.states.set(id, 'error');
      this.errors.set(
        id,
        err instanceof Error ? err.message : 'Eklenti etkinleştirilirken beklenmeyen hata oluştu.',
      );
      if (shouldPersist) {
        this.persistStates();
        this.emitChange();
      }
      return false;
    }
  }

  enablePlugin(id: string): boolean {
    const plugin = this.registry.getPlugin(id);
    if (!plugin) {
      throw new PluginLifecycleError(`"${id}" kimlikli eklenti kayıt defterinde bulunamadı.`);
    }
    return this.activateInternal(plugin, true);
  }

  disablePlugin(id: string): void {
    const plugin = this.registry.getPlugin(id);
    if (!plugin) {
      throw new PluginLifecycleError(`"${id}" kimlikli eklenti kayıt defterinde bulunamadı.`);
    }
    if (this.states.get(id) === 'enabled') {
      try {
        plugin.deactivate?.();
      } catch {
        // Kapatma hatası çekirdek uygulamayı etkilememelidir.
      }
    }
    // Not: ScopedStorage (defter:ns:<id>:*) verileri silinmez; eklenti tekrar açılınca korunur.
    this.cleanupRegistrations(id);
    this.states.set(id, 'disabled');
    this.errors.set(id, null);
    this.persistStates();
    this.emitChange();
  }

  togglePlugin(id: string): boolean {
    if (this.states.get(id) === 'enabled') {
      this.disablePlugin(id);
      return false;
    }
    return this.enablePlugin(id);
  }

  isEnabled(id: string): boolean {
    return this.states.get(id) === 'enabled';
  }

  getPluginStatus(id: string): PluginStatus | undefined {
    return this.states.get(id);
  }

  getPluginDescriptors(): readonly PluginDescriptor[] {
    return this.snapshot.descriptors;
  }

  getCompatibleCount(): number {
    return this.registry.getAllPlugins().length;
  }

  getEnabledCount(): number {
    let count = 0;
    for (const status of this.states.values()) {
      if (status === 'enabled') count += 1;
    }
    return count;
  }

  renderSlot(
    slot: ExtensionSlotName,
    ctx: Omit<SlotRenderContext, 'ink'>,
  ): RenderedSlotResult {
    const entries = this.slotEntries.get(slot);
    if (!entries || entries.length === 0) {
      return { items: [], pluginNames: [] };
    }

    const items: RenderedSlotItem[] = [];
    const pluginNames: string[] = [];

    for (const entry of entries) {
      if (!pluginNames.includes(entry.pluginName)) {
        pluginNames.push(entry.pluginName);
      }
      try {
        const rendered = entry.renderer({ ...ctx, ink: entry.ink });
        if (rendered !== null && rendered !== undefined && rendered !== false) {
          items.push({
            pluginId: entry.pluginId,
            pluginName: entry.pluginName,
            ink: entry.ink,
            inkText: entry.inkText,
            inkAccent: entry.inkAccent,
            content: rendered,
          });
        }
      } catch {
        // Hatalı bir yuva üreteci arayüzü çökertmez.
      }
    }

    return { items, pluginNames };
  }

  applyTaskTransforms(tasks: TaskItem[]): TaskItem[] {
    let result = [...tasks];
    for (const filter of this.taskFilters) {
      try {
        result = result.filter((task) => filter.fn(task));
      } catch {
        // Hatalı filtre atlanır.
      }
    }
    for (const sorter of this.taskSorters) {
      try {
        result = [...result].sort(sorter.fn);
      } catch {
        // Hatalı sıralayıcı atlanır.
      }
    }
    return result;
  }

  recordRenderError(pluginId: string, message: string): void {
    if (!this.registry.has(pluginId) || this.states.get(pluginId) !== 'enabled') {
      return;
    }
    if (this.errors.get(pluginId) === message) {
      return;
    }
    this.errors.set(pluginId, message);
    this.emitChange();
  }

  getLastError(): string | null {
    return this.lastError;
  }

  clearError(): void {
    if (this.lastError === null) {
      return;
    }
    this.lastError = null;
    this.emitChange();
  }

  getSearchableText(item: WorkspaceItem): string {
    const parts: string[] = [];
    for (const extractor of this.searchExtractors) {
      try {
        const text = extractor.fn(item);
        if (text) {
          parts.push(text);
        }
      } catch {
        // Hatalı arama metni üreticisi çekirdek aramayı bozmaz.
      }
    }
    return parts.join(' ');
  }

  applyNoteTransforms(notes: NoteItem[]): NoteItem[] {
    let result = [...notes];
    for (const filter of this.noteFilters) {
      try {
        result = result.filter((note) => filter.fn(note));
      } catch {
        // Hatalı filtre atlanır.
      }
    }
    return result;
  }

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): PluginManagerSnapshot => {
    return this.snapshot;
  };
}
