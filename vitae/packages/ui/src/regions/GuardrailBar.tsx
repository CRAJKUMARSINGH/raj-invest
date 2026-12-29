import { useGuardrail } from '@vitae/store';
import { format } from '../format';

export function GuardrailBar() {
  const g = useGuardrail();
  const width = Math.min(100, g.limitPct === 0 ? 0 : (g.pct / g.limitPct) * 100);

  return (
    <div className="flex items-center gap-2 text-xs" data-breach={g.breach}>
      <span className="label">Guardrail</span>
      <span className="font-num tabular-nums">
        {format(g.openRisk)} / {format(g.limit)}
      </span>
      <div
        role="meter"
        aria-label="Open risk against limit"
        aria-valuemin={0}
        aria-valuemax={g.limitPct}
        aria-valuenow={Number(g.pct.toFixed(2))}
        className="h-1.5 w-24 overflow-hidden rounded-full bg-[--line]"
      >
        <div
          className={`h-full ${g.breach ? 'bg-[--danger]' : 'bg-[--accent]'}`}
          style={{ width: `${width}%` }}
        />
      </div>
      {g.breach && <span className="text-[--danger]">breach</span>}
    </div>
  );
}
