import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { swingHighs, swingLows } from '../../engine/levels';
import { format } from '../../engine/money';
import type { Bar, Minor } from '../../engine/types';

interface Props {
  candles: readonly Bar[];
  stop?: Minor;
  target?: Minor;
  label: string;
}

const PAD = 8;

export function Candles({ candles, stop, target, label }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [offset, setOffset] = useState(0);
  const [count, setCount] = useState(Math.min(candles.length, 160));
  const [crosshair, setCrosshair] = useState<{ x: number; y: number } | null>(null);

  const view = useMemo(() => {
    const start = Math.max(0, candles.length - count - offset);
    return candles.slice(start, start + count);
  }, [candles, count, offset]);

  const highs = useMemo(() => swingHighs(candles, 3), [candles]);
  const lows = useMemo(() => swingLows(candles, 3), [candles]);

  const bounds = useMemo(() => {
    let hi = -Infinity;
    let lo = Infinity;
    for (const b of view) {
      hi = Math.max(hi, b.h);
      lo = Math.min(lo, b.l);
    }
    for (const p of [stop, target]) if (p !== undefined) {
      hi = Math.max(hi, p);
      lo = Math.min(lo, p);
    }
    if (!Number.isFinite(hi) || !Number.isFinite(lo)) return { hi: 1, lo: 0 };
    const pad = (hi - lo) * 0.06 || 1;
    return { hi: hi + pad, lo: lo - pad };
  }, [view, stop, target]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const css = getComputedStyle(canvas);
    const up = css.getPropertyValue('--long').trim() || '#3fbf7f';
    const down = css.getPropertyValue('--short').trim() || '#e2564a';
    const muted = css.getPropertyValue('--muted').trim() || '#888';
    const line = css.getPropertyValue('--line').trim() || '#333';

    const yOf = (p: number) =>
      h - PAD - ((p - bounds.lo) / (bounds.hi - bounds.lo)) * (h - PAD * 2);
    const slot = (w - PAD * 2) / Math.max(1, view.length);
    const xOf = (i: number) => PAD + slot * (i + 0.5);

    // levels
    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    for (const i of highs) {
      const local = view.findIndex((b) => b.t === candles[i]!.t);
      if (local < 0) continue;
      ctx.beginPath();
      ctx.moveTo(xOf(local) - slot * 3, yOf(candles[i]!.h));
      ctx.lineTo(xOf(local) + slot * 3, yOf(candles[i]!.h));
      ctx.stroke();
    }
    for (const i of lows) {
      const local = view.findIndex((b) => b.t === candles[i]!.t);
      if (local < 0) continue;
      ctx.beginPath();
      ctx.moveTo(xOf(local) - slot * 3, yOf(candles[i]!.l));
      ctx.lineTo(xOf(local) + slot * 3, yOf(candles[i]!.l));
      ctx.stroke();
    }

    // candles
    for (let i = 0; i < view.length; i++) {
      const b = view[i]!;
      const rising = b.c >= b.o;
      ctx.strokeStyle = rising ? up : down;
      ctx.fillStyle = rising ? up : down;
      const x = xOf(i);
      ctx.beginPath();
      ctx.moveTo(x, yOf(b.h));
      ctx.lineTo(x, yOf(b.l));
      ctx.stroke();
      const bodyW = Math.max(1, slot * 0.62);
      const top = yOf(Math.max(b.o, b.c));
      const bot = yOf(Math.min(b.o, b.c));
      ctx.fillRect(x - bodyW / 2, top, bodyW, Math.max(1, bot - top));
    }

    // stop / target
    for (const [price, colour, dash] of [
      [stop, down, [5, 4]],
      [target, up, [5, 4]],
    ] as const) {
      if (price === undefined) continue;
      ctx.strokeStyle = colour;
      ctx.setLineDash([...dash]);
      ctx.beginPath();
      ctx.moveTo(PAD, yOf(price));
      ctx.lineTo(w - PAD, yOf(price));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = colour;
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(format(price), PAD + 4, yOf(price) - 4);
    }

    // crosshair
    if (crosshair) {
      ctx.strokeStyle = muted;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(crosshair.x, 0);
      ctx.lineTo(crosshair.x, h);
      ctx.moveTo(0, crosshair.y);
      ctx.lineTo(w, crosshair.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }, [view, bounds, highs, lows, stop, target, crosshair, candles]);

  useEffect(() => {
    draw();
    const onResize = () => draw();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [draw]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 20 : 5;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setOffset((o) => Math.min(candles.length - count, o + step));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setOffset((o) => Math.max(0, o - step));
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      setCount((c) => Math.max(20, c - step));
    } else if (e.key === '-') {
      e.preventDefault();
      setCount((c) => Math.min(candles.length, c + step));
    }
  };

  const first = view[0];
  const last = view[view.length - 1];

  return (
    <figure className="chart">
      <canvas
        ref={canvasRef}
        className="chart__canvas"
        role="img"
        tabIndex={0}
        aria-label={label}
        aria-describedby="chart-summary"
        onKeyDown={onKeyDown}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setCrosshair({ x: e.clientX - r.left, y: e.clientY - r.top });
        }}
        onMouseLeave={() => setCrosshair(null)}
      />
      <figcaption id="chart-summary" className="chart__summary">
        {view.length} bars{first && last ? `, ${format(first.l)} to ${format(last.h)}` : ''}
        {stop !== undefined ? `, stop ${format(stop)}` : ''}
        {target !== undefined ? `, target ${format(target)}` : ''}
      </figcaption>
      <details className="chart__table">
        <summary>Data table</summary>
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Open</th>
              <th scope="col">High</th>
              <th scope="col">Low</th>
              <th scope="col">Close</th>
            </tr>
          </thead>
          <tbody>
            {view.map((b) => (
              <tr key={b.t}>
                <td className="num">{format(b.o)}</td>
                <td className="num">{format(b.h)}</td>
                <td className="num">{format(b.l)}</td>
                <td className="num">{format(b.c)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
