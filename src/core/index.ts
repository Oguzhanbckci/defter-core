export {
  type WorkspaceEventHandler,
  type WorkspaceEventMap,
  type WorkspaceEventName,
} from './events';
export {
  CORRUPTED_BACKUP_KEY,
  ITEMS_STORAGE_KEY,
  SEEDED_STORAGE_KEY,
  WorkspaceStore,
  type WorkspaceSnapshot,
  type WorkspaceStoreOptions,
} from './WorkspaceStore';
export { createSeedItems } from './seedData';
export {
  formatFullTodayTr,
  formatShortDateTr,
  matchesQueryTr,
  normalizeTr,
} from './turkishText';
export {
  CoreValidationError,
  type NoteItem,
  type TaskItem,
  type TaskStatusFilter,
  type WorkspaceItem,
} from './types';

export const CORE_LAYER_VERSION = '0.2.0';
