import { useState } from 'react';
import { useStore } from '@vitae/store';
import type { Minor } from '@vitae/engine';
import { format, parse } from '../format';
import { ChartOverlay } from './ChartOverlay';
import { SweepOverlay } from './SweepOverlay';

function LevelInput({ id, label, value, onCommit }: {
  id: string; label: string; value: Minor | null;
  onCommit: (m: Minor | null) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (value === null ? '' : format(value));

  const commit = (raw: string) => {
    if (raw.trim() === '') { onCommit(null); setDraft(null); return; }
    const m = parse(raw);
    if (m !== null) onCommit(m);
    setDraft(null);
  };

  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input
        id={id}
        inputMode="decimal"
        value={shown}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); commit((e.target as HTMLInputElement).value); }
          if (e.key === 'Escape') { e.preventDefault(); setDraft(null); }
        }}
        className="w-28 font-num tabular-nums"
      />
    </div>
  );
}

export function LevelsRegion() {
  const levels = useStore((s) => s.levels);
  const setLevels = useStore((s) => s.setLevels);
  const sizing = useStore((s) => s.sizing);
  const [overlay, setOverlay] = useState<'chart' | 'sweep' | null>(null);

  return (
    <div className="relative flex h-full flex-col gap-4 p-4">
      <h2 className="label">Levels</h2>

      <div className="flex flex-wrap items-end gap-4">
        <LevelInput id="f-entry" label="Entry"
          value={levels.entry}
          onCommit={(m) => setLevels({ entry: m })} />
        <LevelInput id="f-stop" label="Stop"
          value={levels.stop}
          onCommit={(m) => setLevels({ stop: m })} />
        <LevelInput id="f-target" label="Target"
          value={levels.target}
          onCommit={(m) => setLevels({ target: m })} />
      </div>

      <div className="flex gap-2" role="group" aria-label="Direction">
        {(['long', 'short'] as const).map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={levels.direction === d}
            onClick={() => setLevels({ direction: d })}
            className="px-3 py-1 text-sm"
          >
            {d === 'long' ? 'Long' : 'Short'}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={() => setOverlay('chart')}
                className="text-sm underline">
          Open chart
        </button>
        <button type="button" onClick={() => setOverlay('sweep')}
                className="text-sm underline">
          Sweep stops and targets
        </button>
      </div>

      {sizing && sizing.priceRisk > 0 && (
        <p className="text-xs text-[--muted]">
          Price risk {format(sizing.priceRisk)} per unit.
          {' '}Widening the stop by one ATR buffer is in the math spec §2.
        </p>
      )}

      {overlay === 'chart' && (
        <ChartOverlay onClose={() => setOverlay(null)} />
      )}
      {overlay === 'sweep' && (
        <SweepOverlay onClose={() => setOverlay(null)} />
      )}
    </div>
  );
}

