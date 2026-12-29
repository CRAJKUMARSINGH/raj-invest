import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { stubCandles, stubCandlesAlt } from '../helpers';
import { stabilize, masks, SHOT } from './stabilize';
import { chartSignature, signatureDistance, SIGNATURE_BUDGET } from './chart-signature';

const SIG_DIR = join(__dirname, '__signatures__');
const update = process.env.UPDATE_SIGNATURES === '1';

function compare(name: string, actual: number[]) {
  const file = join(SIG_DIR, `${name}.json`);
  if (update || !existsSync(file)) {
    mkdirSync(SIG_DIR, { recursive: true });
    writeFileSync(file, `${JSON.stringify(actual)}\n`);
    test.info().annotations.push({ type: 'signature-written', description: name });
    return;
  }
  const expected = JSON.parse(readFileSync(file, 'utf8')) as number[];
  const distance = signatureDistance(actual, expected);
  expect(distance, `signature distance ${distance.toFixed(2)} > ${SIGNATURE_BUDGET}`)
    .toBeLessThanOrEqual(SIGNATURE_BUDGET);
}

test.describe('@visual chart', () => {
  test.beforeEach(async ({ page }) => { await stabilize(page); });

  test('overlay chrome at 1440 with the canvas masked', async ({ page }) => {
    await stubCandles(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: /expand chart/i }).click();
    await expect(page.getByTestId('candle-canvas')).toBeVisible();
    await expect(page).toHaveScreenshot('chart-chrome-1440.png', {
      ...SHOT,
      mask: [...masks(page), page.getByTestId('candle-canvas')],
    });
  });

  test('level echo wraps rather than truncates at 375', async ({ page }) => {
    await stubCandles(page);
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    await page.getByRole('button', { name: /expand chart/i }).click();
    await expect(page).toHaveScreenshot('chart-chrome-375.png', {
      ...SHOT,
      mask: [...masks(page), page.getByTestId('candle-canvas')],
    });
  });

  test('crosshair readout and focus ring on close', async ({ page }) => {
    await stubCandles(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: /expand chart/i }).click();
    await page.mouse.move(700, 400);
    await expect(page).toHaveScreenshot('chart-crosshair-1440.png', {
      ...SHOT,
      mask: [...masks(page), page.getByTestId('candle-canvas')],
    });
  });

  test('series signature matches the fixture', async ({ page }) => {
    await stubCandles(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: /expand chart/i }).click();
    await expect(page.getByTestId('candle-canvas')).toBeVisible();
    compare('rising', await chartSignature(page));
  });

  test('a different series changes the signature', async ({ page }) => {
    await stubCandlesAlt(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: /expand chart/i }).click();
    await expect(page.getByTestId('candle-canvas')).toBeVisible();

    const alt = await chartSignature(page);
    const baseline = JSON.parse(readFileSync(join(SIG_DIR, 'rising.json'), 'utf8')) as number[];
    expect(signatureDistance(alt, baseline)).toBeGreaterThan(SIGNATURE_BUDGET);
  });

  test('empty data shows the placeholder, not an empty canvas', async ({ page }) => {
    await page.route('**/api/candles*', (r) => r.fulfill({ status: 500, body: '' }));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('button', { name: /expand chart/i }).click();
    await expect(page.getByText(/chart unavailable/i)).toBeVisible();
    await expect(page).toHaveScreenshot('chart-unavailable-1440.png', {
      ...SHOT,
      mask: masks(page),
    });
  });
});
