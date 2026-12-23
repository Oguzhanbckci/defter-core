export interface NoteItem {
  id: string;
  kind: 'note';
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskItem {
  id: string;
  kind: 'task';
  title: string;
  notes: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export type WorkspaceItem = NoteItem | TaskItem;

export type TaskStatusFilter = 'all' | 'active' | 'completed';

export class CoreValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CoreValidationError';
  }
}
