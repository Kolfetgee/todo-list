import { useEffect, useRef } from 'react';
import { MoonIcon, SunIcon } from './components/Icons';
import { StorageAlert } from './components/StorageAlert';
import { TodoForm } from './components/TodoForm';
import { TodoItemRow } from './components/TodoItemRow';
import { TodoToolbar } from './components/TodoToolbar';
import { UndoBanner } from './components/UndoBanner';
import { useTheme } from './hooks/useTheme';
import { useTodos } from './hooks/useTodos';
import type { FilterMode } from './types/todo';

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

function getEmptyMessage(filter: FilterMode, totalCount: number): string {
  if (totalCount === 0) {
    return 'Список задач пуст. Добавьте первую задачу выше.';
  }
  if (filter === 'active') {
    return 'Нет активных задач.';
  }
  if (filter === 'completed') {
    return 'Нет выполненных задач.';
  }
  return 'Список задач пуст.';
}

export function App() {
  const {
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
  } = useTodos();

  const { theme, toggleTheme } = useTheme();
  const newTodoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === '/' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !isEditableElement(event.target)
      ) {
        event.preventDefault();
        newTodoInputRef.current?.focus();
        return;
      }

      if (
        (event.ctrlKey || event.metaKey) &&
        !event.shiftKey &&
        !event.altKey &&
        event.key.toLowerCase() === 'z' &&
        undoSnapshot &&
        !isEditableElement(event.target)
      ) {
        event.preventDefault();
        undoLastDelete();
        return;
      }

      if (event.key === 'Escape' && undoSnapshot && !isEditableElement(event.target)) {
        dismissUndo();
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [dismissUndo, undoLastDelete, undoSnapshot]);

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">Задачи</h1>
        <button
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          aria-pressed={theme === 'dark'}
          aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
        >
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          <span>{theme === 'dark' ? 'Светлая' : 'Тёмная'}</span>
        </button>
      </header>

      <main className="workspace" aria-label="Управление задачами">
        {storageNotice && (
          <StorageAlert notice={storageNotice} onDismiss={dismissStorageNotice} />
        )}

        <TodoForm onAdd={addTodo} inputRef={newTodoInputRef} />

        <TodoToolbar
          filter={filter}
          counts={counts}
          onFilterChange={setFilter}
          onClearCompleted={clearCompleted}
        />

        {visibleTodos.length === 0 ? (
          <p className="empty-state">{getEmptyMessage(filter, todos.length)}</p>
        ) : (
          <ul className="todo-list" aria-label="Список задач">
            {visibleTodos.map((todo) => (
              <TodoItemRow
                key={todo.id}
                todo={todo}
                onToggle={toggleTodo}
                onUpdate={updateTodo}
                onDelete={deleteTodo}
              />
            ))}
          </ul>
        )}
      </main>

      <footer className="app-footer">
        <span className="shortcut-hint">
          <kbd>/</kbd> — новая задача
        </span>
        <span className="shortcut-hint">
          <kbd>Ctrl</kbd>+<kbd>Z</kbd> — отменить удаление
        </span>
      </footer>

      {undoSnapshot && (
        <UndoBanner
          snapshot={undoSnapshot}
          onUndo={undoLastDelete}
          onDismiss={dismissUndo}
        />
      )}
    </div>
  );
}

export default App;
