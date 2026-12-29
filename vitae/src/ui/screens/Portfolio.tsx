import { useMemo, useState } from 'react';
import { format, parse } from '../../engine/money';
import {
  correlationTable,
  DEFAULT_OPEN_RISK_GUARDRAIL_PCT,
  openRisk,
  openRiskPct,
} from '../../engine/portfolio';
import type { Minor } from '../../engine/types';
import { NumberField } from '../primitives/NumberField';
import { RiskMeter } from '../primitives/RiskMeter';
import { ProvenanceLink } from '../primitives/ProvenanceLink';

interface Row {
  units: string;
  entry: string;
  stop: string;
}

const DEFAULT_ROWS: readonly Row[] = [{ units: '90', entry: '100.00', stop: '96.25' }];

export function Portfolio() {
  const [equity, setEquity] = useState('25000');
  const [rows, setRows] = useState<Row[]>([...DEFAULT_ROWS]);
  const [weightA, setWeightA] = useState('50');
  const [sigmaA, setSigmaA] = useState('2');
  const [weightB, setWeightB] = useState('50');
  const [sigmaB, setSigmaB] = useState('2');

  const equityM = parse(equity);

  const parsedRows = useMemo(
    () =>
      rows.map((r) => {
        const units = Number(r.units);
        const entry = parse(r.entry);
        const stop = parse(r.stop);
        return {
          units,
          entry,
          stop,
          valid: Number.isFinite(units) && units > 0 && entry !== null && stop !== null,
        };
      }),
    [rows],
  );

  const risk = useMemo<Minor>(
    () =>
      openRisk(
        parsedRows
          .filter((r) => r.valid)
          .map((r) => ({ units: r.units, entry: r.entry as Minor, stop: r.stop as Minor })),
      ),
    [parsedRows],
  );

  const pct = equityM !== null && equityM > 0 ? openRiskPct(risk, equityM) : 0;

  const a = Number(weightA) / 100;
  const sa = Number(sigmaA) / 100;
  const b = Number(weightB) / 100;
  const sb = Number(sigmaB) / 100;
  const volValid = [a, sa, b, sb].every((n) => Number.isFinite(n) && n >= 0);

  const volRows = volValid ? correlationTable(a, sa, b, sb) : [];

  const setRow = (i: number, key: keyof Row, value: string) =>
    setRows((prev) => prev.map((r, j) => (j === i ? { ...r, [key]: value } : r)));

  return (
    <section className="portfolio" aria-labelledby="pf-h">
      <div className="calc__inputs">
        <h1 id="pf-h" className="calc__title">Portfolio</h1>
        <p className="field__desc">
          openRisk = Σ unitsᵢ · |entryᵢ − stopᵢ|. σ²p = wA²σA² + wB²σB² + 2·wA·wB·ρ·σA·σB.{' '}
          <ProvenanceLink section="5-portfolio" />
        </p>

        <NumberField
          label="Equity"
          suffix="account currency"
          value={equity}
          onChange={setEquity}
          autoFocus
          hint="Total account value the guardrail is measured against."
        />

        <div className="field">
          <span className="field__label">Open positions</span>
          <table className="table">
            <caption className="visually-hidden">Open positions</caption>
            <thead>
              <tr>
                <th scope="col">Units</th>
                <th scope="col">Entry</th>
                <th scope="col">Stop</th>
                <th scope="col">Risk</th>
                <th scope="col"><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {parsedRows.map((r, i) => (
                <tr key={i}>
                  <td>
                    <input
                      className="field__input"
                      inputMode="numeric"
                      autoComplete="off"
                      aria-label={`Position ${i + 1} units`}
                      value={rows[i].units}
                      onChange={(e) => setRow(i, 'units', e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      className="field__input"
                      inputMode="decimal"
                      autoComplete="off"
                      aria-label={`Position ${i + 1} entry`}
                      value={rows[i].entry}
                      onChange={(e) => setRow(i, 'entry', e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      className="field__input"
                      inputMode="decimal"
                      autoComplete="off"
                      aria-label={`Position ${i + 1} stop`}
                      value={rows[i].stop}
                      onChange={(e) => setRow(i, 'stop', e.target.value)}
                    />
                  </td>
                  <td className="num">
                    {r.valid
                      ? format(
                          openRisk([
                            { units: r.units, entry: r.entry as Minor, stop: r.stop as Minor },
                          ]),
                        )
                      : '—'}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="link"
                      disabled={rows.length === 1}
                      onClick={() => setRows((prev) => prev.filter((_, j) => j !== i))}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button
            type="button"
            className="link"
            onClick={() => setRows((prev) => [...prev, { units: '', entry: '', stop: '' }])}
          >
            Add position
          </button>
        </div>

        <fieldset className="calc__direction">
          <legend className="field__label">Two-asset volatility</legend>
          <div className="field">
            <label htmlFor="pf-wa" className="field__label">Weight A<span className="field__suffix"> %</span></label>
            <input id="pf-wa" className="field__input" inputMode="decimal" autoComplete="off"
              value={weightA} onChange={(e) => setWeightA(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="pf-sa" className="field__label">σ A<span className="field__suffix"> %</span></label>
            <input id="pf-sa" className="field__input" inputMode="decimal" autoComplete="off"
              value={sigmaA} onChange={(e) => setSigmaA(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="pf-wb" className="field__label">Weight B<span className="field__suffix"> %</span></label>
            <input id="pf-wb" className="field__input" inputMode="decimal" autoComplete="off"
              value={weightB} onChange={(e) => setWeightB(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="pf-sb" className="field__label">σ B<span className="field__suffix"> %</span></label>
            <input id="pf-sb" className="field__input" inputMode="decimal" autoComplete="off"
              value={sigmaB} onChange={(e) => setSigmaB(e.target.value)} />
          </div>
        </fieldset>
      </div>

      <aside className="calc__result">
        <div role="status" aria-live="polite" className="result">
          <p className="result__units">
            <span className="result__num">{pct.toFixed(2)}%</span> open risk
          </p>
          <dl className="result__grid">
            <dt>Total risk</dt>
            <dd>{format(risk)}</dd>
            <dt>Positions</dt>
            <dd>{parsedRows.filter((r) => r.valid).length}</dd>
            <dt>Guardrail</dt>
            <dd>{DEFAULT_OPEN_RISK_GUARDRAIL_PCT.toFixed(2)}%</dd>
          </dl>
        </div>

        <RiskMeter pct={pct} />

        <div>
          <p className="field__label">Correlation vs portfolio vol</p>
          <p className="field__desc">
            Correlation is not a loss limit — both legs gap together in a real crash.
          </p>
          <table className="table">
            <caption className="visually-hidden">Portfolio volatility by correlation</caption>
            <thead>
              <tr>
                <th scope="col">ρ</th>
                <th scope="col">Vol</th>
                <th scope="col">vs ρ=0</th>
              </tr>
            </thead>
            <tbody>
              {volRows.map((r) => (
                <tr key={r.rho}>
                  <td className="num">{r.rho.toFixed(2)}</td>
                  <td className="num">{r.volPct.toFixed(4)}%</td>
                  <td className="num">
                    {r.deltaVsZero >= 0 ? '+' : ''}
                    {r.deltaVsZero.toFixed(4)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </aside>
    </section>
  );
}
