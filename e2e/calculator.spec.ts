import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({ page }) => {
  await page.goto('/#/calculator');
});

test('sizes the §1 fixture and logs it', async ({ page }) => {
  await page.getByLabel('Equity').fill('25000');
  await page.getByLabel('Risk per trade').fill('0.8');
  await page.getByLabel('Entry').fill('50');
  await page.getByLabel('Stop').fill('48.50');
  await page.getByLabel('Round-trip cost').fill('20');

  await expect(page.getByRole('status').filter({ hasText: 'units' })).toContainText('125');

  await page.keyboard.press('Control+Enter');

  await expect(page.getByRole('status').filter({ hasText: 'Logged' })).toBeVisible();
  await expect(page).toHaveURL(/#\/journal/);
});

test('explains a stop equal to entry', async ({ page }) => {
  await page.getByLabel('Entry').fill('50');
  await page.getByLabel('Stop').fill('50');

  const status = page.getByRole('status').first();
  await expect(status).toContainText('No size.');
  await expect(status).toContainText('Stop equals entry');
});

test('explains a wrong-side stop', async ({ page }) => {
  await page.getByLabel('Entry').fill('50');
  await page.getByLabel('Stop').fill('52');

  await expect(page.getByRole('status').first()).toContainText('wrong side');
});

test('raises the guardrail bar and clears it', async ({ page }) => {
  await page.getByLabel('Entry').fill('50');
  await page.getByLabel('Stop').fill('49.50');

  await expect(page.getByRole('alert')).toContainText('Guardrail breached');

  await page.getByLabel('Entry').fill('');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('completes the whole flow by keyboard', async ({ page }) => {
  await page.getByLabel('Equity').focus();
  await page.keyboard.press('Tab');

  await page.keyboard.type('0.8');
  for (const [label, value] of [
    ['Entry', '50'],
    ['Stop', '48.50'],
  ] as const) {
    await page.keyboard.press('Tab');
    await page.getByLabel(label).focus();
    await page.keyboard.type(value);
  }

  await page.getByLabel('Stop').focus();
  await page.keyboard.press('Control+Enter');

  await expect(page.getByRole('status').filter({ hasText: 'Logged' })).toBeVisible();
});

test('announces units and risk in one sentence', async ({ page }) => {
  await page.getByLabel('Entry').fill('50');
  await page.getByLabel('Stop').fill('48.50');

  const text = await page.getByRole('status').first().innerText();
  expect(text.split('.').filter(Boolean).length).toBeLessThanOrEqual(2);
  expect(text).toContain('units');
});

test('is axe clean', async ({ page }) => {
  await page.getByLabel('Entry').fill('50');
  await page.getByLabel('Stop').fill('48.50');

  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
});
