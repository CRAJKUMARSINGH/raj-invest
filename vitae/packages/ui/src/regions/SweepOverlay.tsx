import { useEffect, useId, useRef, useState } from 'react';
import type { Cell } from '@vitae/engine';
import { useStore } from '@vitae/store';
import { useSweep } from '../sweep/useSweep';
import { SweepGrid } from '../sweep/SweepGrid';
import { SweepReadout } from '../sweep/SweepReadout';
import { SWEEP_ERROR, STALLED } from '../copy/sweep';

export function SweepOverlay({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const noteId = useId();
  const [preview, setPreview] = useState<Cell | null>(null);
  const { cells, status, error, cancel, retry } = useSweep();
  const apply = useStore((s) => s.applyLevels);
  const focusEntry = useStore((s) => s.focusEntry);

  useEffect(() => { closeRef.current?.focus(); }, []);
  useEffect(() => () => cancel(), [cancel]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  function onApply(cell: Cell) {
    apply({ stop: cell.stop, target: cell.target });
    onClose();
    focusEntry();
  }

  const clearing = cells.filter((c) => !c.belowBreakeven && !c.marginal).length;

  return (
    <section aria-label="Stop and target sweep"
             className="absolute inset-0 z-[--z-overlay] flex flex-col bg-[--surface]">
      <header className="flex items-center gap-3 border-b border-[--line] px-3 py-2">
        <h2 className="text-sm">Sweep</h2>
        <Summary status={status} clearing={clearing} total={cells.length} />
        <button ref={closeRef} type="button" onClick={onClose}
                className="ml-auto text-sm" aria-keyshortcuts="Escape">
          Close sweep
        </button>
      </header>

      <p id={noteId} className="px-3 py-2 text-xs text-[--muted]">
        Expectancy uses the current journal win rate. Cells below break-even
        are marked; arrows move, Enter applies, Space previews.
      </p>

      <div className="min-h-0 flex-1 overflow-auto">
        {status === 'error' ? (
          <div role="alert" className="p-4 text-sm">
            <p>{error ? SWEEP_ERROR[error] : 'Sweep failed.'}</p>
            <p className="mt-1 text-xs text-[--muted]">Your levels are untouched.</p>
            <button type="button" onClick={retry} className="mt-2 underline">Retry</button>
          </div>
        ) : (
          <>
            {status === 'stalled' && (
              <p role="status" className="px-3 py-1 text-xs text-[--warn]">{STALLED}</p>
            )}
            <SweepGrid cells={cells} status={status} noteId={noteId}
                       onApply={onApply} onPreview={setPreview} />
          </>
        )}
      </div>

      <SweepReadout cell={preview} />
    </section>
  );
}

function Summary({ status, clearing, total }: {
  status: string; clearing: number; total: number;
}) {
  if (status === 'computing') return <span className="text-xs text-[--muted]">
    {Math.round((total / 25) * 100)}%
  </span>;
  if (clearing === 0 && total === 25) return <span className="text-xs text-[--muted]">
    No cell clears break-even. The pair is not the problem.
  </span>;
  return <span className="text-xs text-[--muted]">
    {clearing} of {total} cells clear break-even
  </span>;
}
