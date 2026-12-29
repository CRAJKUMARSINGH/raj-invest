import { Candles } from './Candles';
import { useCandles } from './useCandles';
import type { Minor } from '../../engine/types';

interface Props {
  symbol: string;
  from: number;
  to: number;
  stop?: Minor;
  target?: Minor;
}

export function ChartPanel({ symbol, from, to, stop, target }: Props) {
  const { state, retry } = useCandles(symbol, from, to);

  if (state.status === 'loading') {
    return <p className="chart__placeholder">Loading candles…</p>;
  }

  if (state.status === 'error') {
    return (
      <div className="chart__unavailable" role="status">
        <p>
          <strong>Candles unavailable.</strong> Sizing still works.
        </p>
        <p className="muted">Reason: {state.message}</p>
        <button type="button" className="link" onClick={retry}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <>
      {state.stale ? (
        <p className="chart__stale" role="status">
          Showing cached candles.
        </p>
      ) : null}
      <Candles
        candles={state.candles}
        stop={stop}
        target={target}
        label={`${symbol} daily candles, ${state.candles.length} bars`}
      />
    </>
  );
}
