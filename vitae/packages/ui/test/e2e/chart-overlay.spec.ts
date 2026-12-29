import { test, expect } from '@playwright/test';
import { axeCheck, stubCandles } from './helpers';

test.beforeEach(async ({ page }) => {
  await stubCandles(page);
  await page.goto('/');
});

test('opens, marks expanded, and inerts region A', async ({ page }) => {
  const toggle = page.getByRole('button', { name: /expand chart/i });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('region', { name: 'Account' })).toHaveAttribute('inert', '');
  await expect(page.getByRole('button', { name: /close chart/i })).toBeFocused();
});

test('Tab never lands in the hidden account region', async ({ page }) => {
  await page.getByRole('button', { name: /expand chart/i }).click();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    const inAccount = await page.evaluate(() =>
      document.activeElement?.closest('[data-region="A"]') !== null);
    expect(inAccount).toBe(false);
  }
});

test('Escape closes and restores focus to the toggle', async ({ page }) => {
  const toggle = page.getByRole('button', { name: /expand chart/i });
  await toggle.click();
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();
});

test('result stays at least 300px wide at every breakpoint', async ({ page }) => {
  for (const width of [1440, 1280, 1024, 768]) {
    await page.setViewportSize({ width, height: 800 });
    await page.getByRole('button', { name: /expand chart/i }).click();
    const box = await page.getByRole('region', { name: 'Result' }).boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(300);
  }
});

test('Alt+3 reaches the result without closing the chart', async ({ page }) => {
  await page.getByRole('button', { name: /expand chart/i }).click();
  await page.keyboard.press('Alt+3');
  await expect(page.getByRole('region', { name: 'Result' })).toBeFocused();
  await expect(page.getByRole('button', { name: /close chart/i })).toBeVisible();
});

test('result bar sits above the overlay on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.getByRole('button', { name: /expand chart/i }).click();
  const result = await page.getByRole('region', { name: 'Result' }).boundingBox();
  expect(result!.y + result!.height).toBeLessThanOrEqual(667);
  await expect(page.getByRole('status')).toBeVisible();
});

test('axe clean open and closed', async ({ page }) => {
  await axeCheck(page);
  await page.getByRole('button', { name: /expand chart/i }).click();
  await axeCheck(page);
});
