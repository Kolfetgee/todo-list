import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FilterMode, StorageNotice, TodoItem, UndoSnapshot } from '../types/todo';
import { formatClearedDescription } from '../utils/pluralize';
import { loadTodos, saveTodos } from '../utils/storage';
import { validateTodoTitle, type ValidationResult } from '../utils/validation';

const UNDO_TIMEOUT_MS = 6000;

function createTodoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `todo-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function useTodos() {
  const initialLoad = useMemo(() => loadTodos(), []);
  const [todos, setTodos] = useState<TodoItem[]>(initialLoad.todos);
  const todosRef = useRef<TodoItem[]>(initialLoad.todos);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [storageNotice, setStorageNotice] = useState<StorageNotice | null>(initialLoad.notice);
  const [undoSnapshot, setUndoSnapshot] = useState<UndoSnapshot | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  const clearUndoTimer = useCallback(() => {
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearUndoTimer();
    };
  }, [clearUndoTimer]);

  const commitTodos = useCallback((nextTodos: TodoItem[]) => {
    todosRef.current = nextTodos;
    setTodos(nextTodos);
    const writeNotice = saveTodos(nextTodos);
    if (writeNotice) {
      setStorageNotice(writeNotice);
    } else {
      setStorageNotice((current) => (current?.kind === 'write-failed' ? null : current));
    }
  }, []);

  const scheduleUndo = useCallback(
    (snapshot: UndoSnapshot) => {
      clearUndoTimer();
      setUndoSnapshot(snapshot);
      undoTimerRef.current = window.setTimeout(() => {
        setUndoSnapshot(null);
        undoTimerRef.current = null;
      }, UNDO_TIMEOUT_MS);
    },
    [clearUndoTimer],
  );

  const dismissUndo = useCallback(() => {
    clearUndoTimer();
    setUndoSnapshot(null);
  }, [clearUndoTimer]);

  const dismissStorageNotice = useCallback(() => {
    setStorageNotice(null);
  }, []);

  const addTodo = useCallback(
    (rawTitle: string): ValidationResult => {
      const validation = validateTodoTitle(rawTitle);
      if (!validation.valid) {
        return validation;
      }

      const now = Date.now();
      const nextItem: TodoItem = {
        id: createTodoId(),
        title: validation.value,
        completed: false,
        createdAt: now,
        updatedAt: now,
      };

      commitTodos([nextItem, ...todosRef.current]);
      return validation;
    },
    [commitTodos],
  );

  const toggleTodo = useCallback(
    (id: string) => {
      const now = Date.now();
      const nextTodos = todosRef.current.map((item) =>
        item.id === id ? { ...item, completed: !item.completed, updatedAt: now } : item,
      );
      commitTodos(nextTodos);
    },
    [commitTodos],
  );

  const updateTodo = useCallback(
    (id: string, rawTitle: string): ValidationResult => {
      const validation = validateTodoTitle(rawTitle);
      if (!validation.valid) {
        return validation;
      }

      const now = Date.now();
      const nextTodos = todosRef.current.map((item) =>
        item.id === id ? { ...item, title: validation.value, updatedAt: now } : item,
      );
      commitTodos(nextTodos);
      return validation;
    },
    [commitTodos],
  );

  const deleteTodo = useCallback(
    (id: string) => {
      const current = todosRef.current;
      const deletedTodos: UndoSnapshot['deletedTodos'] = [];
      const nextTodos = current.filter((todo, index) => {
        if (todo.id !== id) {
          return true;
        }
        deletedTodos.push({ todo, indexFromEnd: current.length - index - 1 });
        return false;
      });
      const target = deletedTodos[0]?.todo;
      if (!target) {
        return;
      }

      commitTodos(nextTodos);
      const shortTitle =
        target.title.length > 40 ? `${target.title.slice(0, 40)}…` : target.title;
      scheduleUndo({
        deletedTodos,
        description: `Задача «${shortTitle}» удалена`,
      });
    },
    [commitTodos, scheduleUndo],
  );

  const clearCompleted = useCallback(() => {
    const current = todosRef.current;
    const deletedTodos: UndoSnapshot['deletedTodos'] = [];
    const nextTodos = current.filter((todo, index) => {
      if (!todo.completed) {
        return true;
      }
      deletedTodos.push({ todo, indexFromEnd: current.length - index - 1 });
      return false;
    });
    if (deletedTodos.length === 0) {
      return;
    }

    commitTodos(nextTodos);
    scheduleUndo({
      deletedTodos,
      description: formatClearedDescription(deletedTodos.length),
    });
  }, [commitTodos, scheduleUndo]);

  const undoLastDelete = useCallback(() => {
    if (!undoSnapshot) {
      return;
    }
    const current = todosRef.current;
    const { deletedTodos } = undoSnapshot;
    const length = current.length + deletedTodos.length;
    const restored: TodoItem[] = [];
    let deletedIndex = 0;
    let currentIndex = 0;
    for (let index = 0; index < length; index += 1) {
      const deleted = deletedTodos[deletedIndex];
      // New tasks prepend to the list, so the distance from the end stays stable.
      if (deleted?.indexFromEnd === length - index - 1) {
        restored.push(deleted.todo);
        deletedIndex += 1;
      } else {
        restored.push(current[currentIndex]);
        currentIndex += 1;
      }
    }
    clearUndoTimer();
    setUndoSnapshot(null);
    commitTodos(restored);
  }, [clearUndoTimer, commitTodos, undoSnapshot]);

  const counts = useMemo(() => {
    let active = 0;
    let completed = 0;
    for (const item of todos) {
      if (item.completed) {
        completed += 1;
      } else {
        active += 1;
      }
    }
    return {
      all: todos.length,
      active,
      completed,
    };
  }, [todos]);

  const visibleTodos = useMemo(() => {
    if (filter === 'active') {
      return todos.filter((item) => !item.completed);
    }
    if (filter === 'completed') {
      return todos.filter((item) => item.completed);
    }
    return todos;
  }, [filter, todos]);

  return {
    todos,
    visibleTodos,
    filter,
    counts,
    storageNotice,
    undoSnapshot,
    setFilter,
    addTodo,
    toggleTodo,
    updateTodo,
    deleteTodo,
    clearCompleted,
    undoLastDelete,
    dismissUndo,
    dismissStorageNotice,
  };
}
