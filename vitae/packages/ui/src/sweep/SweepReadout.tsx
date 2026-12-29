import type { Cell } from '@vitae/engine';

export function SweepReadout({ cell }: { cell: Cell | null }) {
  return (
    <p role="status" aria-live="polite" aria-atomic="true"
       className="border-t border-[--line] px-3 py-2 text-xs text-[--muted]">
      {cell
        ? `stop ${(cell.stop / 100).toFixed(2)}, target ${(cell.target / 100).toFixed(2)}, ` +
          `expectancy ${cell.ev < 0 ? 'minus ' : ''}${Math.abs(cell.ev).toFixed(2)} R, ` +
          `${cell.belowBreakeven ? 'below' : cell.marginal ? 'at' : 'clearing'} break-even`
        : 'No cell previewed. Space pins one.'}
    </p>
  );
}
