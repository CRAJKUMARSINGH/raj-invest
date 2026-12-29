import Dexie, { type Table } from 'dexie';
import type { Trade } from '../engine/types';

export const SCHEMA_VERSION = 1;

/** Persisted shape carries its own schema version so imports can be validated. */
export interface TradeRow extends Trade {
  readonly schema: number;
}

export interface SnapshotRow {
  readonly id: string;
  readonly label: string;
  readonly createdAt: number;
  readonly config: string;
  readonly resultJson: string;
  readonly schema: number;
}

export interface SettingsRow {
  readonly key: string;
  readonly value: string;
}

export class RiskwrightDb extends Dexie {
  trades!: Table<TradeRow, string>;
  snapshots!: Table<SnapshotRow, string>;
  settings!: Table<SettingsRow, string>;

  constructor(name = 'riskwright') {
    super(name);
    // Additive only. A migration that drops data must ship a CSV escape hatch.
    this.version(1).stores({
      trades: 'id, openedAt, symbol, closedAt',
      snapshots: 'id, createdAt',
      settings: 'key',
    });
  }
}

export const db = new RiskwrightDb();
