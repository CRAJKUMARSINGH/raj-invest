import { describe, expect, it } from 'vitest';
import { isOutbound } from './guards';

describe('isOutbound', () => {
  it('accepts every documented message type', () => {
    for (const type of ['sweep.cell', 'sweep.progress', 'sweep.done',
                        'sweep.cancelled', 'sweep.timeout', 'sweep.error']) {
      expect(isOutbound({ type, jobId: 1 })).toBe(true);
    }
  });

  it('rejects an unknown type', () => {
    expect(isOutbound({ type: 'sweep.exploded', jobId: 1 })).toBe(false);
  });

  it('rejects a timeout with no job id', () => {
    expect(isOutbound({ type: 'sweep.timeout' })).toBe(false);
  });
});
