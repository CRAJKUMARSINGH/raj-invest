import { create } from 'zustand';
import { allTrades, deleteTrade, putTrade } from '../db/repo';
import { audit, invalidationValid, realizedR } from '../engine/journal';
import { minor } from '../engine/money';
import type { Audit, ExitReason, Minor, Sizing, Trade } from '../engine/types';

const MIN_INVALIDATION = 8;

export interface Draft {
  readonly symbol: string;
  readonly direction: 'long' | 'short';
  readonly entry: Minor;
  readonly stop: Minor;
  readonly units: number;
  readonly target: Minor;
  readonly dollarRisk: Minor;
  readonly costBps: number;
}

interface JournalStore {
  trades: readonly Trade[];
  draft: Draft | null;
  error: string | null;

  hydrate: () => Promise<void>;
  beginDraft: (sizing: Sizing, meta: Omit<Draft, 'dollarRisk' | 'units' | 'entry' | 'stop' | 'target'> & { target?: Minor }) => void;
  commitDraft: (invalidation: string, setup: string) => Promise<string>;
  cancelDraft: () => void;

  addTrade: (trade: Trade) => Promise<string>;
  closeTrade: (id: string, netPnl: Minor, reason: ExitReason) => Promise<void>;
  editNote: (id: string, note: string) => Promise<void>;
  removeTrade: (id: string) => Promise<void>;

  clearError: () => void;
}

function sortTrades(rows: readonly Trade[]): readonly Trade[] {
  return [...rows].sort((a, b) => b.openedAt - a.openedAt);
}

export const useJournal = create<JournalStore>((set, get) => ({
  trades: [],
  draft: null,
  error: null,

  hydrate: async () => {
    set({ trades: sortTrades(await allTrades()) });
  },

  beginDraft: (sizing, meta) => {
    if (sizing.skip !== null) {
      set({ error: `Cannot log: ${sizing.skip}` });
      return;
    }
    set({
      draft: {
        symbol: meta.symbol,
        direction: meta.direction,
        entry: meta.entry,
        stop: meta.stop,
        units: sizing.units,
        target: meta.target ?? meta.entry,
        dollarRisk: sizing.lossAtStop,
        costBps: meta.costBps,
      },
      error: null,
    });
  },

  commitDraft: async (invalidation, setup) => {
    const { draft } = get();
    if (!draft) throw new Error('no draft to commit');
    if (!invalidationValid({ invalidation })) {
      set({ error: `Invalidation needs at least ${MIN_INVALIDATION} characters.` });
      throw new Error('invalidation too short');
    }

    const trade: Trade = {
      id: crypto.randomUUID(),
      symbol: draft.symbol,
      direction: draft.direction,
      setup,
      plannedEntry: draft.entry,
      plannedStop: draft.stop,
      plannedUnits: draft.units,
      target: draft.target,
      dollarRisk: draft.dollarRisk,
      invalidation,
      openedAt: Date.now(),
      closedAt: null,
      netPnl: null,
      exitReason: null,
      note: '',
    };

    await putTrade(trade);
    set((s) => ({
      trades: sortTrades([trade, ...s.trades]),
      draft: null,
      error: null,
    }));
    return trade.id;
  },

  cancelDraft: () => set({ draft: null, error: null }),

  addTrade: async (trade) => {
    if (!invalidationValid(trade)) {
      set({ error: `Invalidation needs at least ${MIN_INVALIDATION} characters.` });
      throw new Error('invalidation too short');
    }
    await putTrade(trade);
    set((s) => ({ trades: sortTrades([trade, ...s.trades]), error: null }));
    return trade.id;
  },

  closeTrade: async (id, netPnl, reason) => {
    const current = get().trades.find((t) => t.id === id);
    if (!current) throw new Error(`unknown trade ${id}`);
    if (current.closedAt !== null) throw new Error('trade already closed');

    const next: Trade = { ...current, netPnl, exitReason: reason, closedAt: Date.now() };
    await putTrade(next);
    set((s) => ({ trades: s.trades.map((t) => (t.id === id ? next : t)) }));
  },

  editNote: async (id, note) => {
    const current = get().trades.find((t) => t.id === id);
    if (!current) return;
    const next: Trade = { ...current, note };
    await putTrade(next);
    set((s) => ({ trades: s.trades.map((t) => (t.id === id ? next : t)) }));
  },

  removeTrade: async (id) => {
    await deleteTrade(id);
    set((s) => ({ trades: s.trades.filter((t) => t.id !== id) }));
  },

  clearError: () => set({ error: null }),
}));

export const selectAudit = (s: { trades: readonly Trade[] }): Audit =>
  audit(s.trades);

export const selectOpenRisk = (s: { trades: readonly Trade[] }): Minor =>
  minor(
    s.trades
      .filter((t) => t.closedAt === null)
      .reduce((sum, t) => sum + Math.abs(t.plannedUnits * (t.plannedEntry - t.plannedStop)), 0),
  );

export const selectRealizedR = (t: Trade): number | null =>
  t.netPnl === null ? null : realizedR(t.netPnl, t.dollarRisk);
