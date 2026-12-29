import { test, expect } from '@playwright/test';
import { stubCandles } from '../helpers';
import { stabilize, masks, SHOT } from './stabilize';

const seed = async (page: import('@playwright/test').Page, openRisk: number, limitPct: number) => {
  await page.addInitScript(({ risk, limit }) => {
    window.__guardrailSeed = { openRisk: risk, limitPct: limit };
  }, { risk: openRisk, limit: limitPct });
  await page.goto('/');
};

test.describe('@visual guardrail', () => {
  test.beforeEach(async ({ page }) => { await stabilize(page); await stubCandles(page); });

  test('clear at 1440', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seed(page, 15_000, 2);
    await expect(page.getByRole('meter')).toBeVisible();
    await expect(page).toHaveScreenshot('guardrail-clear-1440.png', { ...SHOT, mask: masks(page) });
  });

  test('breach at 1440', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seed(page, 60_000, 2);
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveScreenshot('guardrail-breach-1440.png', { ...SHOT, mask: masks(page) });
  });

  test('hysteresis band still reads as breached', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seed(page, 49_800, 2);
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveScreenshot('guardrail-hysteresis-1440.png', { ...SHOT, mask: masks(page) });
  });

  test('wide limit warning in the editor', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seed(page, 15_000, 6);
    await expect(page.getByText(/is wide/i)).toBeVisible();
    await expect(page.getByRole('region', { name: 'Account' }))
      .toHaveScreenshot('limit-warning-account.png', { ...SHOT, mask: masks(page) });
  });

  test('breach on mobile with the result bar', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await seed(page, 60_000, 2);
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveScreenshot('guardrail-breach-375.png', { ...SHOT, mask: masks(page) });
  });
});
