import { useEffect, useRef, useState } from 'react';
import { useStore } from '@vitae/store';
import type { Minor } from '@vitae/engine';
import { format } from '../format';

interface Bar {
  readonly t: number;
  readonly o: number;
  readonly h: number;
  readonly l: number;
  readonly c: number;
  readonly v: number;
}

export function CandleChart() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const levels = useStore((s) => s.levels);
  const [bars, setBars] = useState<readonly Bar[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    fetch('/api/candles?symbol=MANUAL&tf=1m')
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((d: { bars?: Bar[] }) => { if (live) setBars(d.bars ?? []); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !bars || bars.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    let hi = -Infinity;
    let lo = Infinity;
    for (const b of bars) { hi = Math.max(hi, b.h); lo = Math.min(lo, b.l); }
    for (const p of [levels.entry, levels.stop, levels.target]) {
      if (p !== null) { hi = Math.max(hi, p); lo = Math.min(lo, p); }
    }
    const pad = (hi - lo) * 0.08 || 1;
    hi += pad; lo -= pad;

    const slot = width / bars.length;
    const bodyW = Math.max(1, slot * 0.6);

    const y = (v: number) => height - ((v - lo) / (hi - lo)) * height;

    bars.forEach((b, i) => {
      const x = i * slot + slot / 2;
      const up = b.c >= b.o;
      ctx.strokeStyle = up ? '#3fb950' : '#f85149';
      ctx.fillStyle = up ? '#3fb950' : '#f85149';
      ctx.beginPath();
      ctx.moveTo(x, y(b.h));
      ctx.lineTo(x, y(b.l));
      ctx.stroke();
      const top = y(Math.max(b.o, b.c));
      const h = Math.max(1, Math.abs(y(b.o) - y(b.c)));
      ctx.fillRect(x - bodyW / 2, top, bodyW, h);
    });

    const line = (v: Minor | null, color: string, label: string) => {
      if (v === null) return;
      const yy = y(v);
      ctx.strokeStyle = color;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.lineTo(width, yy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = color;
      ctx.font = '11px system-ui';
      ctx.fillText(`${label} ${format(v)}`, 6, yy - 3);
    };
    line(levels.entry, '#58a6ff', 'entry');
    line(levels.stop, '#f85149', 'stop');
    line(levels.target, '#3fb950', 'target');
  }, [bars, levels]);

  if (failed) {
    return (
      <div className="flex h-full items-center justify-center p-4 text-sm text-[--muted]">
        Chart data unavailable. Levels and sizing are unaffected.
      </div>
    );
  }
  if (!bars) {
    return <div className="flex h-full items-center justify-center p-4 text-sm text-[--muted]">Loading candles…</div>;
  }

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full"
      role="img"
      aria-label={`Candlestick chart, ${bars.length} bars`}
    />
  );
}
