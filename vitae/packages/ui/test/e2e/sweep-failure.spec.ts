import { test, expect } from '@playwright/test';
import { axeCheck, stubSweep, stubSweepHang, stubSweepError } from './helpers';

test.describe('cancellation', () => {
  test.beforeEach(async ({ page }) => { await stubSweep(page); await page.goto('/'); });

  test('Escape mid-sweep keeps partial cells, then clears on close', async ({ page }) => {
    await page.getByRole('button', { name: /sweep stops/i }).click();
    await expect(page.locator('[role="gridcell"]:not(:has-text("·"))').first()).toBeVisible();
    const partial = await page.locator('[role="gridcell"]').count();
    expect(partial).toBeGreaterThan(0);

    await page.keyboard.press('Escape');
    await expect(page.getByRole('grid')).toHaveCount(0);
    await expect(page.getByLabel('Stop')).toHaveValue('');
  });

  test('cancelling leaves the levels exactly as they were', async ({ page }) => {
    await page.getByLabel('Stop').fill('48.50');
    await page.getByLabel('Target').fill('54.50');
    await page.getByRole('button', { name: /sweep stops/i }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByLabel('Stop')).toHaveValue('48.50');
    await expect(page.getByLabel('Target')).toHaveValue('54.50');
  });

  test('reopening after a cancel starts a fresh grid', async ({ page }) => {
    await page.getByRole('button', { name: /sweep stops/i }).click();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /sweep stops/i }).click();
    await expect(page.getByRole('status')).toContainText('No cell previewed');
    await expect(page.locator('#sweep-r0')).toHaveAttribute('aria-selected', 'true');
  });
});

test.describe('timeout', () => {
  test('stalls, then times out, keeping partials and offering retry', async ({ page }) => {
    await page.clock.install();
    await stubSweepHang(page);
    await page.goto('/');

    await page.getByRole('button', { name: /sweep stops/i }).click();
    await page.clock.fastForward(2_500);
    await expect(page.getByRole('status')).toContainText('Still working');

    await page.clock.fastForward(7_500);
    const alert = page.getByRole('alert');
    await expect(alert).toContainText('ran past its time limit');
    await expect(alert).toContainText('partial');
    await expect(page.getByRole('button', { name: /retry/i })).toBeEnabled();
  });

  test('retry after a timeout spawns a new worker and succeeds', async ({ page }) => {
    await page.clock.install();
    await stubSweepHang(page);
    await page.goto('/');
    await page.getByRole('button', { name: /sweep stops/i }).click();
    await page.clock.fastForward(10_000);
    await expect(page.getByRole('alert')).toBeVisible();

    await page.unroute('**/sweep*');
    await stubSweep(page);
    await page.getByRole('button', { name: /retry/i }).click();
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page.locator('[role="gridcell"][tabindex="0"]')).toHaveCount(1);
  });

  test('timeout leaves levels untouched and commit still works', async ({ page }) => {
    await page.clock.install();
    await stubSweepHang(page);
    await page.goto('/');
    await page.getByLabel('Entry').fill('50.00');
    await page.getByLabel('Stop').fill('48.50');
    await page.getByRole('button', { name: /sweep stops/i }).click();
    await page.clock.fastForward(10_000);
    await page.keyboard.press('Escape');
    await expect(page.getByLabel('Stop')).toHaveValue('48.50');
    await page.getByRole('button', { name: /log trade/i }).click();
    await expect(page.getByText(/logged/i)).toBeVisible();
  });
});

test.describe('coded errors', () => {
  test('renders the code sentence and keeps prior cells', async ({ page }) => {
    await stubSweepError(page, 'over-budget');
    await page.goto('/');
    await page.getByRole('button', { name: /sweep stops/i }).click();
    await expect(page.getByRole('alert')).toContainText('larger than 100 cells');
    await expect(page.getByText(/levels are untouched/i)).toBeVisible();
  });

  test('error state is axe clean', async ({ page }) => {
    await stubSweepError(page, 'zero-scale');
    await page.goto('/');
    await page.getByRole('button', { name: /sweep stops/i }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await axeCheck(page);
  });
});
