import { useStore, type State } from '@vitae/store';

function isObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function merge(base: unknown, patch: unknown): unknown {
  if (isObject(base) && isObject(patch)) {
    const out: Record<string, unknown> = { ...base };
    for (const [k, v] of Object.entries(patch)) out[k] = merge(base[k], v);
    return out;
  }
  return patch === undefined ? base : patch;
}

/**
 * Test seam: merge a partial into the real store. A `guardrail` patch is
 * translated into `openRisk` so later recomputes stay consistent.
 */
export function setTestState(patch: Record<string, unknown>) {
  const next: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(patch)) {
    if (k === 'settings' || k === 'levels' || k === 'ui') {
      next[k] = merge(useStore.getState()[k as keyof State], v);
    } else {
      next[k] = v;
    }
  }
  const g = patch.guardrail as { openRisk?: number } | undefined;
  if (g?.openRisk !== undefined) next.openRisk = g.openRisk;
  useStore.setState(next as Partial<State>);
}

export function readState(): State {
  return useStore.getState();
}
