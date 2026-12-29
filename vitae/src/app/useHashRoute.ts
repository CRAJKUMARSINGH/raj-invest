import { useEffect, useState } from 'react';
import { minor } from '../engine/money';
import type { Minor } from '../engine/types';

type Route =
  | { name: 'calculator' }
  | { name: 'journal' }
  | { name: 'stops' }
  | { name: 'drawdown' }
  | { name: 'expectancy' }
  | { name: 'portfolio' }
  | { name: 'execution' }
  | { name: 'exits' }
  | { name: 'backtest' }
  | { name: 'formulas' }
  | { name: 'chart'; stop?: Minor; target?: Minor };

const parsePrice = (v: string | null): Minor | undefined => {
  if (v === null) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? minor(Math.round(n * 100)) : undefined;
};

function read(): Route {
  const raw = window.location.hash.replace(/^#/, '') || '/calculator';
  const [path, qs] = raw.split('?');
  const params = new URLSearchParams(qs);

  if (path === '/journal') return { name: 'journal' };
  if (path === '/stops') return { name: 'stops' };
  if (path === '/drawdown') return { name: 'drawdown' };
  if (path === '/expectancy') return { name: 'expectancy' };
  if (path === '/portfolio') return { name: 'portfolio' };
  if (path === '/execution') return { name: 'execution' };
  if (path === '/exits') return { name: 'exits' };
  if (path === '/backtest') return { name: 'backtest' };
  if (path === '/formulas') return { name: 'formulas' };
  if (path === '/chart') {
    return { name: 'chart', stop: parsePrice(params.get('stop')), target: parsePrice(params.get('target')) };
  }
  return { name: 'calculator' };
}

export function useHashRoute() {
  const [route, setRoute] = useState<Route>(read);

  useEffect(() => {
    const onHash = () => setRoute(read());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return {
    route,
    navigate: (path: string) => {
      window.location.hash = path;
    },
  };
}
