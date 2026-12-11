import { useState, type FormEvent, type KeyboardEvent, type RefObject } from 'react';
import { MAX_TODO_LENGTH, sanitizeTodoTitle, type ValidationResult } from '../utils/validation';

interface TodoFormProps {
  onAdd: (title: string) => ValidationResult;
  inputRef: RefObject<HTMLInputElement | null>;
}

const COUNTER_THRESHOLD = 150;

export function TodoForm({ onAdd, inputRef }: TodoFormProps) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  const normalizedLength = sanitizeTodoTitle(draft).length;
  const showCounter = normalizedLength >= COUNTER_THRESHOLD;
  const isOverLimit = normalizedLength > MAX_TODO_LENGTH;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = onAdd(draft);
    if (!result.valid) {
      setError(result.error);
      inputRef.current?.focus();
      return;
    }

    setDraft('');
    setError(null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && (draft.length > 0 || error !== null)) {
      event.preventDefault();
      setDraft('');
      setError(null);
    }
  };

  const describedByIds = [
    error ? 'todo-input-error' : null,
    showCounter ? 'todo-input-counter' : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <form className="todo-form" onSubmit={handleSubmit} noValidate>
      <label className="sr-only" htmlFor="new-todo-input">
        Новая задача
      </label>
      <div className="todo-form-row">
        <input
          ref={inputRef}
          id="new-todo-input"
          name="title"
          type="text"
          className="todo-input"
          placeholder="Новая задача"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            if (error) {
              setError(null);
            }
          }}
          onKeyDown={handleKeyDown}
          aria-invalid={error !== null || isOverLimit}
          aria-describedby={describedByIds || undefined}
          autoComplete="off"
        />
        <button type="submit" className="btn-primary">
          Добавить
        </button>
      </div>

      {(error || showCounter) && (
        <div className="todo-form-feedback">
          {error ? (
            <p id="todo-input-error" className="field-error" role="alert">
              {error}
            </p>
          ) : (
            <span />
          )}
          {showCounter && (
            <span
              id="todo-input-counter"
              className={isOverLimit ? 'char-counter char-counter-over' : 'char-counter'}
              aria-live="polite"
            >
              {normalizedLength}/{MAX_TODO_LENGTH}
            </span>
          )}
        </div>
      )}
    </form>
  );
}
