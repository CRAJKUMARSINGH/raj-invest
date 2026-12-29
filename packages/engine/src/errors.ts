export type SweepErrorCode =
  | 'bad-input' | 'zero-scale' | 'empty-axes' | 'over-budget' | 'timeout';

export class SweepError extends Error {
  constructor(readonly code: SweepErrorCode) {
    super(code);
    this.name = 'SweepError';
  }
}
