function getRussianPluralForm(count: number, one: string, few: string, many: string): string {
  const abs = Math.abs(count) % 100;
  const lastDigit = abs % 10;

  if (abs > 10 && abs < 20) {
    return many;
  }
  if (lastDigit === 1) {
    return one;
  }
  if (lastDigit >= 2 && lastDigit <= 4) {
    return few;
  }
  return many;
}

export function formatRemainingCount(count: number): string {
  if (count === 0) {
    return 'Нет активных задач';
  }
  const verb = getRussianPluralForm(count, 'Осталась', 'Осталось', 'Осталось');
  const noun = getRussianPluralForm(count, 'задача', 'задачи', 'задач');
  return `${verb} ${count} ${noun}`;
}

export function formatClearedDescription(count: number): string {
  const verb = getRussianPluralForm(count, 'Удалена', 'Удалены', 'Удалено');
  const adj = getRussianPluralForm(count, 'выполненная', 'выполненные', 'выполненных');
  const noun = getRussianPluralForm(count, 'задача', 'задачи', 'задач');
  return `${verb} ${count} ${adj} ${noun}`;
}
