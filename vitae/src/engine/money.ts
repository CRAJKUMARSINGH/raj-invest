import type { Minor } from './types';

export const ZERO = 0 as Minor;

export function minor(n: number): Minor {
  if (!Number.isSafeInteger(n)) throw new RangeError(`not a safe integer: ${n}`);
  return n as Minor;
}

export function bpsOf(notional: Minor, bps: number): Minor {
  return minor(Math.round((notional * bps) / 10_000));
}

export function format(value: Minor, exponent = 2, locale = 'en-US'): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: exponent,
    maximumFractionDigits: exponent,
  }).format(value / 10 ** exponent);
}

/**
 * Lenient parse. Accepts "1,23,456.78", "123456.78", "123456", "123,456".
 * The final separator counts as a decimal point only if <= exponent digits
 * follow it; otherwise every separator is grouping.
 */
export function parse(input: string, exponent = 2): Minor | null {
  const cleaned = input.trim().replace(/[^\d.,-]/g, '');
  if (!cleaned || cleaned === '-') return null;

  const negative = cleaned.startsWith('-');
  const body = negative ? cleaned.slice(1) : cleaned;
  const decIdx = Math.max(body.lastIndexOf(','), body.lastIndexOf('.'));
  const after = decIdx >= 0 ? body.length - decIdx - 1 : 0;

  let intPart = body;
  let fracPart = '';
  if (decIdx >= 0 && after <= exponent) {
    intPart = body.slice(0, decIdx);
    fracPart = body.slice(decIdx + 1);
  }

  intPart = intPart.replace(/[.,]/g, '');
  if (intPart === '' && fracPart === '') return null;

  const scaled = Number(intPart || '0') * 10 ** exponent +
    Number((fracPart + '0'.repeat(exponent)).slice(0, exponent) || '0');

  if (!Number.isSafeInteger(scaled)) return null;
  return minor(negative ? -scaled : scaled);
}

export function roundToTick(value: Minor, tick: Minor): Minor {
  if (tick <= 0) return value;
  return minor(Math.round(value / tick) * tick);
}
