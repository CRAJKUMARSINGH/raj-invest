import { useGuardrail } from '@vitae/store';
import type { Minor } from '@vitae/engine';
import { format } from '../format';

export function RiskMeter() {
  const g = useGuardrail();

  const width = Math.min(100, g.limitPct === 0 ? 0 : (g.pct / g.limitPct) * 100);

  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between text-xs">
        <span className="label">Open risk</span>
        {/* Both numbers, always. A bar alone is not a number. */}
        <span className="font-num tabular-nums">
          {format(g.openRisk)} / {format(g.limit)}
          <span className="ml-1 text-[--muted]">({g.pct.toFixed(2)}%)</span>
        </span>
      </div>

      <div
        role="meter"
        data-breach={g.breach}
        aria-label="Open risk against limit"
        aria-valuemin={0}
        aria-valuemax={g.limitPct}
        aria-valuenow={Number(g.pct.toFixed(2))}
        aria-valuetext={`${g.pct.toFixed(2)} percent of a ${g.limitPct} percent limit`}
        className="h-1.5 overflow-hidden rounded-full bg-[--line]"
      >
        <div
          className={`h-full ${g.breach ? 'bg-[--danger]' : 'bg-[--accent]'}`}
          style={{ width: `${width}%` }}
        />
      </div>

      {g.breach && (
        <p role="alert" className="text-xs text-[--danger]">
          Open risk is over the {g.limitPct}% limit by {format(-g.headroom as Minor)}.
          Correlation is not a loss limit.
        </p>
      )}
    </div>
  );
}
