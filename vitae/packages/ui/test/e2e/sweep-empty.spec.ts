import { test, expect } from '@playwright/test';
import { stubSweepAllNegative } from './helpers';

test('says the pair is not the problem when nothing clears', async ({ page }) => {
  await stubSweepAllNegative(page);
  await page.goto('/');
  await page.getByRole('button', { name: /sweep stops/i }).click();
  await expect(page.getByText(/No cell clears break-even/)).toBeVisible();
  await expect(page.getByText(/pair is not the problem/)).toBeVisible();
});

test('small sample is flagged, grid stays interactive', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /sweep stops/i }).click();
  await expect(page.getByText(/small sample/i)).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[role="gridcell"][tabindex="0"]')).toHaveCount(1);
});
