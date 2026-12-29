import type { SkipReason } from '@vitae/engine';

export interface SkipCopy {
  /** One sentence. No jargon, no apology, no toast. */
  readonly headline: string;
  /** What to change, concretely. */
  readonly remedy: string;
  readonly tone: 'warn' | 'neutral';
}

export const SKIP_COPY: Record<SkipReason, SkipCopy> = {
  'stop-equals-entry': {
    headline: 'Stop is on the entry, so there is nothing to risk against.',
    remedy: 'Move the stop a few ticks away from entry.',
    tone: 'neutral',
  },
  'empty-budget': {
    headline: 'The risk budget rounds to zero, so nothing can be sized.',
    remedy: 'Raise equity or the risk percentage in Account.',
    tone: 'warn',
  },
  'rounds-to-zero': {
    headline: 'One unit costs more than the whole risk budget.',
    remedy: 'Widen the risk percentage or tighten the stop.',
    tone: 'warn',
  },
  'stop-wrong-side': {
    headline: 'The stop is on the wrong side of entry for this direction.',
    remedy: 'Flip direction, or move the stop below entry for a long.',
    tone: 'warn',
  },
};

export const WAITING = 'Enter an entry and a stop to size the position.';

export const HONESTY =
  'These formulas describe a strategy with no measured edge.';
