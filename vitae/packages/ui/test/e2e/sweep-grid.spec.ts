import { test, expect } from '@playwright/test';
import { axeCheck, stubSweep } from './helpers';

test.beforeEach(async ({ page }) => {
  await stubSweep(page);
  await page.goto('/');
  await page.getByRole('button', { name: /sweep stops/i }).click();
  await expect(page.getByRole('grid')).toBeVisible();
});

test('exactly one cell is tabbable at all times', async ({ page }) => {
  const tabbable = page.locator('[role="gridcell"][tabindex="0"]');
  await expect(tabbable).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('End');
  await expect(tabbable).toHaveCount(1);
});

test('arrows clamp at every edge without wrapping', async ({ page }) => {
  for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowUp');
  await expect(page.locator('#sweep-r0')).toHaveAttribute('aria-selected', 'true');
  for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#sweep-r0')).toHaveAttribute('aria-selected', 'true');
});

test('Home and End stay inside the row', async ({ page }) => {
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('End');
  await expect(page.locator('#sweep-r9')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Home');
  await expect(page.locator('#sweep-r5')).toHaveAttribute('aria-selected', 'true');
});

test('movement announces but does not touch the levels', async ({ page }) => {
  const entry = page.getByLabel('Entry');
  const before = await entry.inputValue();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('status')).toContainText('stop');
  await expect(entry).toHaveValue(before);
});

test('Space pins a preview, Escape leaves levels alone', async ({ page }) => {
  await page.keyboard.press('Space');
  await expect(page.getByRole('status')).toContainText('expectancy');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('grid')).toHaveCount(0);
  await expect(page.getByLabel('Stop')).toHaveValue('');
});

test('Enter applies the cell and focuses entry', async ({ page }) => {
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Entry')).toBeFocused();
  await expect(page.getByLabel('Stop')).not.toHaveValue('');
  await expect(page.getByLabel('Target')).not.toHaveValue('');
});

test('Ctrl+Home and Ctrl+End reach the grid corners', async ({ page }) => {
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Control+Home');
  await expect(page.locator('#sweep-r0')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Control+End');
  await expect(page.locator('#sweep-r24')).toHaveAttribute('aria-selected', 'true');
});

test('axe clean while computing and when ready', async ({ page }) => {
  await axeCheck(page);
  await expect(page.getByRole('status')).toContainText('No cell previewed');
  await axeCheck(page);
});
