export interface TodoItem {
  id: string;
  title: string;
  completed: boolean;
  createdAt: number;
  updatedAt: number;
}

export type FilterMode = 'all' | 'active' | 'completed';

export type ThemeMode = 'light' | 'dark';

export interface StorageNotice {
  kind: 'read-corrupted' | 'read-unavailable' | 'write-failed';
  message: string;
}

export interface UndoSnapshot {
  deletedTodos: { todo: TodoItem; indexFromEnd: number }[];
  description: string;
}
