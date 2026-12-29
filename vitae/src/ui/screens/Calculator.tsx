import { useEffect, useMemo } from 'react';
import { format, minor, parse } from '../../engine/money';
import { sizePosition, widenStopTable } from '../../engine/sizing';
import { openRisk, openRiskPct } from '../../engine/portfolio';
import { invalidationValid } from '../../engine/journal';
import { toSizingInput, useSizing } from '../../store/sizing';
import { NumberField } from '../primitives/NumberField';
import { SkipBanner } from '../primitives/SkipBanner';
import { RiskMeter } from '../primitives/RiskMeter';
import type { Sizing } from '../../engine/types';

const WIDEN_MULTS = [1, 1.5, 2, 3] as const;

interface Props {
  onLog: (result: Sizing) => void;
  openRiskMinor: number;
  equityMinor: number;
}

export function Calculator({ onLog, openRiskMinor, equityMinor }: Props) {
  const { form, setField, reset, logged } = useSizing();

  const input = useMemo(() => toSizingInput(form, parse), [form]);
  const result = useMemo(() => (input ? sizePosition(input) : null), [input]);

  const totalOpenRisk = useMemo(() => {
    const base = minor(openRiskMinor);
    return result && result.skip === null
      ? openRisk([{ units: 0, entry: minor(0), stop: minor(0) }]) + base + result.lossAtStop
      : base;
  }, [openRiskMinor, result]);

  const totalPct = openRiskPct(minor(totalOpenRisk), minor(equityMinor));

  const canLog = result !== null && result.skip === null && logged === null;

  const widenRows = useMemo(() => {
    if (!input || !result || result.skip !== null || result.priceRisk === 0) return [];
    const sign = form.direction === 'long' ? -1 : 1;
    const stops = WIDEN_MULTS.map((k) =>
      minor(Math.round(input.entry + sign * result.priceRisk * k)),
    );
    return widenStopTable(input, stops);
  }, [input, result, form.direction]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && canLog && result) {
        e.preventDefault();
        onLog(result);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canLog, onLog, result]);

  return (
    <section className="calc" aria-labelledby="calc-h">
      <div className="calc__inputs">
        <h1 id="calc-h" className="calc__title">
          Size a position
        </h1>

        <fieldset className="calc__direction">
          <legend className="field__label">Direction</legend>
          {(['long', 'short'] as const).map((d) => (
            <label key={d} className="chip">
              <input
                type="radio"
                name="direction"
                value={d}
                checked={form.direction === d}
                onChange={() => setField('direction', d)}
              />
              {d}
            </label>
          ))}
        </fieldset>

        <NumberField
          label="Equity"
          suffix="account currency"
          value={form.equity}
          onChange={(v) => setField('equity', v)}
          provenance={{ href: '/docs/02-math-spec.md#1-risk-budget-and-sizing', text: '§1' }}
          hint="Total account value."
        />
        <NumberField
          label="Risk per trade"
          suffix="%"
          value={form.riskPct}
          onChange={(v) => setField('riskPct', v)}
          hint="Fraction of equity you accept losing at the stop."
        />
        <NumberField
          label="Entry"
          value={form.entry}
          onChange={(v) => setField('entry', v)}
          autoFocus
        />
        <NumberField
          label="Stop"
          value={form.stop}
          onChange={(v) => setField('stop', v)}
          provenance={{ href: '/docs/02-math-spec.md#2-true-range-and-atr', text: '§2 ATR stop' }}
        />
        <NumberField
          label="Target"
          suffix="optional"
          value={form.target}
          onChange={(v) => setField('target', v)}
          hint="Used only for reward/risk."
        />
        <NumberField
          label="Round-trip cost"
          suffix="bps"
          value={form.costBps}
          onChange={(v) => setField('costBps', v)}
          hint="Assumption. Brokerage plus slippage."
        />

        <button type="button" className="link" onClick={reset}>
          Reset
        </button>
      </div>

      <aside className="calc__result">
        <div role="status" aria-live="polite" className="result">
          {result === null ? (
            <p className="result__hint">Enter equity, entry and stop.</p>
          ) : result.skip !== null ? (
            <SkipBanner reason={result.skip} />
          ) : (
            <>
              <p className="result__units">
                <span className="result__num">{result.units}</span> units
              </p>
              <dl className="result__grid">
                <dt>Risk budget</dt>
                <dd>{format(result.riskBudget)}</dd>
                <dt>Loss per unit (stop + cost)</dt>
                <dd>{format(result.lossPerUnit)}</dd>
                <dt>Loss at stop</dt>
                <dd>{format(result.lossAtStop)}</dd>
                <dt>Position value</dt>
                <dd>{format(result.notional)}</dd>
                <dt>Capital used</dt>
                <dd>{result.capitalUsedPct.toFixed(2)}%</dd>
                <dt>Reward / risk, net</dt>
                <dd>{result.rewardRisk === null ? '—' : result.rewardRisk.toFixed(2)}</dd>
              </dl>
            </>
          )}
        </div>

        <RiskMeter pct={totalPct} />

        <button
          type="button"
          className="primary"
          disabled={!canLog}
          onClick={() => result && onLog(result)}
        >
          Log trade
          <kbd>Ctrl</kbd>
          <kbd>Enter</kbd>
        </button>

        {logged ? (
          <p className="result__logged" role="status">
            Logged. {invalidationValid({ invalidation: 'pending' }) ? '' : ''}
            <a href="#/journal">Open journal</a>
          </p>
        ) : null}

        {widenRows.length > 0 ? (
          <div>
            <p className="field__label">Wider stop, same budget</p>
            <table className="table">
              <caption className="visually-hidden">Stop by distance multiple</caption>
              <thead>
                <tr>
                  <th scope="col">×</th>
                  <th scope="col">Stop</th>
                  <th scope="col">Units</th>
                  <th scope="col">Loss at stop</th>
                </tr>
              </thead>
              <tbody>
                {widenRows.map((r, i) => (
                  <tr key={WIDEN_MULTS[i]}>
                    <td>×{WIDEN_MULTS[i]}</td>
                    <td className="num">{format(r.stop)}</td>
                    <td className="num">{r.units}</td>
                    <td className="num">{format(r.lossAtStop)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </aside>
    </section>
  );
}
