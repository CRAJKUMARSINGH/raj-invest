import { test, expect } from '@playwright/test';
import { stubSweep, stubSweepAllNegative, stubSweepError, stubSweepHang } from '../helpers';
import { stabilize, masks, SHOT } from './stabilize';

test.describe('@visual sweep grid', () => {
  test.beforeEach(async ({ page }) => { await stabilize(page); });

  test('ready grid at 1440', async ({ page }) => {
    await stubSweep(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: /sweep stops/i }).click();
    await expect(page.getByRole('grid')).toBeVisible();
    await expect(page).toHaveScreenshot('sweep-ready-1440.png', { ...SHOT, mask: masks(page) });
  });

  test('focused middle cell at 1440', async ({ page }) => {
    await stubSweep(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: /sweep stops/i }).click();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    await expect(page).toHaveScreenshot('sweep-focused-1440.png', { ...SHOT, mask: masks(page) });
  });

  test('pinned preview readout', async ({ page }) => {
    await stubSweep(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: /sweep stops/i }).click();
    await page.keyboard.press('Space');
    await expect(page.getByRole('status')).toContainText('expectancy');
    await expect(page).toHaveScreenshot('sweep-preview-1440.png', { ...SHOT, mask: masks(page) });
  });

  test('zero clearing summary', async ({ page }) => {
    await stubSweepAllNegative(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: /sweep stops/i }).click();
    await expect(page.getByText(/pair is not the problem/)).toBeVisible();
    await expect(page).toHaveScreenshot('sweep-none-clearing-1440.png', { ...SHOT, mask: masks(page) });
  });

  test('computing skeleton', async ({ page }) => {
    await stubSweepHang(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: /sweep stops/i }).click();
    await expect(page).toHaveScreenshot('sweep-computing-1440.png', { ...SHOT, mask: masks(page) });
  });

  test('coded error state', async ({ page }) => {
    await stubSweepError(page, 'over-budget');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: /sweep stops/i }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveScreenshot('sweep-error-1440.png', { ...SHOT, mask: masks(page) });
  });

  test('mobile grid with result bar above', async ({ page }) => {
    await stubSweep(page);
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    await page.getByRole('button', { name: /sweep stops/i }).click();
    await expect(page.getByRole('grid')).toBeVisible();
    await expect(page).toHaveScreenshot('sweep-ready-375.png', { ...SHOT, mask: masks(page) });
  });
});
