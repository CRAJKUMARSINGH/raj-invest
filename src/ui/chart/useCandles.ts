import { useEffect, useRef, useState } from 'react';
import { DataUnavailable, fetchCandles } from '../../data/candles';
import type { Bar } from '../../engine/types';

type State =
  | { status: 'loading' }
  | { status: 'ready'; candles: readonly Bar[]; stale: boolean }
  | { status: 'error'; message: string };

export function useCandles(symbol: string, from: number, to: number) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [nonce, setNonce] = useState(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    const controller = new AbortController();
    setState({ status: 'loading' });

    fetchCandles(symbol, from, to, '1d', controller.signal)
      .then((res) => {
        if (!mounted.current) return;
        setState({ status: 'ready', candles: res.candles, stale: res.stale });
      })
      .catch((err: unknown) => {
        if (!mounted.current || (err as Error).name === 'AbortError') return;
        setState({
          status: 'error',
          message: err instanceof DataUnavailable ? err.cause : 'unknown',
        });
      });

    return () => {
      mounted.current = false;
      controller.abort();
    };
  }, [symbol, from, to, nonce]);

  return { state, retry: () => setNonce((n) => n + 1) };
}
