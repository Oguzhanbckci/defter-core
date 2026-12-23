import type { NoteItem, TaskItem } from './types';

export interface WorkspaceEventMap {
  'task:created': { item: TaskItem };
  'task:updated': { item: TaskItem };
  'task:toggled': { item: TaskItem };
  'task:deleted': { itemId: string };
  'note:created': { item: NoteItem };
  'note:updated': { item: NoteItem };
  'note:deleted': { itemId: string };
}

export type WorkspaceEventName = keyof WorkspaceEventMap;

export type WorkspaceEventHandler<K extends WorkspaceEventName> = (
  payload: WorkspaceEventMap[K],
) => void;
