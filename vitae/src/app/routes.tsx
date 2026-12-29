import { useCallback, useEffect } from 'react';
import { Calculator } from '../ui/screens/Calculator';
import { Journal } from '../ui/screens/Journal';
import { Stops } from '../ui/screens/Stops';
import { Drawdown } from '../ui/screens/Drawdown';
import { Expectancy } from '../ui/screens/Expectancy';
import { Portfolio } from '../ui/screens/Portfolio';
import { Execution } from '../ui/screens/Execution';
import { Exits } from '../ui/screens/Exits';
import { BacktestPage } from '../ui/screens/Backtest';
import { Formulas } from '../ui/screens/Formulas';
import { ChartPanel } from '../ui/chart/ChartPanel';
import { useLogTrade } from '../hooks/useLogTrade';
import { useJournal, selectOpenRisk } from '../store/journal';
import { useSizing } from '../store/sizing';
import { minor, parse } from '../engine/money';
import { useHashRoute } from './useHashRoute';

const DAY = 86_400_000;

const LINKS = [
  { path: '/calculator', label: 'Sizing' },
  { path: '/stops', label: 'Stops' },
  { path: '/drawdown', label: 'Drawdown' },
  { path: '/expectancy', label: 'Expectancy' },
  { path: '/portfolio', label: 'Portfolio' },
  { path: '/execution', label: 'Execution' },
  { path: '/exits', label: 'Exits' },
  { path: '/chart', label: 'Chart' },
  { path: '/backtest', label: 'Backtest' },
  { path: '/journal', label: 'Journal' },
  { path: '/formulas', label: 'Formulas' },
] as const;

export function Routes() {
  const { route, navigate } = useHashRoute();
  const hydrate = useJournal((s) => s.hydrate);
  const openRisk = useJournal(selectOpenRisk);
  const { form } = useSizing();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const onLog = useLogTrade(navigate, 'INFY');

  const log = useCallback(
    (result: Parameters<typeof onLog>[0]) =>
      onLog(result, form.entry, form.stop, form.target, form.costBps),
    [onLog, form],
  );

  const render = () => {
    if (route.name === 'journal') return <Journal />;
    if (route.name === 'stops') return <Stops />;
    if (route.name === 'drawdown') return <Drawdown />;
    if (route.name === 'expectancy') return <Expectancy />;
    if (route.name === 'portfolio') return <Portfolio />;
    if (route.name === 'execution') return <Execution />;
    if (route.name === 'exits') return <Exits />;
    if (route.name === 'backtest') return <BacktestPage />;
    if (route.name === 'formulas') return <Formulas />;

    if (route.name === 'chart') {
      const now = Date.now();
      return (
        <ChartPanel
          symbol="INFY"
          from={now - 400 * DAY}
          to={now}
          stop={route.stop}
          target={route.target}
        />
      );
    }

    return (
      <Calculator
        onLog={log}
        openRiskMinor={openRisk}
        equityMinor={parse(form.equity) ?? minor(0)}
      />
    );
  };

  return (
    <>
      <nav className="nav" aria-label="Modules">
        {LINKS.map((l) => (
          <a
            key={l.path}
            className="nav__link"
            href={`#${l.path}`}
            aria-current={route.name === l.path.slice(1) ? 'page' : undefined}
          >
            {l.label}
          </a>
        ))}
      </nav>
      {render()}
    </>
  );
}
