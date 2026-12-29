import { create } from 'zustand';
import {
  clampLimitPct,
  evaluateGuardrail,
  minor,
  sizePosition,
  type Direction,
  type Guardrail,
  type Minor,
  type Sizing,
} from '@vitae/engine';

export interface Settings {
  readonly equity: Minor;
  readonly riskPercent: number;
  readonly costBps: number;
  readonly slippageBps: number;
  readonly limitPct: number;
}

export interface Levels {
  readonly direction: Direction;
  readonly entry: Minor | null;
  readonly stop: Minor | null;
  readonly target: Minor | null;
}

export interface Trade {
  readonly id: string;
  readonly symbol: string;
  readonly direction: Direction;
  readonly setup: string;
  readonly plannedEntry: Minor;
  readonly plannedStop: Minor;
  readonly plannedUnits: number;
  readonly target: Minor;
  readonly dollarRisk: Minor;
  readonly invalidation: string;
  readonly openedAt: number;
  readonly closedAt: number | null;
  readonly netPnl: Minor | null;
  readonly exitReason: string | null;
  readonly note: string;
}

export interface SweepAxes {
  readonly input: {
    readonly entry: number;
    readonly unitScale: number;
    readonly costBps: number;
    readonly direction: Direction;
  };
  readonly stops: readonly Minor[];
  readonly targets: readonly Minor[];
}

interface Ui {
  readonly focusedRegion: 'A' | 'B' | 'C' | 'D' | 'E' | null;
}

export interface State {
  readonly settings: Settings;
  readonly levels: Levels;
  readonly sizing: Sizing | null;
  readonly openRisk: Minor;
  readonly guardrail: Guardrail;
  readonly trades: readonly Trade[];
  readonly sweepAxes: SweepAxes | null;
  readonly journalWinRate: number;
  readonly ui: Ui;

  setLimitPct: (v: number) => void;
  setSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  setLevels: (patch: Partial<Levels>) => void;
  applyLevels: (patch: { stop?: Minor; target?: Minor }) => void;
  focusRegion: (id: 'A' | 'B' | 'C' | 'D' | 'E') => void;
  focusLevels: () => void;
  focusEntry: () => void;
  commitTrade: () => Promise<void>;
  exportCsv: () => Promise<void>;
  revertFocusedField: () => void;
}

const DEFAULT_SETTINGS: Settings = {
  equity: minor(2_500_000),
  riskPercent: 0.8,
  costBps: 20,
  slippageBps: 5,
  limitPct: 2,
};

const DEFAULT_LEVELS: Levels = {
  direction: 'long',
  entry: null,
  stop: null,
  target: null,
};

function recomputeSizing(settings: Settings, levels: Levels): Sizing | null {
  if (levels.entry === null || levels.stop === null) return null;
  return sizePosition({
    equity: settings.equity,
    riskFraction: settings.riskPercent / 100,
    entry: levels.entry,
    stop: levels.stop,
    costBps: settings.costBps,
    unitScale: 100,
    direction: levels.direction,
    target: levels.target ?? undefined,
  });
}

function recomputeAxes(
  settings: Settings,
  levels: Levels,
): SweepAxes | null {
  if (levels.entry === null) return null;
  const priceRisk = levels.stop !== null ? Math.abs(levels.entry - levels.stop) : 0;
  const step = Math.max(100, priceRisk || Math.round(levels.entry * 0.02));
  const entry = levels.entry;
  const long = levels.direction === 'long';
  const stops = Array.from({ length: 5 }, (_, i) =>
    minor(entry + (long ? -1 : 1) * step * (i + 1)));
  const targets = Array.from({ length: 5 }, (_, i) =>
    minor(entry + (long ? 1 : -1) * step * (i + 1)));
  return {
    input: {
      entry,
      unitScale: 100,
      costBps: settings.costBps,
      direction: levels.direction,
    },
    stops,
    targets,
  };
}

function recomputeGuardrail(
  openRisk: Minor,
  settings: Settings,
  previous: Guardrail,
): Guardrail {
  return evaluateGuardrail(openRisk, settings.equity, settings.limitPct, previous.breach);
}

function recomputeJournalWinRate(trades: readonly Trade[]): number {
  const closed = trades.filter((t) => t.netPnl !== null && t.dollarRisk > 0);
  if (closed.length === 0) return 0.4;
  const rs = closed.map((t) => t.netPnl! / t.dollarRisk);
  const wins = rs.filter((r) => r > 0).length;
  return wins / rs.length;
}

