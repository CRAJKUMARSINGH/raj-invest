import { test, expect } from '@playwright/test';
import { sweepRequest, seedLevels } from '../fixtures/sweep';

/**
 * Real worker, real timers. Kept out of PR shards via @slow — a genuine 6s
 * timeout costs more wall clock than the whole rest of the suite.
 */
test.describe('@slow real-worker timeout', () => {
  test.slow();

  test('a genuinely slow sweep times out and keeps the cells it produced', async ({ page }) => {
    await page.addInitScript((req) => {
      // Pin the request so the worker is fed a 1.5s row stall.
      window.__sweepOverride = req;
    }, { ...sweepRequest, delayMs: 1_500 });

    await page.goto('/');
    await seedLevels(page);
    await page.getByRole('button', { name: /sweep stops/i }).click();

    await expect(page.getByRole('status')).toContainText('Still working', { timeout: 4_000 });

    const alert = page.getByRole('alert');
    await expect(alert).toContainText('ran past its time limit', { timeout: 8_000 });
    await expect(alert).toContainText('partial');

    // Cells emitted before the abort survive.
    const filled = page.locator('[role="gridcell"]:not(:has-text("·"))');
    expect(await filled.count()).toBeGreaterThan(0);
  });

  test('a real cancel mid-sweep stops within a row and keeps levels', async ({ page }) => {
    await page.addInitScript((req) => {
      window.__sweepOverride = req;
    }, { ...sweepRequest, delayMs: 400 });

    await page.goto('/');
    await seedLevels(page);
    await page.getByRole('button', { name: /sweep stops/i }).click();
    await expect(page.locator('[role="gridcell"]:not(:has-text("·"))').first())
      .toBeVisible({ timeout: 4_000 });

    await page.keyboard.press('Escape');
    await expect(page.getByRole('grid')).toHaveCount(0);
    await expect(page.getByLabel('Stop')).toHaveValue('48.50');
    await expect(page.getByLabel('Target')).toHaveValue('54.50');
  });

  test('a completed real sweep reaches ready and applies on Enter', async ({ page }) => {
    await page.addInitScript((req) => {
      window.__sweepOverride = req;
    }, { ...sweepRequest, delayMs: 50 });

    await page.goto('/');
    await page.getByRole('button', { name: /sweep stops/i }).click();
    await expect(page.getByRole('status')).toContainText('No cell previewed', { timeout: 10_000 });
    await page.keyboard.press('Enter');
    await expect(page.getByLabel('Entry')).toBeFocused();
    await expect(page.getByLabel('Stop')).not.toHaveValue('');
  });
});
