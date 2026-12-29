import { useMemo, useState } from 'react';
import { format, minor, parse } from '../../engine/money';
import { DEFAULT_GIVEBACK, failedRallyPaths, planA, planB } from '../../engine/exits';
import type { Batch, Direction, ExitPlan } from '../../engine/types';
import { NumberField } from '../primitives/NumberField';
import { ProvenanceLink } from '../primitives/ProvenanceLink';

interface BatchRow {
  price: string;
  units: string;
}

const DEFAULT_BATCHES: readonly BatchRow[] = [
  { price: '52.00', units: '40' },
  { price: '54.00', units: '40' },
  { price: '56.00', units: '20' },
];

export function Exits() {
  const [direction, setDirection] = useState<Direction>('long');
  const [entry, setEntry] = useState('50.00');
  const [stop, setStop] = useState('48.00');
  const [target, setTarget] = useState('56.00');
  const [units, setUnits] = useState('100');
  const [rows, setRows] = useState<BatchRow[]>([...DEFAULT_BATCHES]);
  const [giveback, setGiveback] = useState('0.40');

  const entryM = parse(entry);
  const stopM = parse(stop);
  const targetM = parse(target);
  const unitsN = Number(units);
  const giveM = parse(giveback);

  const batches = useMemo<readonly Batch[]>(
    () =>
      rows.map((r) => ({ price: parse(r.price) ?? minor(0), units: Number(r.units) || 0 })),
    [rows],
  );

  const ready =
    entryM !== null &&
    stopM !== null &&
    targetM !== null &&
    Number.isFinite(unitsN) &&
    unitsN > 0 &&
    entryM !== stopM;

  const { a, b, paths, error } = useMemo<{
    a: ExitPlan | null;
    b: ExitPlan | null;
    paths: readonly ExitPlan[];
    error: string | null;
  }>(() => {
    if (!ready) return { a: null, b: null, paths: [], error: null };
    try {
      const planAResult = planA(entryM, stopM, targetM, unitsN, direction);
      const planBResult = planB(entryM, stopM, unitsN, direction, batches);
      const pathResults =
        giveM === null
          ? []
          : failedRallyPaths(entryM, stopM, unitsN, direction, batches, giveM);
      return { a: planAResult, b: planBResult, paths: pathResults, error: null };
    } catch (e) {
      return {
        a: null,
        b: null,
        paths: [],
        error: e instanceof Error ? e.message : 'invalid plan',
      };
    }
  }, [ready, entryM, stopM, targetM, unitsN, direction, batches, giveM]);

  const setRow = (i: number, key: keyof BatchRow, value: string) =>
    setRows((prev) => prev.map((r, j) => (j === i ? { ...r, [key]: value } : r)));

  const r = (plan: ExitPlan | null) =>
    plan === null ? '—' : `${plan.r >= 0 ? '+' : ''}${plan.r.toFixed(2)}R`;

  return (
    <section className="exits" aria-labelledby="exit-h">
      <div className="calc__inputs">
        <h1 id="exit-h" className="calc__title">Staged exits</h1>
        <p className="field__desc">
          Plan A: all units at target, R = (target − entry)·sign / risk. Plan B: batches, remainder
          keeps the stop. <ProvenanceLink section="7-exits" />
        </p>

        <fieldset className="calc__direction">
          <legend className="field__label">Direction</legend>
          {(['long', 'short'] as const).map((d) => (
            <label key={d} className="chip">
              <input
                type="radio"
                name="exits-direction"
                value={d}
                checked={direction === d}
                onChange={() => setDirection(d)}
              />
              {d}
            </label>
          ))}
        </fieldset>

        <NumberField label="Entry" value={entry} onChange={setEntry} autoFocus />
        <NumberField label="Stop" value={stop} onChange={setStop} />
        <NumberField label="Target" value={target} onChange={setTarget} />

        <div className="field">
          <label htmlFor="exit-units" className="field__label">Units</label>
          <input
            id="exit-units"
            className="field__input"
            inputMode="numeric"
            autoComplete="off"
            value={units}
            onChange={(e) => setUnits(e.target.value)}
          />
          <p className="field__desc">Total position size. Batches must sum to this.</p>
        </div>

        <div className="field">
          <span className="field__label">Plan B batches</span>
          <table className="table">
            <caption className="visually-hidden">Plan B batch prices and sizes</caption>
            <thead>
              <tr>
                <th scope="col">Price</th>
                <th scope="col">Units</th>
                <th scope="col"><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>
                  <td>
                    <input
                      className="field__input"
                      inputMode="decimal"
                      autoComplete="off"
                      aria-label={`Batch ${i + 1} price`}
                      value={row.price}
                      onChange={(e) => setRow(i, 'price', e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      className="field__input"
                      inputMode="numeric"
                      autoComplete="off"
                      aria-label={`Batch ${i + 1} units`}
                      value={row.units}
                      onChange={(e) => setRow(i, 'units', e.target.value)}
                    />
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
            onClick={() => setRows((prev) => [...prev, { price: '', units: '' }])}
          >
            Add batch
          </button>
        </div>

        <NumberField
          label="Giveback"
          suffix="price units"
          value={giveback}
          onChange={setGiveback}
          hint={`Beyond the last fill. Default ${(DEFAULT_GIVEBACK / 100).toFixed(2)}.`}
        />
      </div>

      <aside className="calc__result">
        {error !== null ? (
          <p className="skip" role="alert">
            {error}
          </p>
        ) : null}

        <div role="status" aria-live="polite" className="result">
          {a === null || b === null ? (
            <p className="result__hint">Enter entry, stop, target and units.</p>
          ) : (
            <>
              <p className="result__units">
                <span className="result__num">{r(b)}</span> Plan B
              </p>
              <dl className="result__grid">
                <dt>Plan A</dt>
                <dd>{r(a)}</dd>
                <dt>Plan A P&amp;L</dt>
                <dd>{format(a.pnl)}</dd>
                <dt>Plan B P&amp;L</dt>
                <dd>{format(b.pnl)}</dd>
                <dt>Risk</dt>
                <dd>{format(a.risk)}</dd>
              </dl>
            </>
          )}
        </div>

        <div>
          <p className="field__label">If the rally dies after k batches</p>
          <table className="table">
            <caption className="visually-hidden">Failed-rally paths in R</caption>
            <thead>
              <tr>
                <th scope="col">Filled</th>
                <th scope="col">P&amp;L</th>
                <th scope="col">R</th>
              </tr>
            </thead>
            <tbody>
              {paths.length === 0 ? (
                <tr>
                  <td colSpan={3} className="muted">—</td>
                </tr>
              ) : (
                paths.map((p, k) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td className="num">{format(p.pnl)}</td>
                    <td className="num">{`${p.r >= 0 ? '+' : ''}${p.r.toFixed(2)}R`}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </aside>
    </section>
  );
}
