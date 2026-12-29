import type { Page } from '@playwright/test';

const W = 32;
const H = 18;
const QUANT = 64;

/** Coarse, AA-proof fingerprint of the rendered canvas. */
export async function chartSignature(page: Page): Promise<number[]> {
  return page.evaluate(({ w, h, q }) => {
    const src = document.querySelector<HTMLCanvasElement>('[data-testid="candle-canvas"]');
    if (!src) throw new Error('no candle canvas');

    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ctx = off.getContext('2d', { willReadFrequently: true })!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0, w, h);

    const data = ctx.getImageData(0, 0, w, h).data;
    const out: number[] = [];
    for (let i = 0; i < data.length; i += 4) {
      out.push(
        Math.round(data[i] / q) * q,
        Math.round(data[i + 1] / q) * q,
        Math.round(data[i + 2] / q) * q,
      );
    }
    return out;
  }, { w: W, h: H, q: QUANT });
}

/** Mean absolute per-channel difference, 0–255. */
export function signatureDistance(a: number[], b: number[]): number {
  if (a.length !== b.length) return 255;
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
  return sum / a.length;
}

export const SIGNATURE_BUDGET = 6;
