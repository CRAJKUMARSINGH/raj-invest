import { create } from 'zustand';
import type { Direction, Sizing } from '../engine/types';

export interface SizingForm {
  equity: string;
  riskPct: string;
  entry: string;
  stop: string;
  costBps: string;
  target: string;
  direction: Direction;
}

const INITIAL: SizingForm = {
  equity: '25000',
  riskPct: '0.8',
  entry: '',
  stop: '',
  costBps: '20',
  target: '',
  direction: 'long',
};

interface SizingStore {
  form: SizingForm;
  setField: <K extends keyof SizingForm>(key: K, value: SizingForm[K]) => void;
  reset: () => void;
  logged: string | null;
  markLogged: (id: string | null) => void;
}

export const useSizing = create<SizingStore>((set) => ({
  form: INITIAL,
  setField: (key, value) => set((s) => ({ form: { ...s.form, [key]: value } })),
  reset: () => set({ form: INITIAL, logged: null }),
  logged: null,
  markLogged: (id) => set({ logged: id }),
}));

export function toSizingInput(form: SizingForm, parse: (v: string) => number | null) {
  const equity = parse(form.equity);
  const entry = parse(form.entry);
  const stop = parse(form.stop);
  if (equity === null || entry === null || stop === null) return null;

  const riskPct = Number(form.riskPct);
  if (!Number.isFinite(riskPct) || riskPct <= 0) return null;

  const target = parse(form.target);

  return {
    equity: equity as Sizing['riskBudget'],
    riskFraction: riskPct / 100,
    entry: entry as Sizing['riskBudget'],
    stop: stop as Sizing['riskBudget'],
    costBps: Number(form.costBps) || 0,
    unitScale: 1,
    direction: form.direction,
    ...(target === null ? {} : { target: target as Sizing['riskBudget'] }),
  };
}
