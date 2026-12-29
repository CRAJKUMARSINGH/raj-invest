import { useId } from 'react';
import { useSizing, useStore } from '@vitae/store';
import { format } from '../format';
import { SKIP_COPY, WAITING, HONESTY } from '../copy/result';
import { SkipBanner } from '../primitives/SkipBanner';
import { ProvenanceLink } from '../primitives/ProvenanceLink';
import { RiskMeter } from '../primitives/RiskMeter';

export function ResultRegion() {
  const sizing = useSizing();
  const commitTrade = useStore((s) => s.commitTrade);
  const headingId = useId();

  const waiting = sizing === null;
  const skip = sizing?.skip ?? null;
  const copy = skip ? SKIP_COPY[skip] : null;

  const units = sizing ? formatUnits(sizing.units, sizing.unitsMicro) : '—';
  const summary = waiting
    ? WAITING
    : copy
      ? `${copy.headline} ${copy.remedy}`
      : `${units} units. Loss at stop ${format(sizing.lossAtStop)}.`;

  return (
    <div className="flex h-full flex-col gap-4 p-4" data-state={stateOf(waiting, skip)}>
      <h2 id={headingId} className="label">Result</h2>

      {/* The only live node: exactly one sentence, never the table. */}
      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {summary}
      </p>

      <div aria-hidden="true" className="flex items-baseline gap-2">
        <span className="font-num text-4xl tabular-nums">{units}</span>
        <span className="text-sm text-[--muted]">units</span>
      </div>

      {copy && <SkipBanner headline={copy.headline} remedy={copy.remedy}
                           tone={copy.tone} />}

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <Row label="Notional" value={sizing ? format(sizing.notional) : '—'}
             hint="§1" />
        <Row label="Loss at stop" value={sizing ? format(sizing.lossAtStop) : '—'}
             hint="§1" emphasis />
        <Row label="Reward / risk"
             value={sizing?.rewardRisk != null ? sizing.rewardRisk.toFixed(2) : '—'}
             hint="§1" />
        <Row label="Capital used"
             value={sizing ? `${sizing.capitalUsedPct.toFixed(1)}%` : '—'} hint="§5" />
      </dl>

      {/* Commit stays enabled through a skip: logging a skipped setup is a
          real decision worth grading later. Only "waiting" disables it. */}
      <button
        type="button"
        disabled={waiting}
        onClick={() => void commitTrade()}
        className="w-fit px-3 py-1 text-sm"
      >
        Log trade
      </button>

      <RiskMeter />

      <footer className="mt-auto space-y-1">
        <p className="text-xs text-[--muted]">{HONESTY}</p>
        <ProvenanceLink to="03-math-spec.md#1" label="Sizing provenance" />
      </footer>
    </div>
  );
}

function Row({ label, value, hint, emphasis }: {
  label: string; value: string; hint: string; emphasis?: boolean;
}) {
  return (
    <div>
      <dt className="label">
        {label} <ProvenanceLink to={`03-math-spec.md#${hint.replace('§', '')}`} label="" />
      </dt>
      <dd className={`font-num tabular-nums ${emphasis ? 'text-[--warn]' : ''}`}>
        {value}
      </dd>
    </div>
  );
}

function formatUnits(units: number, unitsMicro: number): string {
  return unitsMicro % 1 === 0 ? String(units) : units.toFixed(6).replace(/0+$/, '');
}

function stateOf(waiting: boolean, skip: string | null) {
  if (waiting) return 'waiting';
  if (skip) return 'skip';
  return 'sized';
}
