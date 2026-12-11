import { describe, expect, it } from 'vitest';
import { MAX_TODO_LENGTH, sanitizeTodoTitle, validateTodoTitle } from './validation';
import { formatClearedDescription, formatRemainingCount } from './pluralize';

describe('validation', () => {
  it('rejects empty and whitespace-only strings', () => {
    expect(validateTodoTitle('')).toEqual({
      valid: false,
      error: 'Введите текст задачи.',
    });
    expect(validateTodoTitle('   \t\n  ')).toEqual({
      valid: false,
      error: 'Введите текст задачи.',
    });
  });

  it('normalizes whitespace and strips ASCII control characters', () => {
    expect(sanitizeTodoTitle('  Купить\u0000\u0007   молоко\nи хлеб  ')).toBe(
      'Купить молоко и хлеб',
    );
  });

  it('accepts titles up to MAX_TODO_LENGTH and rejects longer titles', () => {
    const exactLimit = 'a'.repeat(MAX_TODO_LENGTH);
    expect(validateTodoTitle(exactLimit)).toEqual({
      valid: true,
      value: exactLimit,
    });

    const overLimit = 'a'.repeat(MAX_TODO_LENGTH + 1);
    const result = validateTodoTitle(overLimit);
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toContain(String(MAX_TODO_LENGTH));
    }
  });

  it('preserves HTML-like strings as plain text without stripping meaningful characters', () => {
    const payload = '<script>alert("xss")</script>';
    expect(validateTodoTitle(payload)).toEqual({
      valid: true,
      value: payload,
    });
  });
});

describe('pluralize', () => {
  it('formats Russian remaining task counts accurately', () => {
    expect(formatRemainingCount(0)).toBe('Нет активных задач');
    expect(formatRemainingCount(1)).toBe('Осталась 1 задача');
    expect(formatRemainingCount(2)).toBe('Осталось 2 задачи');
    expect(formatRemainingCount(5)).toBe('Осталось 5 задач');
    expect(formatRemainingCount(11)).toBe('Осталось 11 задач');
    expect(formatRemainingCount(21)).toBe('Осталась 21 задача');
  });

  it('formats Russian cleared task descriptions accurately', () => {
    expect(formatClearedDescription(1)).toBe('Удалена 1 выполненная задача');
    expect(formatClearedDescription(3)).toBe('Удалены 3 выполненные задачи');
    expect(formatClearedDescription(5)).toBe('Удалено 5 выполненных задач');
  });
});
