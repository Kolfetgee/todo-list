import { describe, expect, it } from 'vitest';
import type { TodoItem } from '../types/todo';
import { loadTodos, saveTodos, TODOS_STORAGE_KEY } from './storage';

function createMockStorage(overrides: Partial<Storage> = {}): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
    ...overrides,
  };
}

describe('storage', () => {
  it('saves and loads valid todos without notices', () => {
    const storage = createMockStorage();
    const items: TodoItem[] = [
      {
        id: '1',
        title: 'Проверить сборку',
        completed: false,
        createdAt: 1000,
        updatedAt: 1000,
      },
    ];

    expect(saveTodos(items, storage)).toBeNull();
    expect(loadTodos(storage)).toEqual({
      todos: items,
      notice: null,
    });
  });

  it('handles corrupted JSON safely and returns a read-corrupted notice', () => {
    const storage = createMockStorage();
    storage.setItem(TODOS_STORAGE_KEY, '{not-valid-json');

    const result = loadTodos(storage);
    expect(result.todos).toEqual([]);
    expect(result.notice?.kind).toBe('read-corrupted');
  });

  it('handles non-array JSON safely', () => {
    const storage = createMockStorage();
    storage.setItem(TODOS_STORAGE_KEY, JSON.stringify({ hello: 'world' }));

    const result = loadTodos(storage);
    expect(result.todos).toEqual([]);
    expect(result.notice?.kind).toBe('read-corrupted');
  });

  it('recovers valid entries from a partially corrupted array', () => {
    const storage = createMockStorage();
    storage.setItem(
      TODOS_STORAGE_KEY,
      JSON.stringify([
        {
          id: 'ok-1',
          title: 'Валидная задача',
          completed: true,
          createdAt: 100,
          updatedAt: 100,
        },
        { id: '', title: 'Без id', completed: false, createdAt: 100, updatedAt: 100 },
        { id: 'bad-2', title: '   ', completed: false, createdAt: 100, updatedAt: 100 },
      ]),
    );

    const result = loadTodos(storage);
    expect(result.todos).toHaveLength(1);
    expect(result.todos[0].title).toBe('Валидная задача');
    expect(result.notice?.kind).toBe('read-corrupted');
    expect(result.notice?.message).toContain('(2)');
  });

  it('handles SecurityError on read gracefully', () => {
    const storage = createMockStorage({
      getItem() {
        throw new DOMException('Blocked', 'SecurityError');
      },
    });

    const result = loadTodos(storage);
    expect(result.todos).toEqual([]);
    expect(result.notice?.kind).toBe('read-unavailable');
  });

  it('handles QuotaExceededError on write gracefully', () => {
    const storage = createMockStorage({
      setItem() {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      },
    });

    const notice = saveTodos([], storage);
    expect(notice?.kind).toBe('write-failed');
    expect(notice?.message).toContain('лимит памяти');
  });
});
