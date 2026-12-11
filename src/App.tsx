import { useCallback, useEffect, useRef } from 'react';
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
  return (
    (target instanceof HTMLInputElement && target.type === 'text') ||
    target instanceof HTMLTextAreaElement ||
    target.isContentEditable
  );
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
  const filterGroupRef = useRef<HTMLDivElement | null>(null);

  const focusSelectedFilter = useCallback(() => {
    filterGroupRef.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
  }, []);

  const preserveTaskFocus = (action: () => void) => {
    const activeElement = document.activeElement;
    action();
    window.requestAnimationFrame(() => {
      if (activeElement && !activeElement.isConnected && document.activeElement === document.body) {
        focusSelectedFilter();
      }
    });
  };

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
          aria-label={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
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
          filterGroupRef={filterGroupRef}
          counts={counts}
          onFilterChange={setFilter}
          onClearCompleted={() => preserveTaskFocus(clearCompleted)}
        />

        {visibleTodos.length === 0 ? (
          <p className="empty-state">{getEmptyMessage(filter, todos.length)}</p>
        ) : (
          <ul className="todo-list" aria-label="Список задач">
            {visibleTodos.map((todo) => (
              <TodoItemRow
                key={todo.id}
                todo={todo}
                onToggle={(id) => preserveTaskFocus(() => toggleTodo(id))}
                onUpdate={updateTodo}
                onDelete={(id) => preserveTaskFocus(() => deleteTodo(id))}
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
          onFocusLost={focusSelectedFilter}
        />
      )}
    </div>
  );
}

export default App;
