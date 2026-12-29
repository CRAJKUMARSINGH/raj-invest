import { useEffect, useRef, useState } from 'react';
import type { Cell } from '@vitae/engine';

const SIZE = 5;

export function SweepGrid({ cells, status, noteId, onApply, onPreview }: {
  cells: Cell[]; status: string; noteId: string;
  onApply: (c: Cell) => void; onPreview: (c: Cell | null) => void;
}) {
  const [active, setActive] = useState(0);
  const gridRef = useRef<HTMLDivElement>(null);
  const pinned = useRef(false);

  useEffect(() => {
    if (status === 'ready') gridRef.current?.focus();
  }, [status]);

  function move(next: number) {
    const clamped = Math.max(0, Math.min(SIZE * SIZE - 1, next));
    setActive(clamped);
    pinned.current = false;
    onPreview(null);
  }

  function onKey(e: React.KeyboardEvent) {
    const row = Math.floor(active / SIZE);
    const col = active % SIZE;
    const k = e.key;

    if (k === 'ArrowRight') return e.preventDefault(), move(active + 1);
    if (k === 'ArrowLeft')  return e.preventDefault(), move(active - 1);
    if (k === 'ArrowDown')  return e.preventDefault(), move(active + SIZE);
    if (k === 'ArrowUp')    return e.preventDefault(), move(active - SIZE);
    if (k === 'Home')       return e.preventDefault(), move(row * SIZE);
    if (k === 'End')        return e.preventDefault(), move(row * SIZE + SIZE - 1);
    if (k === 'Home' && e.ctrlKey) return e.preventDefault(), move(0);
    if (k === 'End' && e.ctrlKey)  return e.preventDefault(), move(SIZE * SIZE - 1);
    if (k === 'Enter' && cells[active]) return e.preventDefault(), onApply(cells[active]);
    if (k === ' ') {
      e.preventDefault();
      pinned.current = !pinned.current;
      onPreview(pinned.current ? cells[active] ?? null : null);
    }
  }

  return (
    <div
      ref={gridRef}
      role="grid"
      tabIndex={-1}
      aria-rowcount={SIZE}
      aria-colcount={SIZE}
      aria-describedby={noteId}
      aria-activedescendant={cells[active] ? `sweep-r${active}` : undefined}
      onKeyDown={onKey}
      className="grid grid-cols-[64px_repeat(5,1fr)] gap-px p-3"
    >
      <div role="row" className="contents">
        <span role="columnheader" className="label p-1">stop \ target</span>
        {Array.from({ length: SIZE }, (_, i) => (
          <span key={i} role="columnheader" className="label p-1 text-right">
            {cells[i] ? fmt(cells[i].target) : '—'}
          </span>
        ))}
      </div>

      {Array.from({ length: SIZE }, (_, row) => (
        <div role="row" className="contents" key={row}>
          <span role="rowheader" className="font-num p-1 text-xs text-[--muted]">
            {cells[row * SIZE] ? fmt(cells[row * SIZE].stop) : '—'}
          </span>
          {Array.from({ length: SIZE }, (_, col) => {
            const i = row * SIZE + col;
            const c = cells[i];
            return (
              <div
                key={col}
                id={`sweep-r${i}`}
                role="gridcell"
                tabIndex={i === active ? 0 : -1}
                aria-selected={i === active}
                data-tone={c ? toneOf(c) : 'pending'}
                onClick={() => { setActive(i); onPreview(c ?? null); }}
                onDoubleClick={() => c && onApply(c)}
                className="cursor-default border-l-2 p-2 text-right font-num text-xs tabular-nums"
              >
                {c ? <><Glyph c={c} /> {c.ev.toFixed(2)}</> : '·'}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

const toneOf = (c: Cell) => c.belowBreakeven ? 'below' : c.marginal ? 'marginal' : 'clearing';
const Glyph = ({ c }: { c: Cell }) => (
  <span aria-hidden="true">{c.belowBreakeven ? '▼' : c.marginal ? '≈' : '▲'}</span>
);
const fmt = (n: number) => (n / 100).toFixed(2);
