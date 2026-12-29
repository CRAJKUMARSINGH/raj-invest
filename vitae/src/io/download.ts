import { toCsv } from './csv';
import type { Trade } from '../engine/types';

export function downloadJournal(trades: readonly Trade[]): void {
  const date = new Date().toISOString().slice(0, 10);
  const blob = new Blob([toCsv(trades)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `journal-${date}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
