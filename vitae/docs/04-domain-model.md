# Domain model

```ts
export type Minor = number & { readonly __brand: 'Minor' };
export interface Instrument {
  readonly symbol: string;
  readonly currency: string;
  readonly unitScale: number;      // 1 shares · 1e8 crypto
  readonly tickMinor: Minor;
}

export type SkipReason =
  | 'stop-equals-entry' | 'empty-budget'
  | 'rounds-to-zero'    | 'stop-wrong-side';

export interface SizingInput {
  readonly equity: Minor; readonly riskFraction: number;
  readonly entry: Minor;  readonly stop: Minor;
  readonly costBps: number; readonly unitScale: number;
  readonly direction: 'long' | 'short'; readonly target?: Minor;
}

export interface Sizing {
  readonly riskBudget: Minor; readonly priceRisk: Minor;
  readonly costPerUnit: Minor; readonly lossPerUnit: Minor;
  readonly units: number; readonly notional: Minor;
  readonly capitalUsedPct: number; readonly rewardRisk: number | null;
  readonly lossAtStop: Minor; readonly skip: SkipReason | null;
}

export interface Trade {
  readonly id: string; readonly schema: number;
  readonly symbol: string; readonly direction: 'long' | 'short';
  readonly setup: string;
  readonly plannedEntry: Minor; readonly plannedStop: Minor;
  readonly plannedUnits: number; readonly target: Minor;
  readonly dollarRisk: Minor;
  readonly invalidation: string;          // required, non-empty
  readonly openedAt: number; readonly closedAt: number | null;
  readonly netPnl: Minor | null; readonly exitReason: ExitReason | null;
  readonly note: string;
}

export type ExitReason =
  | 'target' | 'stop' | 'batches' | 'timeout' | 'manual' | 'invalidated';
```

## Invariants

1. `units * unitScale` is an integer
2. `dollarRisk` freezes at entry, never recomputed
3. `closedAt !== null` iff `netPnl !== null`
4. `stop` sits on the correct side of `entry` for `direction`
5. Every persisted record carries `schema`
6. `realizedR` is derived; there is no stored column

## Persistence

Dexie `version(1)`: `trades` (index `openedAt`, `symbol`), `snapshots` (index
`createdAt`), `settings` (singleton). Additive only.
