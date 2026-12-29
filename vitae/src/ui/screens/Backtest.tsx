import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BacktestConfig, BacktestResult } from '../../engine/backtest';
import { minor } from '../../engine/money';
import type { Bar } from '../../engine/types';
import type { WorkerRequest, WorkerResponse } from '../../engine/worker';
import { useCandles } from '../chart/useCandles';

export function Backtest({ candles, config }: { candles: readonly Bar[]; config: BacktestConfig }) {
  const worker = useRef<Worker | null>(null);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<BacktestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const w = new Worker(new URL('../../engine/worker.ts', import.meta.url), { type: 'module' });
    worker.current = w;

    w.onmessage = (e: MessageEvent<WorkerResponse>) => {
      const msg = e.data;
      if (msg.type === 'progress') setProgress(msg.total ? msg.done / msg.total : 0);
      else if (msg.type === 'done') setResult(msg.result);
      else setError(msg.message);
    };

    return () => w.terminate();
  }, []);

  const start = useCallback(() => {
    setResult(null);
    setError(null);
    setProgress(0);
    const msg: WorkerRequest = { type: 'run', id: crypto.randomUUID(), candles: [...candles], config };
    worker.current?.postMessage(msg);
  }, [candles, config]);

  const cancel = () => worker.current?.postMessage({ type: 'cancel', id: 'current' });

  return (
    <section className="backtest" aria-labelledby="bt-h">
      <h1 id="bt-h">Backtest</h1>

      <div className="bt__controls">
        <button type="button" className="primary" onClick={start}>
          Run
        </button>
        <button type="button" className="link" onClick={cancel}>
          Cancel
        </button>
        <progress value={progress} max={1} aria-label="Backtest progress" />
      </div>

      {error ? (
        <p className="skip" role="alert">
          {error}
        </p>
      ) : null}

      {result ? (
        <>
          <dl className="audit">
            <dt>Taken</dt>
            <dd>{result.stats.taken} / {result.stats.signals}</dd>
            <dt>Net</dt>
            <dd>{result.stats.netR.toFixed(2)}R</dd>
            <dt>Win rate</dt>
            <dd>{(result.stats.winRate * 100).toFixed(1)}%</dd>
            <dt>Profit factor</dt>
            <dd>{result.stats.profitFactor === null ? '—' : result.stats.profitFactor.toFixed(2)}</dd>
            <dt>Max drawdown</dt>
            <dd>{result.stats.maxDrawdownR.toFixed(2)}R</dd>
          </dl>

          {!result.stats.meetsTradeFloor ? (
            <p className="meter__breach" role="alert">
              Under the trade floor. Treat these numbers as provisional.
            </p>
          ) : null}

          <table className="table">
            <caption className="visually-hidden">Simulated trades</caption>
            <thead>
              <tr>
                <th scope="col">Dir</th>
                <th scope="col">Units</th>
                <th scope="col">R</th>
                <th scope="col">Skipped</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row, i) => (
                <tr key={`${row.signalIndex}-${i}`}>
                  <td>{row.direction === 'long' ? 'L' : 'S'}</td>
                  <td className="num">{row.units || '—'}</td>
                  <td className="num">{row.r === null ? '—' : `${row.r.toFixed(2)}R`}</td>
                  <td className="muted">{row.skippedReason ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : null}
    </section>
  );
}

const DAY_MS = 86_400_000;

function defaultConfig(over: Partial<BacktestConfig> = {}): BacktestConfig {
  return {
    buffer: 0.5,
    targetR: 2.75,
    atrN: 14,
    swingWindow: 20,
    slippageBps: 5,
    feeBps: 5,
    riskFraction: 0.008,
    equity: minor(25_000_00),
    unitScale: 1,
    minTrades: 10,
    plan: 'A',
    ...over,
  };
}

export function BacktestPage() {
  const to = useMemo(() => Date.now(), []);
  const from = to - 400 * DAY_MS;
  const { state, retry } = useCandles('INFY', from, to);
  const [buffer, setBuffer] = useState('0.5');
  const [targetR, setTargetR] = useState('2.75');

  if (state.status === 'loading') {
    return <p className="chart__placeholder">Loading candles…</p>;
  }

  if (state.status === 'error') {
    return (
      <div className="chart__unavailable" role="status">
        <p>
          <strong>Candles unavailable.</strong> A backtest needs a price series.
        </p>
        <p className="muted">Reason: {state.message}</p>
        <button type="button" className="link" onClick={retry}>
          Retry
        </button>
      </div>
    );
  }

  const config = defaultConfig({
    buffer: Number(buffer) || 0.5,
    targetR: Number(targetR) || 2.75,
  });

  return (
    <>
      <div className="bt__config">
        <div className="field">
          <label htmlFor="bt-buffer" className="field__label">
            Breakout buffer<span className="field__suffix"> × ATR</span>
          </label>
          <input
            id="bt-buffer"
            className="field__input"
            inputMode="decimal"
            autoComplete="off"
            value={buffer}
            onChange={(e) => setBuffer(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="bt-target" className="field__label">
            Target<span className="field__suffix"> R</span>
          </label>
          <input
            id="bt-target"
            className="field__input"
            inputMode="decimal"
            autoComplete="off"
            value={targetR}
            onChange={(e) => setTargetR(e.target.value)}
          />
        </div>
      </div>

      {state.stale ? (
        <p className="chart__stale" role="status">
          Showing cached candles.
        </p>
      ) : null}

      <Backtest candles={state.candles} config={config} />
    </>
  );
}
