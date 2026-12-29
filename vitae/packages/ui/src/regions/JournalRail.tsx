import { useStore } from '@vitae/store';
import { format } from '../format';

export function JournalRail() {
  const trades = useStore((s) => s.trades);
  const commitTrade = useStore((s) => s.commitTrade);
  const exportCsv = useStore((s) => s.exportCsv);
  const recent = trades.slice(-5).reverse();

  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <div className="flex items-center justify-between">
        <h2 className="label">Journal</h2>
        <div className="flex gap-2">
          <button type="button" onClick={() => void commitTrade()}
                  className="text-xs underline">
            Log trade
          </button>
          <button type="button" onClick={() => void exportCsv()}
                  className="text-xs underline">
            Export CSV
          </button>
        </div>
      </div>

      {recent.length === 0 ? (
        <p className="text-xs text-[--muted]">No trades logged.</p>
      ) : (
        <ul className="space-y-1 text-xs">
          {recent.map((t) => (
            <li key={t.id} className="flex justify-between font-num tabular-nums">
              <span>{t.symbol} {t.direction}</span>
              <span>{t.plannedUnits}u · risk {format(t.dollarRisk)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