export const useStore = create<State>((set, get) => {
  const apply = (settings: Settings, levels: Levels, openRisk: Minor,
                  trades: readonly Trade[], previous: Guardrail): Partial<State> => ({
    settings,
    levels,
    sizing: recomputeSizing(settings, levels),
    sweepAxes: recomputeAxes(settings, levels),
    guardrail: recomputeGuardrail(openRisk, settings, previous),
    journalWinRate: recomputeJournalWinRate(trades),
  });

  return {
    settings: DEFAULT_SETTINGS,
    levels: DEFAULT_LEVELS,
    sizing: null,
    openRisk: 0 as Minor,
    guardrail: evaluateGuardrail(0 as Minor, DEFAULT_SETTINGS.equity,
                                 DEFAULT_SETTINGS.limitPct, false),
    trades: [],
    sweepAxes: null,
    journalWinRate: 0.4,
    ui: { focusedRegion: null },

    setLimitPct: (v) => {
      const settings = { ...get().settings, limitPct: clampLimitPct(v) };
      set({ ...apply(settings, get().levels, get().openRisk, get().trades,
                     get().guardrail), settings });
    },

    setSetting: (key, value) => {
      const settings = { ...get().settings, [key]: value };
      set(apply(settings, get().levels, get().openRisk, get().trades,
                get().guardrail));
    },

    setLevels: (patch) => {
      const levels = { ...get().levels, ...patch };
      set(apply(get().settings, levels, get().openRisk, get().trades,
                get().guardrail));
    },

    applyLevels: (patch) => {
      const levels = { ...get().levels };
      if (patch.stop !== undefined) (levels as { stop: Minor | null }).stop = patch.stop;
      if (patch.target !== undefined) (levels as { target: Minor | null }).target = patch.target;
      set(apply(get().settings, levels, get().openRisk, get().trades,
                get().guardrail));
    },

    focusRegion: (id) => {
      set({ ui: { focusedRegion: id } });
      if (typeof document !== 'undefined') {
        document.getElementById(`region-${id}`)?.focus();
      }
    },

    focusLevels: () => get().focusRegion('B'),
    focusEntry: () => {
      if (typeof document !== 'undefined') {
        document.getElementById('f-entry')?.focus();
      }
    },

    commitTrade: async () => {
      const { sizing, levels, settings, trades } = get();
      if (!sizing || sizing.units <= 0 || levels.entry === null || levels.stop === null) return;
      const trade: Trade = {
        id: crypto.randomUUID(),
        symbol: 'MANUAL',
        direction: levels.direction,
        setup: 'manual',
        plannedEntry: levels.entry,
        plannedStop: levels.stop,
        plannedUnits: sizing.units,
        target: levels.target ?? levels.entry,
        dollarRisk: sizing.lossAtStop,
        invalidation: 'close beyond stop',
        openedAt: Date.now(),
        closedAt: null,
        netPnl: null,
        exitReason: null,
        note: '',
      };
      const next = [...trades, trade];
      set({ trades: next, journalWinRate: recomputeJournalWinRate(next) });
    },

    exportCsv: async () => {
      const { trades } = get();
      const header = 'id,symbol,direction,entry,stop,units,risk,openedAt,closedAt,netPnl,note';
      const rows = trades.map((t) =>
        [t.id, t.symbol, t.direction, t.plannedEntry, t.plannedStop,
         t.plannedUnits, t.dollarRisk, t.openedAt, t.closedAt ?? '',
         t.netPnl ?? '', t.note].join(','));
      const csv = [header, ...rows].join('\n');
      if (typeof document === 'undefined') return;
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'vitae-journal.csv';
      a.click();
      URL.revokeObjectURL(url);
    },

    revertFocusedField: () => {},
  };
});

// E2E seam: a page may seed the guardrail before first paint.
const guardrailSeed = (globalThis as {
  __guardrailSeed?: { openRisk: number; limitPct: number };
}).__guardrailSeed;
if (guardrailSeed) {
  const s = useStore.getState();
  const settings = { ...s.settings, limitPct: guardrailSeed.limitPct };
  const openRisk = minor(guardrailSeed.openRisk);
  useStore.setState({
    settings,
    openRisk,
    guardrail: evaluateGuardrail(openRisk, settings.equity, settings.limitPct, false),
  });
}

export function useSizing(): Sizing | null {
  return useStore((s) => s.sizing);
}

export function useGuardrail(): Guardrail {
  return useStore((s) => s.guardrail);
}
