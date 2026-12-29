import { bench, describe } from 'vitest';
import { sizePosition } from '../src/sizing';
import { minor } from '../src/money';

const input = {
  equity: minor(2_500_000), riskFraction: 0.008, entry: minor(5000),
  stop: minor(4850), costBps: 20, unitScale: 1,
  direction: 'long' as const, target: minor(5450),
};

describe('sizing recompute', () => {
  bench('single keystroke', () => { sizePosition(input); });
});
