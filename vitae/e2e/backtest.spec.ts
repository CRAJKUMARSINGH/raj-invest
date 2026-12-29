import { expect, test } from '@playwright/test';

test('runs, then cancels, and stays consistent', async ({ page }) => {
  await page.goto('/#/backtest');

  await page.getByRole('button', { name: 'Run' }).click();
  await expect(page.getByRole('progressbar')).toBeVisible();

  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('table')).toBeVisible({ timeout: 15_000 });

  const rows = page.getByRole('row');
  await expect(rows.first()).toBeVisible();
  expect(await rows.count()).toBeGreaterThan(1);
});

test('flags a run under the trade floor', async ({ page }) => {
  await page.goto('/#/backtest');
  await page.getByLabel('Trade floor').fill('100000');
  await page.getByRole('button', { name: 'Run' }).click();

  await expect(page.getByRole('alert')).toContainText('Under the trade floor');
});
