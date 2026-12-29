import type { Page } from '@playwright/test';

/**
 * Everything that could differ between two runs of identical code:
 * motion, caret, clock, and the build sha in the status bar.
 */
export async function stabilize(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install({ time: new Date('2026-01-05T10:00:00Z') });
  await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
}

/** The status bar carries the sha and data state; mask it in every shot. */
export function masks(page: Page) {
  return [page.getByRole('contentinfo')];
}

export const SHOT = {
  animations: 'disabled' as const,
  caret: 'hide' as const,
  scale: 'css' as const,
  maxDiffPixelRatio: 0.001,
};
