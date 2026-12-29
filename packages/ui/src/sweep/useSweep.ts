import { useCallback, useEffect, useRef, useState } from 'react';
import type { Cell, SweepErrorCode } from '@vitae/engine';
import { useStore } from '@vitae/store';
import { isOutbound, type Outbound } from './guards';

export const STALL_MS = 2_000;
export const HARD_MS = 9_000;

type Status = 'idle' | 'computing' | 'stalled' | 'ready' | 'error';

export function useSweep() {
  const [cells, setCells] = useState<Cell[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<SweepErrorCode | null>(null);
  const [incomplete, setIncomplete] = useState(false);

  const worker = useRef<Worker | null>(null);
  const busy = useRef(false);          // authoritative, survives re-render
  const spawning = useRef(false);      // same-tick double-start guard
  const job = useRef(0);
  const lastMessage = useRef(0);
  const watchdog = useRef<ReturnType<typeof setInterval> | null>(null);

  const axes = useStore((s) => s.sweepAxes);
  const winRate = useStore((s) => s.journalWinRate);

  const stopWatchdog = useCallback(() => {
    if (watchdog.current !== null) clearInterval(watchdog.current);
    watchdog.current = null;
  }, []);

  const startWatchdog = useCallback(() => {
    stopWatchdog();
    lastMessage.current = Date.now();
    watchdog.current = setInterval(() => {
      const idle = Date.now() - lastMessage.current;
      if (idle > HARD_MS) {
        worker.current?.terminate();
        worker.current = null;
        job.current += 1;
        stopWatchdog();
        setError('timeout');
        setIncomplete(true);
        setStatus('error');
      } else if (idle > STALL_MS) {
        setStatus((s) => (s === 'computing' ? 'stalled' : s));
      }
    }, 400);
  }, [stopWatchdog]);

  const settle = useCallback(() => {
    busy.current = false;
    stopWatchdog();
  }, [stopWatchdog]);

  const fail = useCallback((code: SweepErrorCode) => {
    setError(code);
    setIncomplete(true);
    setStatus('error');
    settle();
  }, [settle]);

  const handle = (msg: Outbound) => {
    switch (msg.type) {
      case 'sweep.cell':
        setStatus((s) => (s === 'stalled' ? 'computing' : s));
        setCells((prev) => [...prev, msg.cell]);
        break;
      case 'sweep.done':  settle(); setStatus('ready'); break;
      case 'sweep.cancelled': settle(); setStatus('idle'); break;
      case 'sweep.timeout': fail('timeout'); break;
      case 'sweep.error': fail(msg.code); break;
    }
  };

  const onMessage = useCallback((e: MessageEvent) => {
    const msg: unknown = e.data;
    if (!isOutbound(msg) || msg.jobId !== job.current) return; // stale job: ignore
    lastMessage.current = Date.now();
    handle(msg);
  }, []);

  const start = useCallback(() => {
    if (busy.current || spawning.current) return;
    spawning.current = true;

    worker.current?.terminate();
    const w = new Worker(new URL('@vitae/engine/worker', import.meta.url), { type: 'module' });
    worker.current = w;
    w.addEventListener('message', onMessage);

    job.current += 1;
    setCells([]);
    setError(null);
    setIncomplete(false);
    setStatus('computing');
    startWatchdog();

    // No axes yet: the worker is parked and the watchdog still runs, but
    // no job is in flight, so `busy` stays clear for a later retry.
    if (!axes) return;
    busy.current = true;

    const override = (window as { __sweepOverride?: Record<string, unknown> }).__sweepOverride;
    w.postMessage({
      type: 'sweep.start',
      jobId: job.current,
      request: {
        entry: axes.input.entry, unitScale: axes.input.unitScale,
        costBps: axes.input.costBps, direction: axes.input.direction,
        winRate, stops: axes.stops, targets: axes.targets, ...override,
      },
    });
  }, [axes, winRate, onMessage, startWatchdog]);

  const cancel = useCallback(() => {
    worker.current?.postMessage({ type: 'sweep.cancel', jobId: job.current });
    job.current += 1;
    settle();
    setStatus('idle');
  }, [settle]);

  // The hard limit must clear `busy` too, or retry is dead after a hang.
  useEffect(() => {
    start();
    return () => {
      busy.current = false;
      stopWatchdog();
      worker.current?.terminate();
      worker.current = null;
    };
  }, [start, stopWatchdog]);

  // `spawning` only has to outlive the synchronous tick that called start;
  // clearing it in an effect (after the start effect above) lets the next
  // act's retry through while same-tick doubles still dedupe.
  useEffect(() => {
    spawning.current = false;
  });

  return { cells, status, error, incomplete, progress: cells.length, cancel, retry: start };
}
