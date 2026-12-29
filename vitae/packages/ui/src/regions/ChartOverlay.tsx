import { useEffect, useRef } from 'react';
import { useStore } from '@vitae/store';
import { LevelEcho } from '../chart/LevelEcho';
import { CandleChart } from '../chart/CandleChart';
import { TimeframeControl } from '../chart/TimeframeControl';
import { ErrorBoundary } from '../primitives/ErrorBoundary';

export function ChartOverlay({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const focusLevels = useStore((s) => s.focusLevels);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <section
      aria-label="Price chart"
      className="absolute inset-0 z-[--z-overlay] flex flex-col bg-[--surface]"
    >
      <header className="flex items-center gap-3 border-b border-[--line] px-3 py-2">
        <TimeframeControl />
        <LevelEcho onEdit={() => { onClose(); focusLevels(); }} />
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="ml-auto text-sm"
          aria-keyshortcuts="Escape"
        >
          Close chart
        </button>
      </header>

      <div className="min-h-0 flex-1">
        <ErrorBoundary region="B-chart" fallback={<p className="p-4 text-sm">
          Chart failed to render. Levels and sizing are unaffected.
        </p>}>
          <CandleChart />
        </ErrorBoundary>
      </div>

      <table className="sr-only" aria-label="Chart data">
        <caption>Last 30 closes for the selected instrument</caption>
        <tbody>{/* rows from the same series */}</tbody>
      </table>
    </section>
  );
}
