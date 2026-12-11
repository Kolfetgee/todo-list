export const MAX_TODO_LENGTH = 200;

export type ValidationResult =
  | { valid: true; value: string }
  | { valid: false; error: string };

/**
 * Normalizes user-entered text by removing ASCII control characters,
 * collapsing runs of whitespace into single spaces, and trimming edges.
 */
export function sanitizeTodoTitle(raw: string): string {
  // Remove control characters (C0 and DEL) while keeping printable Unicode characters.
  const withoutControls = raw.replace(/\p{Cc}/gu, ' ');
  return withoutControls.replace(/\s+/g, ' ').trim();
}

export function validateTodoTitle(raw: string): ValidationResult {
  const value = sanitizeTodoTitle(raw);

  if (value.length === 0) {
    return {
      valid: false,
      error: 'Введите текст задачи.',
    };
  }

  if (value.length > MAX_TODO_LENGTH) {
    return {
      valid: false,
      error: `Текст задачи не должен превышать ${MAX_TODO_LENGTH} символов (сейчас ${value.length}).`,
    };
  }

  return { valid: true, value };
}
