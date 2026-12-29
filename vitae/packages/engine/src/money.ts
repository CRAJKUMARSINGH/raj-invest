export type Minor = number & { readonly __brand: 'Minor' };

export const ZERO = 0 as Minor;

export function minor(n: number): Minor {
  if (!Number.isSafeInteger(n)) throw new RangeError(`not a safe integer: ${n}`);
  return n as Minor;
}

export function bpsOf(notional: Minor, bps: number): Minor {
  return minor(Math.round((notional * bps) / 10_000));
}

export function fromDecimal(value: number, unitScale: number): Minor {
  return minor(Math.round(value * unitScale));
}

/** Lenient parse: accepts both `,` and `.` as the decimal separator. */
export function parse(input: string, unitScale = 100): Minor | null {
  const cleaned = input.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value)) return null;
  return minor(Math.round(value * unitScale));
}

export function roundToTick(value: Minor, tick: Minor): Minor {
  if (tick <= 0) return value;
  return minor(Math.round(value / tick) * tick);
}
