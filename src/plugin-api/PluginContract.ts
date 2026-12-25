import type { ReactNode } from 'react';
import type {
  NoteItem,
  TaskItem,
  WorkspaceEventHandler,
  WorkspaceEventName,
  WorkspaceItem,
} from '../core';

export const SUPPORTED_PLUGIN_API_VERSION = '1.0.0';

export type ExtensionSlotName =
  | 'task.margin'
  | 'task.meta'
  | 'note.meta'
  | 'editor.fields'
  | 'list.toolbar'
  | 'today.aside';

export const ALL_EXTENSION_SLOTS: readonly ExtensionSlotName[] = [
  'task.margin',
  'task.meta',
  'note.meta',
  'editor.fields',
  'list.toolbar',
  'today.aside',
];

export interface PluginManifest {
  /** Benzersiz eklenti kimliği (kebab-case, örn. "tag-plugin"). */
  readonly id: string;
  readonly name: string;
  readonly version: string;
  /** Eklentinin hedeflediği Plugin API sürümü. */
  readonly apiVersion: string;
  readonly description: string;
  /** Eklentiye ait ana yüzey / baskı rengi (#RRGGBB). */
  readonly ink: string;
  /** Ana renk dolgusu üzerinde kullanılacak okunabilir yazı rengi (#RRGGBB). */
  readonly inkText?: string;
  /** Başlık, çizgi ve kenarlıklar için koyu vurgu rengi (#RRGGBB). */
  readonly inkAccent?: string;
  /** Eklentinin bağlanmayı beyan ettiği arayüz yuvaları. */
  readonly slots: readonly ExtensionSlotName[];
  readonly defaultEnabled?: boolean;
}

export interface SlotRenderContext {
  task?: TaskItem;
  note?: NoteItem;
  targetItem?: WorkspaceItem;
  view: 'today' | 'tasks' | 'notes' | 'plugins';
  ink: string;
  onSelectTask?: (taskId: string) => void;
  onSelectNote?: (noteId: string) => void;
}

export type SlotRenderer = (ctx: SlotRenderContext) => ReactNode;

export interface ReadonlyWorkspaceAccess {
  getAllItems(): readonly WorkspaceItem[];
  getTasks(): TaskItem[];
  getNotes(): NoteItem[];
  getItemById(id: string): WorkspaceItem | undefined;
  getNow(): Date;
}

export interface PluginStorageAccess {
  get<T>(key: string, fallback: T): T;
  set<T>(key: string, value: T): void;
  remove(key: string): void;
  keys(): string[];
}

export interface PluginEventsAccess {
  on<K extends WorkspaceEventName>(event: K, handler: WorkspaceEventHandler<K>): () => void;
}

export interface PluginContext {
  readonly manifest: PluginManifest;
  readonly storage: PluginStorageAccess;
  readonly workspace: ReadonlyWorkspaceAccess;
  readonly events: PluginEventsAccess;
  registerSlot(slot: ExtensionSlotName, renderer: SlotRenderer): void;
  registerTaskFilter(id: string, predicate: (task: TaskItem) => boolean): void;
  registerNoteFilter(id: string, predicate: (note: NoteItem) => boolean): void;
  registerTaskSorter(id: string, comparator: (a: TaskItem, b: TaskItem) => number): void;
  registerSearchText(id: string, extractor: (item: WorkspaceItem) => string): void;
  reportError(message: string): void;
  notifyChange(): void;
}

export interface DefterPlugin {
  readonly manifest: PluginManifest;
  activate(context: PluginContext): void;
  deactivate?(): void;
  /** Eklentiler ekranındaki örnek görev satırında onay kutusundan önce sol kenar önizlemesi üretir. */
  renderMarginPreview?(ink: string): ReactNode;
  /** Eklentiler ekranındaki örnek görev satırında başlıktan sonra canlı önizleme üretir. */
  renderPreview?(ink: string): ReactNode;
}
