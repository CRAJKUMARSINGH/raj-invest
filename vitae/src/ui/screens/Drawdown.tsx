import { useState } from 'react';
import { format, minor, parse } from '../../engine/money';
import { drawdown, recoveryTable, requiredRecovery } from '../../engine/drawdown';
import { NumberField } from '../primitives/NumberField';
import { ProvenanceLink } from '../primitives/ProvenanceLink';

export function Drawdown() {
  const [peak, setPeak] = useState('30000');
  const [equity, setEquity] = useState('24000');
  const [riskPct, setRiskPct] = useState('2');

  const peakM = parse(peak);
  const equityM = parse(equity);
  const pct = Number(riskPct);

  const d = peakM !== null && equityM !== null && peakM > 0 ? drawdown(peakM, equityM) : null;
  const gain = d === null ? null : requiredRecovery(d);

  const rows =
    equityM !== null && Number.isFinite(pct) && pct > 0
      ? recoveryTable(equityM, pct / 100, 10)
      : [];

  return (
    <section className="drawdown" aria-labelledby="dd-h">
      <div className="calc__inputs">
        <h1 id="dd-h" className="calc__title">
          Drawdown &amp; recovery
        </h1>
        <p className="field__desc">
          d = 1 − equity / peak. The gain to get back to the peak is d / (1 − d).{' '}
          <ProvenanceLink section="3-drawdown-and-recovery" />
        </p>

        <NumberField
          label="Peak equity"
          value={peak}
          onChange={setPeak}
          autoFocus
          hint="Account high-water mark."
        />
        <NumberField
          label="Current equity"
          value={equity}
          onChange={setEquity}
          hint="Equity now."
        />
        <NumberField
          label="Risk per trade"
          suffix="%"
          value={riskPct}
          onChange={setRiskPct}
          provenance={{ href: '/docs/02-math-spec.md#3-drawdown-and-recovery', text: '§3 streak' }}
          hint="Fraction of equity lost per losing trade."
        />
      </div>

      <aside className="calc__result">
        <div role="status" aria-live="polite" className="result">
          {d === null || gain === null ? (
            <p className="result__hint">Enter peak and current equity.</p>
          ) : (
            <>
              <p className="result__units">
                <span className="result__num">{(d * 100).toFixed(1)}%</span> drawdown
              </p>
              <dl className="result__grid">
                <dt>Lost</dt>
                <dd>{format(minor((peakM ?? 0) - (equityM ?? 0)))}</dd>
                <dt>Gain to recover</dt>
                <dd>{Number.isFinite(gain) ? `${(gain * 100).toFixed(1)}%` : 'unrecoverable'}</dd>
              </dl>
            </>
          )}
        </div>

        <table className="table">
          <caption className="visually-hidden">Losing-streak decay</caption>
          <thead>
            <tr>
              <th scope="col">Losses</th>
              <th scope="col">Equity</th>
              <th scope="col">Down</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.n}>
                <td>{r.n}</td>
                <td className="num">{format(r.equity)}</td>
                <td className="num">{r.lossPct.toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </aside>
    </section>
  );
}
