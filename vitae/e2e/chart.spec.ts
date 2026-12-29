import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const bars = Array.from({ length: 300 }, (_, i) => ({
  t: 1_700_000_000_000 + i * 86_400_000,
  o: 100 + Math.sin(i / 9) * 4,
  h: 101 + Math.sin(i / 9) * 4,
  l: 99 + Math.sin(i / 9) * 4,
  c: 100 + Math.sin(i / 9) * 4,
  v: 1000,
}));

test.beforeEach(async ({ page }) => {
  await page.route('**/api/candles**', (route) =>
    route.fulfill({ json: { candles: bars } }),
  );
});

test('renders candles and the stop overlay', async ({ page }) => {
  await page.goto('/#/chart?stop=98');
  const canvas = page.getByRole('img');
  await expect(canvas).toBeVisible();
  await expect(page.locator('#chart-summary')).toContainText('stop 98.00');
});

test('pans and zooms by keyboard', async ({ page }) => {
  await page.goto('/#/chart');
  const canvas = page.getByRole('img');
  await canvas.focus();

  const before = await page.locator('#chart-summary').innerText();
  await page.keyboard.press('ArrowLeft');
  const after = await page.locator('#chart-summary').innerText();

  expect(after).not.toBe(before);
  expect(after).toContain('bars');
});

test('shows the data-unavailable panel and keeps sizing usable', async ({ page }) => {
  await page.route('**/api/candles**', (route) => route.abort());
  await page.goto('/#/chart');

  await expect(page.getByRole('status')).toContainText('Candles unavailable');

  await page.goto('/#/calculator');
  await page.getByLabel('Entry').fill('50');
  await page.getByLabel('Stop').fill('48.50');
  await expect(page.getByRole('status').first()).toContainText('units');
});

test('flags stale candles', async ({ page }) => {
  await page.goto('/#/chart');
  await expect(page.getByRole('img')).toBeVisible();

  await page.route('**/api/candles**', (route) => route.abort());
  await page.reload();
  await expect(page.getByRole('status')).toContainText('cached');
});

test('is axe clean, including the fallback table', async ({ page }) => {
  await page.goto('/#/chart');
  await page.getByText('Data table').click();

  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
});
