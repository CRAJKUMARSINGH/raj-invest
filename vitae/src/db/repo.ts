import { db, SCHEMA_VERSION } from './schema';
import type { Trade } from '../engine/types';

export async function allTrades(): Promise<readonly Trade[]> {
  return db.trades.orderBy('openedAt').reverse().toArray();
}

export async function putTrade(trade: Trade): Promise<void> {
  await db.trades.put({ ...trade, schema: SCHEMA_VERSION });
}

export async function deleteTrade(id: string): Promise<void> {
  await db.trades.delete(id);
}

export async function getSetting(key: string): Promise<string | null> {
  const row = await db.settings.get(key);
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await db.settings.put({ key, value });
}
