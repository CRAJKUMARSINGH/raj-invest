import { minor } from '../engine/money';
import { SCHEMA_VERSION } from '../db/schema';
import type { CloseLeg, Direction, ExitReason, Minor, Trade } from '../engine/types';

export const COLUMNS = [
  'schema', 'id', 'symbol', 'direction', 'setup', 'plannedEntry', 'plannedStop',
  'plannedUnits', 'target', 'dollarRisk', 'invalidation', 'openedAt', 'closedAt',
  'netPnl', 'exitReason', 'note', 'legs',
] as const;

const escapeCell = (v: string): string =>
  /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;

export function toCsv(trades: readonly Trade[]): string {
  const head = COLUMNS.join(',');
  const body = trades.map((t) =>
    [
      String(SCHEMA_VERSION), t.id, t.symbol, t.direction, t.setup,
      String(t.plannedEntry), String(t.plannedStop), String(t.plannedUnits),
      String(t.target), String(t.dollarRisk), t.invalidation,
      String(t.openedAt), t.closedAt === null ? '' : String(t.closedAt),
      t.netPnl === null ? '' : String(t.netPnl), t.exitReason ?? '', t.note,
      JSON.stringify(t.legs),
    ].map(escapeCell).join(','),
  );
  return [head, ...body].join('\r\n');
}

/** RFC 4180 reader. Returns raw rows; validation is separate. */
export function parseCsv(text: string): readonly (readonly string[])[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"') { quoted = true; continue; }
    if (ch === ',') { row.push(cell); cell = ''; continue; }
    if (ch === '\r') continue;
    if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; continue; }
    cell += ch;
  }
  if (cell !== '' || row.length > 0) { row.push(cell); rows.push(row); }
  return rows;
}

export interface RowError { readonly line: number; readonly message: string }

export interface ImportReport {
  readonly accepted: readonly Trade[];
  readonly errors: readonly RowError[];
  readonly warnings: readonly string[];
}

const int = (v: string | undefined): number | null => {
  if (v === undefined || v.trim() === '') return null;
  const n = Number(v);
  return Number.isSafeInteger(n) ? n : null;
};

export function validateRows(
  rows: readonly (readonly string[])[],
  currentSchema = SCHEMA_VERSION,
): ImportReport {
  const accepted: Trade[] = [];
  const errors: RowError[] = [];
  const warnings: string[] = [];

  if (rows.length === 0) {
    return { accepted, errors: [{ line: 0, message: 'file is empty' }], warnings };
  }

  const head = rows[0]!.map((h) => h.trim());
  const missing = COLUMNS.filter((c) => !head.includes(c) && c !== 'schema' && c !== 'legs');
  if (missing.length > 0) {
    return { accepted, errors: [{ line: 1, message: `missing columns: ${missing.join(', ')}` }], warnings };
  }

  const idx = (name: string) => head.indexOf(name);

  let sawOldSchema = false;

  for (let r = 1; r < rows.length; r++) {
    const cells = rows[r]!;
    if (cells.length === 1 && cells[0] === '') continue;
    const line = r + 1;
    const at = (name: string) => cells[idx(name)];

    const entry = int(at('plannedEntry'));
    const stop = int(at('plannedStop'));
    const units = int(at('plannedUnits'));
    const risk = int(at('dollarRisk'));
    const opened = int(at('openedAt'));
    const direction = at('direction') as Direction | undefined;

    if (!at('id')) { errors.push({ line, message: 'id is empty' }); continue; }
    if (!at('symbol')) { errors.push({ line, message: 'symbol is empty' }); continue; }
    if (direction !== 'long' && direction !== 'short') {
      errors.push({ line, message: `direction "${at('direction')}" is not long or short` });
      continue;
    }
    if (entry === null) { errors.push({ line, message: 'plannedEntry is not an integer' }); continue; }
    if (stop === null) { errors.push({ line, message: 'plannedStop is not an integer' }); continue; }
    if (units === null || units <= 0) { errors.push({ line, message: 'plannedUnits is not a positive integer' }); continue; }
    if (risk === null || risk <= 0) { errors.push({ line, message: 'dollarRisk is not a positive integer' }); continue; }
    if (opened === null) { errors.push({ line, message: 'openedAt is not an integer' }); continue; }
    if (!at('invalidation') || at('invalidation')!.trim().length < 8) {
      errors.push({ line, message: 'invalidation is missing or too short' });
      continue;
    }
    if ((direction === 'long' && stop >= entry) || (direction === 'short' && stop <= entry)) {
      errors.push({ line, message: 'stop is on the wrong side of entry' });
      continue;
    }

    const schema = int(at('schema'));
    if (schema !== null && schema < currentSchema && !sawOldSchema) {
      sawOldSchema = true;
      warnings.push(`file schema v${schema} is older than v${currentSchema}; imported with defaults`);
    }

    let legs: CloseLeg[] = [];
    const rawLegs = at('legs');
    if (rawLegs) {
      try {
        const parsed = JSON.parse(rawLegs);
        if (Array.isArray(parsed)) legs = parsed as CloseLeg[];
      } catch {
        errors.push({ line, message: 'legs is not valid JSON' });
        continue;
      }
    }

    const closedAt = int(at('closedAt'));
    const netPnl = int(at('netPnl'));
    if ((closedAt === null) !== (netPnl === null)) {
      errors.push({ line, message: 'closedAt and netPnl must both be set or both empty' });
      continue;
    }

    accepted.push({
      id: at('id')!, symbol: at('symbol')!, direction, setup: at('setup') ?? '',
      plannedEntry: minor(entry), plannedStop: minor(stop), plannedUnits: units,
      target: minor(int(at('target')) ?? entry), dollarRisk: minor(risk),
      invalidation: at('invalidation')!, openedAt: opened,
      closedAt, netPnl: netPnl === null ? null : minor(netPnl),
      exitReason: (at('exitReason') as ExitReason) || null,
      note: at('note') ?? '', legs,
    });
  }

  return { accepted, errors, warnings };
}
