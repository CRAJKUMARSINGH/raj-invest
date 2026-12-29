import { useState } from 'react';
import { breakEvenWinRate, expectancy } from '../../engine/expectancy';
import { ProvenanceLink } from '../primitives/ProvenanceLink';

export function Expectancy() {
  const [winRatePct, setWinRatePct] = useState('45');
  const [winR, setWinR] = useState('2.75');
  const [lossR, setLossR] = useState('1');

  const p = Number(winRatePct) / 100;
  const wr = Number(winR);
  const lr = Number(lossR);

  const valid =
    Number.isFinite(p) && Number.isFinite(wr) && Number.isFinite(lr) && wr + lr > 0;

  const ev = valid ? expectancy(p, wr, lr) : null;
  const be = valid ? breakEvenWinRate(lr, wr) : null;

  return (
    <section className="expectancy" aria-labelledby="ev-h">
      <div className="calc__inputs">
        <h1 id="ev-h" className="calc__title">
          Expectancy
        </h1>
        <p className="field__desc">
          EV = p·W − (1−p)·L, in R. Break-even win rate = L / (W + L).{' '}
          <ProvenanceLink section="4-expectancy" />
        </p>

        <div className="field">
          <label htmlFor="ev-p" className="field__label">
            Win rate<span className="field__suffix"> %</span>
          </label>
          <input
            id="ev-p"
            className="field__input"
            inputMode="decimal"
            autoComplete="off"
            value={winRatePct}
            onChange={(e) => setWinRatePct(e.target.value)}
            autoFocus
          />
          <p className="field__desc">Share of trades that reach the target.</p>
        </div>

        <div className="field">
          <label htmlFor="ev-w" className="field__label">
            Average win<span className="field__suffix"> R</span>
          </label>
          <input
            id="ev-w"
            className="field__input"
            inputMode="decimal"
            autoComplete="off"
            value={winR}
            onChange={(e) => setWinR(e.target.value)}
          />
          <p className="field__desc">Reward when the trade works.</p>
        </div>

        <div className="field">
          <label htmlFor="ev-l" className="field__label">
            Average loss<span className="field__suffix"> R</span>
          </label>
          <input
            id="ev-l"
            className="field__input"
            inputMode="decimal"
            autoComplete="off"
            value={lossR}
            onChange={(e) => setLossR(e.target.value)}
          />
          <p className="field__desc">Loss when the stop is hit.</p>
        </div>
      </div>

      <aside className="calc__result">
        <div role="status" aria-live="polite" className="result">
          {ev === null || be === null ? (
            <p className="result__hint">Enter a win rate and average win/loss, both above zero.</p>
          ) : (
            <>
              <p className="result__units">
                <span className="result__num">{ev.toFixed(2)}R</span> per trade
              </p>
              <dl className="result__grid">
                <dt>Break-even win rate</dt>
                <dd>{(be * 100).toFixed(1)}%</dd>
                <dt>Margin over break-even</dt>
                <dd>{((p - be) * 100).toFixed(1)} pts</dd>
              </dl>
            </>
          )}
        </div>

        {ev !== null ? (
          <p className={ev > 0 ? 'result__logged' : 'skip'} role="status">
            {ev > 0
              ? 'Positive expectancy at these assumptions.'
              : 'No edge: expectancy is zero or negative.'}
          </p>
        ) : null}
      </aside>
    </section>
  );
}
