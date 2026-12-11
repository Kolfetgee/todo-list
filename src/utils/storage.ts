import type { StorageNotice, ThemeMode, TodoItem } from '../types/todo';
import { MAX_TODO_LENGTH, sanitizeTodoTitle } from './validation';

export const TODOS_STORAGE_KEY = 'todo-app:items:v1';
export const THEME_STORAGE_KEY = 'todo-app:theme:v1';

export interface LoadTodosResult {
  todos: TodoItem[];
  notice: StorageNotice | null;
}

function getBrowserStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function isValidTodoItem(value: unknown): value is TodoItem {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;
  if (typeof record.id !== 'string' || record.id.trim().length === 0) {
    return false;
  }
  if (typeof record.title !== 'string') {
    return false;
  }
  const cleanTitle = sanitizeTodoTitle(record.title);
  if (cleanTitle.length === 0 || cleanTitle.length > MAX_TODO_LENGTH) {
    return false;
  }
  if (typeof record.completed !== 'boolean') {
    return false;
  }
  if (typeof record.createdAt !== 'number' || !Number.isFinite(record.createdAt)) {
    return false;
  }
  if (typeof record.updatedAt !== 'number' || !Number.isFinite(record.updatedAt)) {
    return false;
  }

  return true;
}

export function loadTodos(storageOverride?: Storage | null): LoadTodosResult {
  const storage = storageOverride === undefined ? getBrowserStorage() : storageOverride;

  if (!storage) {
    return {
      todos: [],
      notice: {
        kind: 'read-unavailable',
        message:
          'Хранилище браузера недоступно. Задачи сохраняются только до обновления страницы.',
      },
    };
  }

  let raw: string | null;
  try {
    raw = storage.getItem(TODOS_STORAGE_KEY);
  } catch {
    return {
      todos: [],
      notice: {
        kind: 'read-unavailable',
        message:
          'Не удалось прочитать localStorage. Задачи будут работать только в текущей сессии.',
      },
    };
  }

  if (raw === null) {
    return { todos: [], notice: null };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      todos: [],
      notice: {
        kind: 'read-corrupted',
        message:
          'Сохранённые данные повреждены и не могут быть прочитаны. Открыт пустой список.',
      },
    };
  }

  if (!Array.isArray(parsed)) {
    return {
      todos: [],
      notice: {
        kind: 'read-corrupted',
        message:
          'Формат данных в localStorage некорректен. Открыт пустой список.',
      },
    };
  }

  const validItems: TodoItem[] = [];
  let skippedCount = 0;

  for (const entry of parsed) {
    if (isValidTodoItem(entry)) {
      validItems.push({
        id: entry.id,
        title: sanitizeTodoTitle(entry.title),
        completed: entry.completed,
        createdAt: entry.createdAt,
        updatedAt: entry.updatedAt,
      });
    } else {
      skippedCount += 1;
    }
  }

  if (skippedCount > 0) {
    return {
      todos: validItems,
      notice: {
        kind: 'read-corrupted',
        message: `Часть сохранённых записей повреждена и пропущена (${skippedCount}).`,
      },
    };
  }

  return { todos: validItems, notice: null };
}

export function saveTodos(
  todos: TodoItem[],
  storageOverride?: Storage | null,
): StorageNotice | null {
  const storage = storageOverride === undefined ? getBrowserStorage() : storageOverride;

  if (!storage) {
    return {
      kind: 'write-failed',
      message:
        'Не удалось сохранить задачи: хранилище браузера недоступно.',
    };
  }

  try {
    storage.setItem(TODOS_STORAGE_KEY, JSON.stringify(todos));
    return null;
  } catch (error) {
    const isQuotaError =
      error instanceof DOMException &&
      (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED');

    return {
      kind: 'write-failed',
      message: isQuotaError
        ? 'Не удалось сохранить изменения: превышен лимит памяти localStorage.'
        : 'Не удалось сохранить изменения в localStorage. Изменения активны до перезагрузки страницы.',
    };
  }
}

export function loadTheme(storageOverride?: Storage | null): ThemeMode {
  const storage = storageOverride === undefined ? getBrowserStorage() : storageOverride;

  if (storage) {
    try {
      const saved = storage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch {
      // Fall back to system preference below.
    }
  }

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  }

  return 'light';
}

export function saveTheme(theme: ThemeMode, storageOverride?: Storage | null): void {
  const storage = storageOverride === undefined ? getBrowserStorage() : storageOverride;
  if (!storage) {
    return;
  }
  try {
    storage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Theme persistence failure is non-critical; UI still reflects selected theme in memory.
  }
}
