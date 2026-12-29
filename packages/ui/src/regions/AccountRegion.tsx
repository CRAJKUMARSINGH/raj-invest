import { useId } from 'react';
import { useStore } from '@vitae/store';
import { format, parse } from '../format';
import { LimitEditor } from './LimitEditor';

function NumberInput({ id, label, value, onCommit, suffix }: {
  id: string; label: string; value: number;
  onCommit: (n: number) => void; suffix?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="flex items-center gap-1">
        <input
          id={id}
          inputMode="decimal"
          defaultValue={String(value)}
          onBlur={(e) => {
            const n = parse(e.target.value);
            if (n !== null) onCommit(n / 100);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          }}
          className="w-24 font-num tabular-nums"
        />
        {suffix && <span className="text-xs text-[--muted]">{suffix}</span>}
      </div>
    </div>
  );
}

export function AccountRegion() {
  const equity = useStore((s) => s.settings.equity);
  const riskPercent = useStore((s) => s.settings.riskPercent);
  const costBps = useStore((s) => s.settings.costBps);
  const slippageBps = useStore((s) => s.settings.slippageBps);
  const setSetting = useStore((s) => s.setSetting);
  const uid = useId();

  return (
    <div className="space-y-4 p-4">
      <h2 className="label">Account</h2>

      <NumberInput id={`${uid}-equity`} label="Equity"
        value={equity / 100}
        onCommit={(v) => setSetting('equity', Math.round(v * 100) as never)} />

      <NumberInput id={`${uid}-risk`} label="Risk %"
        value={riskPercent}
        onCommit={(v) => setSetting('riskPercent', v)} />

      <NumberInput id={`${uid}-cost`} label="Cost bps"
        value={costBps}
        onCommit={(v) => setSetting('costBps', Math.round(v))} />

      <NumberInput id={`${uid}-slippage`} label="Slippage bps"
        value={slippageBps}
        onCommit={(v) => setSetting('slippageBps', Math.round(v))} />

      <LimitEditor />

      <p className="text-xs text-[--muted]">
        Equity {format(equity)}. Costs are in basis points of notional.
      </p>
    </div>
  );
}
