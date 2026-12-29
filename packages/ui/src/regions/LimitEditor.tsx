import { useId, useState } from 'react';
import { clampLimitPct, DEFAULT_LIMIT_PCT, LIMIT_MAX, LIMIT_MIN, LIMIT_WARN } from '@vitae/engine';
import { useStore } from '@vitae/store';

export function LimitEditor() {
  const id = useId();
  const hintId = `${id}-hint`;
  const limitPct = useStore((s) => s.settings.limitPct);
  const setLimitPct = useStore((s) => s.setLimitPct);
  const [draft, setDraft] = useState<string | null>(null);

  const commit = (raw: string) => {
    const parsed = Number(raw.replace(',', '.'));
    setLimitPct(clampLimitPct(parsed));
    setDraft(null);
  };

  const step = (delta: number) => setLimitPct(clampLimitPct(limitPct + delta));
  const shown = draft ?? limitPct.toFixed(1);
  const invalid = draft !== null && !Number.isFinite(Number(draft.replace(',', '.')));

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="label">Open risk limit</label>

      <div className="flex items-center gap-1">
        <button type="button" onClick={() => step(-0.1)}
                aria-label="Decrease limit by 0.1 percent"
                disabled={limitPct <= LIMIT_MIN}>−</button>

        <input
          id={id}
          inputMode="decimal"
          role="spinbutton"
          aria-valuemin={LIMIT_MIN}
          aria-valuemax={LIMIT_MAX}
          aria-valuenow={limitPct}
          aria-valuetext={`${limitPct} percent`}
          aria-describedby={hintId}
          aria-invalid={invalid || undefined}
          value={shown}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); commit((e.target as HTMLInputElement).value); }
            if (e.key === 'Escape') { e.preventDefault(); setDraft(null); }
            if (e.key === 'ArrowUp') { e.preventDefault(); step(0.1); }
            if (e.key === 'ArrowDown') { e.preventDefault(); step(-0.1); }
          }}
          className="w-14 text-right font-num tabular-nums"
        />
        <span className="text-xs text-[--muted]">%</span>

        <button type="button" onClick={() => step(0.1)}
                aria-label="Increase limit by 0.1 percent"
                disabled={limitPct >= LIMIT_MAX}>+</button>
      </div>

      <p id={hintId} className="text-xs text-[--muted]">
        {invalid
          ? `Enter a number between ${LIMIT_MIN} and ${LIMIT_MAX}.`
          : limitPct > LIMIT_WARN
            ? `${limitPct}% is wide. Most books guardrail under ${LIMIT_WARN}%.`
            : `Range ${LIMIT_MIN}–${LIMIT_MAX}%. Default ${DEFAULT_LIMIT_PCT}%.`}
      </p>

      <button type="button" onClick={() => setLimitPct(DEFAULT_LIMIT_PCT)}
              disabled={limitPct === DEFAULT_LIMIT_PCT}
              className="text-xs underline">
        Reset to {DEFAULT_LIMIT_PCT}%
      </button>
    </div>
  );
}
