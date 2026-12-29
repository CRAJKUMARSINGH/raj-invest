import { useState } from 'react';
import { parse } from '../../engine/money';
import { remainingUnits } from '../../engine/journal';
import type { ExitReason, Minor, Trade } from '../../engine/types';

interface Props {
  trade: Trade;
  onClose: (units: number, price: Minor, reason: ExitReason) => Promise<void>;
}

const REASONS: readonly ExitReason[] = ['target', 'stop', 'manual', 'timeout', 'invalidated'];

export function CloseRow({ trade, onClose }: Props) {
  const [open, setOpen] = useState(false);
  const [units, setUnits] = useState(String(remainingUnits(trade)));
  const [price, setPrice] = useState('');
  const [reason, setReason] = useState<ExitReason>('manual');
  const [err, setErr] = useState<string | null>(null);

  const remaining = remainingUnits(trade);

  if (!open) {
    return (
      <button type="button" className="link" onClick={() => setOpen(true)}>
        Close
      </button>
    );
  }

  const submit = async () => {
    const p = parse(price);
    const u = Number(units);
    if (p === null) return setErr('Exit price is not a number.');
    if (!Number.isInteger(u) || u <= 0 || u > remaining) {
      return setErr(`Units must be 1 to ${remaining}.`);
    }
    setErr(null);
    await onClose(u, p, reason);
    setOpen(false);
    setPrice('');
  };

  return (
    <div className="close-row">
      <label>
        Units
        <input
          className="field__input num"
          value={units}
          inputMode="numeric"
          onChange={(e) => setUnits(e.target.value)}
        />
      </label>
      <label>
        Exit price
        <input
          className="field__input num"
          value={price}
          inputMode="decimal"
          onChange={(e) => setPrice(e.target.value)}
        />
      </label>
      <label>
        Reason
        <select
          className="field__input"
          value={reason}
          onChange={(e) => setReason(e.target.value as ExitReason)}
        >
          {REASONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className="primary" onClick={submit}>
        Confirm
      </button>
      <button type="button" className="link" onClick={() => setOpen(false)}>
        Cancel
      </button>
      {err ? (
        <p className="field__error" role="alert">
          {err}
        </p>
      ) : null}
      {remaining < trade.plannedUnits ? (
        <p className="muted">{remaining} of {trade.plannedUnits} units remain.</p>
      ) : null}
    </div>
  );
}
