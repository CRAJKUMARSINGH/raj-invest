import { test, expect } from '@playwright/test';
import { stubSweep, sweepCells, CLEARING, BELOW } from '../fixtures/sweep';

test.beforeEach(async ({ page }) => { await stubSweep(page); await page.goto('/'); });

test('clearing cells carry a tone glyph, not colour alone', async ({ page }) => {
  await page.getByRole('button', { name: /sweep stops/i }).click();
  for (const i of CLEARING) {
    const cell = page.locator(`#sweep-r${i}`);
    await expect(cell).toHaveAttribute('data-tone', 'clearing');
    await expect(cell).toContainText('▲');
  }
});

test('below-break-even cells are marked and summarised', async ({ page }) => {
  await page.getByRole('button', { name: /sweep stops/i }).click();
  for (const i of BELOW) {
    await expect(page.locator(`#sweep-r${i}`)).toHaveAttribute('data-tone', 'below');
  }
  await expect(page.getByText(/cells clear break-even/)).toBeVisible();
});

test('the fixture grid agrees with its own summary count', async ({ page }) => {
  await page.getByRole('button', { name: /sweep stops/i }).click();
  const clearing = sweepCells().filter((c) => !c.belowBreakeven && !c.marginal).length;
  await expect(page.getByText(`${clearing} of 25 cells clear break-even`)).toBeVisible();
});
