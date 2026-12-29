export type Outbound =
  | { type: 'sweep.cell'; jobId: number; index: number; cell: import('@vitae/engine').Cell }
  | { type: 'sweep.progress'; jobId: number; done: number; total: number }
  | { type: 'sweep.done'; jobId: number }
  | { type: 'sweep.cancelled'; jobId: number }
  | { type: 'sweep.timeout'; jobId: number }
  | { type: 'sweep.error'; jobId: number; code: import('@vitae/engine').SweepErrorCode };

const TYPES = new Set<Outbound['type']>([
  'sweep.cell', 'sweep.progress', 'sweep.done',
  'sweep.cancelled', 'sweep.timeout', 'sweep.error',
]);

/** Shape gate only: a known type plus a numeric jobId. Payload fields are
 *  trusted once the jobId matches the live job — stale jobs are dropped
 *  by the caller, not here. */
export function isOutbound(v: unknown): v is Outbound {
  if (typeof v !== 'object' || v === null) return false;
  const m = v as Record<string, unknown>;
  return typeof m.type === 'string'
    && TYPES.has(m.type as Outbound['type'])
    && typeof m.jobId === 'number';
}
