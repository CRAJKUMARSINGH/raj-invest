import { useState } from 'react';

const TIMEFRAMES = ['1m', '5m', '15m', '1h'] as const;

export function TimeframeControl() {
  const [tf, setTf] = useState<(typeof TIMEFRAMES)[number]>('1m');
  return (
    <div role="group" aria-label="Timeframe" className="flex gap-1">
      {TIMEFRAMES.map((t) => (
        <button
          key={t}
          type="button"
          aria-pressed={tf === t}
          onClick={() => setTf(t)}
          className="px-2 py-0.5 text-xs"
        >
          {t}
        </button>
      ))}
    </div>
  );
}
