import Dexie, { type Table } from 'dexie';

export const SCHEMA_VERSION = 1;

/** Every persisted record carries its own schema version for import checks. */
export interface TradeRow {
  readonly id: string;
  readonly symbol: string;
  readonly direction: string;
  readonly setup: string;
  readonly plannedEntry: number;
  readonly plannedStop: number;
  readonly plannedUnits: number;
  readonly target: number;
  readonly dollarRisk: number;
  readonly invalidation: string;
  readonly openedAt: number;
  readonly closedAt: number | null;
  readonly netPnl: number | null;
  readonly exitReason: string | null;
  readonly note: string;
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

export class VitaeDb extends Dexie {
  trades!: Table<TradeRow, string>;
  snapshots!: Table<SnapshotRow, string>;
  settings!: Table<SettingsRow, string>;

  constructor(name = 'vitae') {
    super(name);
    // Additive only. A destructive migration must ship a CSV escape hatch.
    this.version(1).stores({
      trades: 'id, openedAt, symbol, closedAt',
      snapshots: 'id, createdAt',
      settings: 'key',
    });
  }
}

export const db = new VitaeDb();

export async function putTrade(row: Omit<TradeRow, 'schema'>): Promise<void> {
  await db.trades.put({ ...row, schema: SCHEMA_VERSION });
}

export async function allTrades(): Promise<TradeRow[]> {
  return db.trades.orderBy('openedAt').reverse().toArray();
}

export async function putSetting(key: string, value: string): Promise<void> {
  await db.settings.put({ key, value });
}

export async function getSetting(key: string): Promise<string | undefined> {
  return (await db.settings.get(key))?.value;
}
