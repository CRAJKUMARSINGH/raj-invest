import { useCallback } from 'react';
import { minor } from '../engine/money';
import type { Sizing } from '../engine/types';
import { useJournal } from '../store/journal';
import { useSizing } from '../store/sizing';

interface Navigate {
  (path: '/journal'): void;
}

/**
 * The single path from calculator to journal. Routes to the journal with a
 * draft parked in the store; the journal commits it once an invalidation is
 * supplied. Sizing never persists on its own — page 8's rule is that an entry
 * without an invalidation does not exist.
 */
export function useLogTrade(navigate: Navigate, symbol: string) {
  const beginDraft = useJournal((s) => s.beginDraft);
  const markLogged = useSizing((s) => s.markLogged);

  return useCallback(
    (result: Sizing, entry: string, stop: string, target: string, costBps: string) => {
      if (result.skip !== null) return;

      const t = target === '' ? null : Number(target.replace(/[^\d.]/g, ''));

      beginDraft(result, {
        symbol,
        direction: useSizing.getState().form.direction,
        entry: minor(Number(entry.replace(/[^\d.]/g, '')) * 100),
        stop: minor(Number(stop.replace(/[^\d.]/g, '')) * 100),
        costBps: Number(costBps) || 0,
        ...(t === null ? {} : { target: minor(Math.round(t * 100)) }),
      });

      markLogged(crypto.randomUUID());
      navigate('/journal');
    },
    [beginDraft, markLogged, navigate, symbol],
  );
}
