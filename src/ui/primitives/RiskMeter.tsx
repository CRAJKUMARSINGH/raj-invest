import { breachesGuardrail } from '../../engine/portfolio';

interface Props {
  pct: number;
  guardrail?: number;
}

export function RiskMeter({ pct, guardrail = 2 }: Props) {
  const breach = breachesGuardrail(pct, guardrail);
  const width = Math.min(100, (pct / guardrail) * 100);

  return (
    <div className="meter" data-breach={breach || undefined}>
      <div className="meter__head">
        <span className="meter__label">Open risk</span>
        <span className="meter__value">
          {pct.toFixed(2)}% / {guardrail.toFixed(2)}%
        </span>
      </div>
      <div className="meter__track">
        <div className="meter__fill" style={{ width: `${width}%` }} />
      </div>
      {breach ? (
        <p className="meter__breach" role="alert">
          Guardrail breached at {pct.toFixed(2)}%.
        </p>
      ) : null}
    </div>
  );
}
