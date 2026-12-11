import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { TodoItem } from '../types/todo';
import { MAX_TODO_LENGTH, sanitizeTodoTitle, type ValidationResult } from '../utils/validation';

interface TodoItemRowProps {
  todo: TodoItem;
  onToggle: (id: string) => void;
  onUpdate: (id: string, title: string) => ValidationResult;
  onDelete: (id: string) => void;
}

export function TodoItemRow({ todo, onToggle, onUpdate, onDelete }: TodoItemRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(todo.title);
  const [error, setError] = useState<string | null>(null);
  const editInputRef = useRef<HTMLInputElement | null>(null);
  const editButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (isEditing) {
      editInputRef.current?.focus();
      editInputRef.current?.select();
    }
  }, [isEditing]);

  const startEditing = () => {
    setDraft(todo.title);
    setError(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setDraft(todo.title);
    setError(null);
    window.requestAnimationFrame(() => {
      editButtonRef.current?.focus();
    });
  };

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = onUpdate(todo.id, draft);
    if (!result.valid) {
      setError(result.error);
      editInputRef.current?.focus();
      return;
    }

    setIsEditing(false);
    setError(null);
    window.requestAnimationFrame(() => {
      editButtonRef.current?.focus();
    });
  };

  const handleEditKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      cancelEditing();
    }
  };

  if (isEditing) {
    const normalizedLength = sanitizeTodoTitle(draft).length;
    const isOverLimit = normalizedLength > MAX_TODO_LENGTH;
    const errorId = `edit-error-${todo.id}`;

    return (
      <li className="todo-row todo-row-editing">
        <form className="edit-form" onSubmit={handleSave} noValidate>
          <label className="sr-only" htmlFor={`edit-input-${todo.id}`}>
            Редактировать задачу
          </label>
          <div className="edit-form-row">
            <input
              ref={editInputRef}
              id={`edit-input-${todo.id}`}
              type="text"
              className="todo-input todo-input-edit"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                if (error) {
                  setError(null);
                }
              }}
              onKeyDown={handleEditKeyDown}
              aria-invalid={error !== null || isOverLimit}
              aria-describedby={error ? errorId : undefined}
              autoComplete="off"
            />
            <div className="edit-actions">
              <button type="submit" className="btn-primary btn-sm">
                Сохранить
              </button>
              <button type="button" className="btn-secondary btn-sm" onClick={cancelEditing}>
                Отмена
              </button>
            </div>
          </div>
          {error && (
            <p id={errorId} className="field-error" role="alert">
              {error}
            </p>
          )}
        </form>
      </li>
    );
  }

  return (
    <li className={todo.completed ? 'todo-row todo-row-completed' : 'todo-row'}>
      <label className="todo-check-label">
        <input
          type="checkbox"
          className="todo-checkbox"
          checked={todo.completed}
          onChange={() => onToggle(todo.id)}
          aria-label={
            todo.completed
              ? `Снять отметку выполнения с задачи «${todo.title}»`
              : `Отметить задачу «${todo.title}» выполненной`
          }
        />
      </label>

      <span className="todo-title" onDoubleClick={startEditing}>
        {todo.title}
      </span>

      <div className="todo-row-actions">
        <button
          ref={editButtonRef}
          type="button"
          className="btn-row"
          onClick={startEditing}
          aria-label={`Изменить задачу «${todo.title}»`}
        >
          Изменить
        </button>
        <button
          type="button"
          className="btn-row btn-row-danger"
          onClick={() => onDelete(todo.id)}
          aria-label={`Удалить задачу «${todo.title}»`}
        >
          Удалить
        </button>
      </div>
    </li>
  );
}
