import { expect, test } from '@playwright/test';

test.describe('To-Do List E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./');
    await page.evaluate(() => window.localStorage.clear());
    await page.reload();
  });

  test('supports full task lifecycle, filtering, undo, and persistence across reload', async ({
    page,
  }) => {
    const input = page.getByLabel('Новая задача');
    const addButton = page.getByRole('button', { name: 'Добавить' });

    // Empty validation
    await addButton.click();
    await expect(page.getByRole('alert')).toContainText('Введите текст задачи.');

    // Add tasks
    await input.fill('Подготовить отчёт');
    await addButton.click();

    await input.fill('Проверить мобильную верстку');
    await input.press('Enter');

    await expect(page.getByText('Подготовить отчёт')).toBeVisible();
    await expect(page.getByText('Проверить мобильную верстку')).toBeVisible();
    await expect(page.getByText('Осталось 2 задачи')).toBeVisible();

    // Mark first task completed
    await page
      .getByRole('checkbox', { name: /Отметить задачу «Подготовить отчёт» выполненной/i })
      .check();
    await expect(page.getByText('Осталась 1 задача')).toBeVisible();

    // Edit second task
    await page
      .getByRole('button', { name: /Изменить задачу «Проверить мобильную верстку»/i })
      .click();
    const editInput = page.getByLabel('Редактировать задачу');
    await editInput.fill('Проверить мобильную и десктопную верстку');
    await editInput.press('Enter');
    await expect(page.getByText('Проверить мобильную и десктопную верстку')).toBeVisible();

    // Reload and verify persistence
    await page.reload();
    await expect(page.getByText('Подготовить отчёт')).toBeVisible();
    await expect(page.getByText('Проверить мобильную и десктопную верстку')).toBeVisible();
    await expect(
      page.getByRole('checkbox', {
        name: /Снять отметку выполнения с задачи «Подготовить отчёт»/i,
      }),
    ).toBeChecked();

    // Filter tabs
    await page.getByRole('button', { name: /^Активные/i }).click();
    await expect(page.getByText('Подготовить отчёт')).toBeHidden();
    await expect(page.getByText('Проверить мобильную и десктопную верстку')).toBeVisible();

    await page.getByRole('button', { name: /^Выполненные/i }).click();
    await expect(page.getByText('Подготовить отчёт')).toBeVisible();
    await expect(page.getByText('Проверить мобильную и десктопную верстку')).toBeHidden();

    await page.getByRole('button', { name: /^Все/i }).click();

    // Delete & Undo
    await page.getByRole('button', { name: /Удалить задачу «Подготовить отчёт»/i }).click();
    await expect(page.getByText('Подготовить отчёт', { exact: true })).toBeHidden();
    await page.getByRole('status').getByRole('button', { name: 'Отменить' }).click();
    await expect(page.getByText('Подготовить отчёт', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: /Удалить задачу «Подготовить отчёт»/i }).click();
    await page.reload();
    await expect(page.getByText('Подготовить отчёт', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Проверить мобильную и десктопную верстку')).toBeVisible();
  });

  test('prevents XSS execution and renders payloads as literal text', async ({ page }) => {
    let dialogTriggered = false;
    page.on('dialog', async (dialog) => {
      dialogTriggered = true;
      await dialog.dismiss();
    });

    const payload = '<img src=x onerror="alert(1)"><script>alert(2)</script>';
    await page.getByLabel('Новая задача').fill(payload);
    await page.getByRole('button', { name: 'Добавить' }).click();

    await expect(page.getByText(payload)).toBeVisible();
    expect(dialogTriggered).toBe(false);
    await expect(page.locator('main img')).toHaveCount(0);
  });

  test('handles corrupted localStorage and quota errors gracefully', async ({ page }) => {
    await page.evaluate(() => {
      window.localStorage.setItem('todo-app:items:v1', '{invalid-json');
    });
    await page.reload();

    await expect(page.getByRole('alert')).toContainText('Сохранённые данные повреждены');

    // Simulate QuotaExceededError on setItem
    await page.evaluate(() => {
      const originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key: string, value: string) {
        if (key === 'todo-app:items:v1') {
          throw new DOMException('Quota exceeded', 'QuotaExceededError');
        }
        return originalSetItem.call(this, key, value);
      };
    });

    await page.getByLabel('Новая задача').fill('Проверка ошибки записи');
    await page.getByRole('button', { name: 'Добавить' }).click();

    await expect(page.getByText('Проверка ошибки записи')).toBeVisible();
    await expect(page.getByRole('alert')).toContainText('превышен лимит памяти');
  });

  test('supports keyboard navigation and theme toggle persistence', async ({ page }) => {
    // Toggle dark theme
    await page.getByRole('button', { name: 'Тёмная тема' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    // Focus input with '/' shortcut
    await page.locator('body').click({ position: { x: 4, y: 4 } });
    await page.keyboard.press('/');
    await expect(page.getByLabel('Новая задача')).toBeFocused();

    // Add via Enter
    await page.keyboard.type('Навигация с клавиатуры');
    await page.keyboard.press('Enter');
    await expect(page.getByText('Навигация с клавиатуры')).toBeVisible();

    // Delete and undo via Ctrl+Z
    const selectedFilter = page.getByRole('button', { name: /^Все/i, pressed: true });
    await page
      .getByRole('button', { name: /Удалить задачу «Навигация с клавиатуры»/i })
      .press('Enter');
    await expect(page.getByText('Навигация с клавиатуры', { exact: true })).toBeHidden();
    await expect(selectedFilter).toBeFocused();
    await page.keyboard.press('Control+z');
    await expect(page.getByText('Навигация с клавиатуры', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: /Удалить задачу «Навигация с клавиатуры»/i }).press('Enter');
    await page.getByRole('button', { name: 'Отменить' }).press('Enter');
    await expect(selectedFilter).toBeFocused();
  });

  test('has no horizontal overflow on current viewport', async ({ page }) => {
    await page.getByLabel('Новая задача').fill('ОченьДлинноеСловоБезПробелов'.repeat(5));
    await page.getByRole('button', { name: 'Добавить' }).click();

    const hasOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(hasOverflow).toBe(false);
  });
});
