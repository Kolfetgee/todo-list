import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from './App';
import { TODOS_STORAGE_KEY } from './utils/storage';

describe('App integration', () => {
  it('adds, toggles, edits, filters, deletes, and undoes tasks', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByLabelText('Новая задача');
    const addButton = screen.getByRole('button', { name: 'Добавить' });

    // Empty submission shows validation alert
    await user.click(addButton);
    expect(screen.getByRole('alert')).toHaveTextContent('Введите текст задачи.');

    // Add two tasks
    await user.type(input, 'Купить кофе');
    await user.click(addButton);
    await user.type(input, 'Написать тесты{Enter}');

    expect(screen.getByText('Купить кофе')).toBeInTheDocument();
    expect(screen.getByText('Написать тесты')).toBeInTheDocument();
    expect(screen.getByText('Осталось 2 задачи')).toBeInTheDocument();

    // Toggle completion on and off
    const checkbox = screen.getByRole('checkbox', {
      name: /Отметить задачу «Купить кофе» выполненной/i,
    });
    await user.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(screen.getByText('Осталась 1 задача')).toBeInTheDocument();

    // Filter by Active and Completed
    await user.click(screen.getByRole('button', { name: /^Активные/i }));
    expect(screen.queryByText('Купить кофе')).not.toBeInTheDocument();
    expect(screen.getByText('Написать тесты')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Выполненные/i }));
    expect(screen.getByText('Купить кофе')).toBeInTheDocument();
    expect(screen.queryByText('Написать тесты')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Все/i }));

    // Inline edit
    await user.click(screen.getByRole('button', { name: /Изменить задачу «Написать тесты»/i }));
    const editInput = screen.getByLabelText('Редактировать задачу');
    await user.clear(editInput);
    await user.type(editInput, 'Написать unit и E2E тесты{Enter}');
    expect(screen.getByText('Написать unit и E2E тесты')).toBeInTheDocument();

    // Delete and Undo
    await user.click(
      screen.getByRole('button', { name: /Удалить задачу «Написать unit и E2E тесты»/i }),
    );
    expect(screen.queryByText('Написать unit и E2E тесты')).not.toBeInTheDocument();
    const statusBanner = screen.getByRole('status');
    await user.click(within(statusBanner).getByRole('button', { name: 'Отменить' }));
    expect(screen.getByText('Написать unit и E2E тесты')).toBeInTheDocument();
  });

  it('renders XSS payloads strictly as plain text', async () => {
    const user = userEvent.setup();
    render(<App />);

    const payload = '<img src=x onerror="window.__xss=true"><script>window.__xss=true</script>';
    const input = screen.getByLabelText('Новая задача');
    await user.type(input, payload);
    await user.click(screen.getByRole('button', { name: 'Добавить' }));

    expect(screen.getByText(payload)).toBeInTheDocument();
    expect(document.querySelector('img')).toBeNull();
    expect(document.querySelector('main script')).toBeNull();
  });

  it('persists tasks and theme across remounts', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    await user.type(screen.getByLabelText('Новая задача'), 'Сохранить состояние{Enter}');
    await user.click(screen.getByRole('button', { name: 'Тёмная тема' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    unmount();

    render(<App />);
    expect(screen.getByText('Сохранить состояние')).toBeInTheDocument();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('surfaces localStorage read corruption and write quota errors', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(TODOS_STORAGE_KEY, 'broken-json');

    render(<App />);
    expect(screen.getByRole('alert')).toHaveTextContent('Сохранённые данные повреждены');

    // Simulate quota error on write
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    await user.type(screen.getByLabelText('Новая задача'), 'Задача при переполнении{Enter}');
    expect(screen.getByText('Задача при переполнении')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('превышен лимит памяти');

    setItemSpy.mockRestore();
  });

  it('supports keyboard shortcuts for focusing input and undoing deletion', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByLabelText('Новая задача');
    await user.type(input, 'Клавиатурная задача{Enter}');

    // Move focus away from input, then press '/'
    const themeBtn = screen.getByRole('button', { name: 'Тёмная тема' });
    themeBtn.focus();
    await user.keyboard('/');
    expect(input).toHaveFocus();

    // Delete and press Ctrl+Z
    await user.click(screen.getByRole('button', { name: /Удалить задачу «Клавиатурная задача»/i }));
    expect(screen.queryByText('Клавиатурная задача')).not.toBeInTheDocument();
    await user.keyboard('{Control>}z{/Control}');
    expect(screen.getByText('Клавиатурная задача')).toBeInTheDocument();
  });

  it('restores a single deletion without reverting new, edited or toggled tasks', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    const input = screen.getByLabelText('Новая задача');
    await user.type(input, 'Existing{Enter}');
    await user.type(input, 'A{Enter}');
    await user.click(screen.getByRole('button', { name: 'Удалить задачу «A»' }));
    await user.type(input, 'B{Enter}');
    await user.click(screen.getByRole('button', { name: 'Изменить задачу «Existing»' }));
    const edit = screen.getByLabelText('Редактировать задачу');
    await user.clear(edit);
    await user.type(edit, 'Edited{Enter}');
    await user.click(screen.getByRole('checkbox', { name: 'Отметить задачу «Edited» выполненной' }));
    await user.click(screen.getByRole('button', { name: 'Отменить' }));

    unmount();
    render(<App />);
    expect(screen.getAllByRole('listitem').map((row) => row.querySelector('.todo-title')?.textContent))
      .toEqual(['B', 'A', 'Edited']);
    expect(screen.getByRole('checkbox', { name: 'Снять отметку выполнения с задачи «Edited»' }))
      .toBeChecked();
  });

  it('restores only the cleared completed tasks in their original positions', async () => {
    const user = userEvent.setup();
    render(<App />);
    const input = screen.getByLabelText('Новая задача');
    await user.type(input, 'Older{Enter}');
    await user.type(input, 'Keep{Enter}');
    await user.type(input, 'Newer{Enter}');
    for (const title of ['Older', 'Newer']) {
      await user.click(screen.getByRole('checkbox', { name: `Отметить задачу «${title}» выполненной` }));
    }
    await user.click(screen.getByRole('button', { name: 'Удалить выполненные' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    await user.type(input, 'Added{Enter}');
    await user.click(screen.getByRole('button', { name: 'Изменить задачу «Keep»' }));
    const edit = screen.getByLabelText('Редактировать задачу');
    await user.clear(edit);
    await user.type(edit, 'Updated{Enter}');
    await user.click(screen.getByRole('checkbox', { name: 'Отметить задачу «Updated» выполненной' }));
    await user.click(screen.getByRole('button', { name: 'Отменить' }));

    expect(screen.getAllByRole('listitem').map((row) => row.querySelector('.todo-title')?.textContent))
      .toEqual(['Added', 'Newer', 'Updated', 'Older']);
    expect(screen.getAllByRole('checkbox', { checked: true })).toHaveLength(3);
  });
});
