import { minor, type Minor } from '@vitae/engine';

/**
 * Render-edge formatting. The only place `Intl` is allowed to touch money —
 * the engine stays pure (see docs/03-math-spec.md §Purity).
 */
export function format(n: Minor, unitScale = 100, locale = 'en'): string {
  const digits = Math.log10(unitScale);
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n / unitScale);
}

export { parse, roundToTick } from '@vitae/engine';
export { minor };
