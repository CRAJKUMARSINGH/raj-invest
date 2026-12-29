import { useMemo, useState } from 'react';
import { format, minor, parse } from '../../engine/money';
import { costVsMid, spreadBps, walkBook } from '../../engine/execution';
import { InsufficientLiquidity } from '../../engine/types';
import type { BookLevel, Fill } from '../../engine/types';
import { NumberField } from '../primitives/NumberField';
import { ProvenanceLink } from '../primitives/ProvenanceLink';

interface LevelRow {
  price: string;
  size: string;
}

const DEFAULT_BOOK: readonly LevelRow[] = [
  { price: '100.10', size: '40' },
  { price: '100.20', size: '60' },
  { price: '100.30', size: '100' },
];

export function Execution() {
  const [qty, setQty] = useState('150');
  const [feeBps, setFeeBps] = useState('5');
  const [rows, setRows] = useState<LevelRow[]>([...DEFAULT_BOOK]);
  const [bid, setBid] = useState('99.90');
  const [ask, setAsk] = useState('100.10');

  const levels = useMemo<readonly BookLevel[]>(
    () =>
      rows.map((r) => ({ price: parse(r.price) ?? minor(0), size: Number(r.size) })),
    [rows],
  );

  const qtyN = Number(qty);
  const feeN = Number(feeBps);
  const bookValid =
    Number.isFinite(qtyN) &&
    qtyN > 0 &&
    Number.isFinite(feeN) &&
    feeN >= 0 &&
    rows.every((r) => parse(r.price) !== null && Number(r.size) > 0);

  const { fill, error } = useMemo<{ fill: Fill | null; error: string | null }>(() => {
    if (!bookValid) return { fill: null, error: null };
    try {
      return { fill: walkBook(qtyN, levels, feeN), error: null };
    } catch (e) {
      if (e instanceof InsufficientLiquidity) return { fill: null, error: e.message };
      throw e;
    }
  }, [bookValid, qtyN, levels, feeN]);

  const bidM = parse(bid);
  const askM = parse(ask);
  const mid = bidM !== null && askM !== null ? minor(Math.round((bidM + askM) / 2)) : null;

  const spread = bidM !== null && askM !== null ? spreadBps(bidM, askM) : null;
  const cvm = fill !== null && mid !== null ? costVsMid(fill.notional, qtyN, mid) : null;

  const setRow = (i: number, key: keyof LevelRow, value: string) =>
    setRows((prev) => prev.map((r, j) => (j === i ? { ...r, [key]: value } : r)));

  return (
    <section className="execution" aria-labelledby="ex-h">
      <div className="calc__inputs">
        <h1 id="ex-h" className="calc__title">Execution</h1>
        <p className="field__desc">
          Walk the book best first, min(remaining, size); throw on a short book. Spread = (ask −
          bid) / mid · 10 000.{' '}
          <ProvenanceLink section="6-execution" />
        </p>

        <div className="field">
          <label htmlFor="ex-qty" className="field__label">Order size</label>
          <input
            id="ex-qty"
            className="field__input"
            inputMode="numeric"
            autoComplete="off"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            autoFocus
          />
          <p className="field__desc">Units to buy against the book.</p>
        </div>

        <div className="field">
          <span className="field__label">Order book</span>
          <table className="table">
            <caption className="visually-hidden">Order book levels, best first</caption>
            <thead>
              <tr>
                <th scope="col">Price</th>
                <th scope="col">Size</th>
                <th scope="col"><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>
                    <input
                      className="field__input"
                      inputMode="decimal"
                      autoComplete="off"
                      aria-label={`Level ${i + 1} price`}
                      value={r.price}
                      onChange={(e) => setRow(i, 'price', e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      className="field__input"
                      inputMode="numeric"
                      autoComplete="off"
                      aria-label={`Level ${i + 1} size`}
                      value={r.size}
                      onChange={(e) => setRow(i, 'size', e.target.value)}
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
            onClick={() => setRows((prev) => [...prev, { price: '', size: '' }])}
          >
            Add level
          </button>
        </div>

        <div className="field">
          <label htmlFor="ex-fee" className="field__label">
            Fee<span className="field__suffix"> bps</span>
          </label>
          <input
            id="ex-fee"
            className="field__input"
            inputMode="decimal"
            autoComplete="off"
            value={feeBps}
            onChange={(e) => setFeeBps(e.target.value)}
          />
          <p className="field__desc">Assumption. Charged on notional.</p>
        </div>

        <NumberField label="Best bid" value={bid} onChange={setBid} hint="Top of book, buy side." />
        <NumberField label="Best ask" value={ask} onChange={setAsk} hint="Top of book, sell side." />
      </div>

      <aside className="calc__result">
        <div role="status" aria-live="polite" className="result">
          {error !== null ? (
            <p className="skip" role="alert">
              {error}
            </p>
          ) : fill === null ? (
            <p className="result__hint">Enter an order size and a book that can fill it.</p>
          ) : (
            <>
              <p className="result__units">
                <span className="result__num">{(fill.avgFill / 100).toFixed(6)}</span> avg fill
              </p>
              <dl className="result__grid">
                <dt>Filled</dt>
                <dd>{fill.filled} units</dd>
                <dt>Notional</dt>
                <dd>{format(fill.notional)}</dd>
                <dt>Fee</dt>
                <dd>{format(fill.fee)}</dd>
                <dt>Cost vs mid</dt>
                <dd>{cvm === null ? '—' : format(cvm)}</dd>
                <dt>Spread</dt>
                <dd>{spread === null ? '—' : `${spread.toFixed(1)} bp`}</dd>
              </dl>
            </>
          )}
        </div>

        <table className="table">
          <caption className="visually-hidden">Book levels walked</caption>
          <thead>
            <tr>
              <th scope="col">Level</th>
              <th scope="col">Price</th>
              <th scope="col">Size</th>
              <th scope="col">Taken</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const p = parse(r.price);
              const size = Number(r.size);
              const before = rows
                .slice(0, i)
                .reduce((s, x) => s + (Number(x.size) || 0), 0);
              const taken = bookValid ? Math.max(0, Math.min(qtyN - before, size)) : 0;
              return (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td className="num">{p === null ? '—' : format(p)}</td>
                  <td className="num">{Number.isFinite(size) ? size : '—'}</td>
                  <td className="num">{taken}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </aside>
    </section>
  );
}
