import { useState } from 'react';
import { format, minor, parse } from '../../engine/money';
import { atrStop, ATR_BUFFERS } from '../../engine/atr';
import type { Direction } from '../../engine/types';
import { NumberField } from '../primitives/NumberField';
import { ProvenanceLink } from '../primitives/ProvenanceLink';

export function Stops() {
  const [direction, setDirection] = useState<Direction>('long');
  const [swing, setSwing] = useState('101');
  const [atr, setAtr] = useState('3.40');
  const [buffer, setBuffer] = useState<number>(ATR_BUFFERS[0]);

  const swingM = parse(swing);
  const atrM = parse(atr);

  const rows =
    swingM !== null && atrM !== null
      ? ATR_BUFFERS.map((b) => ({
          buffer: b,
          stop: atrStop(swingM, atrM, b, direction),
          distance: minor(Math.round(atrM * b)),
        }))
      : null;

  const chosen = rows?.find((r) => r.buffer === buffer) ?? null;

  return (
    <section className="stops" aria-labelledby="stops-h">
      <div className="calc__inputs">
        <h1 id="stops-h" className="calc__title">
          Place a stop
        </h1>
        <p className="field__desc">
          Stop = swing {direction === 'long' ? 'low −' : 'high +'} buffer × ATR.{' '}
          <ProvenanceLink section="2-true-range-and-atr" />
        </p>

        <fieldset className="calc__direction">
          <legend className="field__label">Direction</legend>
          {(['long', 'short'] as const).map((d) => (
            <label key={d} className="chip">
              <input
                type="radio"
                name="stops-direction"
                value={d}
                checked={direction === d}
                onChange={() => setDirection(d)}
              />
              {d}
            </label>
          ))}
        </fieldset>

        <NumberField
          label={direction === 'long' ? 'Swing low' : 'Swing high'}
          value={swing}
          onChange={setSwing}
          autoFocus
          hint="Most recent pivot in the trade's direction."
        />
        <NumberField
          label="ATR"
          suffix="Wilder, 14"
          value={atr}
          onChange={setAtr}
          provenance={{ href: '/docs/02-math-spec.md#2-true-range-and-atr', text: '§2 ATR' }}
          hint="Average true range in price units."
        />

        <div className="field">
          <label htmlFor="stops-buffer" className="field__label">
            Buffer
          </label>
          <select
            id="stops-buffer"
            className="field__input"
            value={buffer}
            onChange={(e) => setBuffer(Number(e.target.value))}
          >
            {ATR_BUFFERS.map((b) => (
              <option key={b} value={b}>
                {b} × ATR
              </option>
            ))}
          </select>
          <p className="field__desc">Wider buffer = fewer stop-outs, smaller size.</p>
        </div>
      </div>

      <aside className="calc__result">
        <div role="status" aria-live="polite" className="result">
          {chosen === null ? (
            <p className="result__hint">Enter a swing price and an ATR.</p>
          ) : (
            <>
              <p className="result__units">
                <span className="result__num">{format(chosen.stop)}</span> stop
              </p>
              <dl className="result__grid">
                <dt>{direction === 'long' ? 'Below swing low' : 'Above swing high'}</dt>
                <dd>{format(chosen.distance)}</dd>
                <dt>Buffer</dt>
                <dd>{chosen.buffer} × ATR</dd>
                <dt>Risk per unit</dt>
                <dd>{format(minor(Math.abs((swingM ?? 0) - chosen.stop)))}</dd>
              </dl>
            </>
          )}
        </div>

        <table className="table">
          <caption className="visually-hidden">Stop by buffer multiple</caption>
          <thead>
            <tr>
              <th scope="col">Buffer</th>
              <th scope="col">Distance</th>
              <th scope="col">Stop</th>
            </tr>
          </thead>
          <tbody>
            {rows?.map((r) => (
              <tr key={r.buffer} data-active={r.buffer === buffer || undefined}>
                <td>{r.buffer} × ATR</td>
                <td className="num">{format(r.distance)}</td>
                <td className="num">{format(r.stop)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </aside>
    </section>
  );
}
