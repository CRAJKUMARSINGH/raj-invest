/** Money in minor units. Never a float — see ADR 0002. */
export type Minor = number & { readonly __brand: 'Minor' };

export type Direction = 'long' | 'short';

export type SkipReason =
  | 'stop-equals-entry'
  | 'empty-budget'
  | 'rounds-to-zero'
  | 'stop-wrong-side';

export interface Instrument {
  readonly symbol: string;
  readonly currency: string;
  readonly unitScale: number;
  readonly tickMinor: Minor;
}

export interface Bar {
  readonly t: number;
  readonly o: Minor;
  readonly h: Minor;
  readonly l: Minor;
  readonly c: Minor;
  readonly v: number;
}

export interface SizingInput {
  readonly equity: Minor;
  readonly riskFraction: number;
  readonly entry: Minor;
  readonly stop: Minor;
  readonly costBps: number;
  readonly unitScale: number;
  readonly direction: Direction;
  readonly target?: Minor;
}

export interface Sizing {
  readonly riskBudget: Minor;
  readonly priceRisk: Minor;
  readonly costPerUnit: Minor;
  readonly lossPerUnit: Minor;
  readonly units: number;
  readonly notional: Minor;
  readonly capitalUsedPct: number;
  readonly rewardRisk: number | null;
  readonly lossAtStop: Minor;
  readonly skip: SkipReason | null;
}

export interface WidenRow {
  readonly stop: Minor;
  readonly units: number;
  readonly lossAtStop: Minor;
  readonly lossPct: number;
  readonly skip: SkipReason | null;
}

export interface BookLevel {
  readonly price: Minor;
  readonly size: number;
}

export interface Fill {
  readonly filled: number;
  readonly notional: Minor;
  readonly avgFill: number;
  readonly fee: Minor;
}

export interface Batch {
  readonly price: Minor;
  readonly units: number;
}

export interface ExitPlan {
  readonly pnl: Minor;
  readonly r: number;
  readonly risk: Minor;
}

export type ExitReason =
  | 'target'
  | 'stop'
  | 'batches'
  | 'timeout'
  | 'manual'
  | 'invalidated';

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
  readonly exitReason: ExitReason | null;
  readonly note: string;
}

export interface Audit {
  readonly n: number;
  readonly winRate: number;
  readonly netR: number;
  readonly profitFactor: number | null;
  readonly maxDrawdownR: number;
  readonly evWithoutBest: number | null;
}

export class InsufficientLiquidity extends Error {
  constructor(readonly unfilled: number) {
    super(`book short by ${unfilled} units`);
    this.name = 'InsufficientLiquidity';
  }
}
