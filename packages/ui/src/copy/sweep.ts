import type { SweepErrorCode } from '@vitae/engine';

export const SWEEP_ERROR: Record<SweepErrorCode, string> = {
  'bad-input': 'A level is on the wrong side of entry, or a value is out of range.',
  'zero-scale': 'The instrument has no unit scale. Check the symbol.',
  'empty-axes': 'There are no stops or no targets to sweep.',
  'over-budget': 'The grid is larger than 100 cells.',
  timeout: 'The sweep ran past its time limit. Results shown are partial.',
};

export const STALLED = 'Still working. Levels are unaffected.';
