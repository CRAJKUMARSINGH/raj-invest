import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, beforeEach } from 'vitest';
import { AccountRegion } from '../src/regions/AccountRegion';
import { RiskMeter } from '../src/primitives/RiskMeter';
import { setTestState } from './store';

beforeEach(() => setTestState({
  settings: { limitPct: 2, equity: 2_500_000 },
  guardrail: { openRisk: 45_000, limit: 50_000, pct: 1.8, limitPct: 2,
               headroom: 5_000, breach: false },
}));

it('lowering the limit below open risk breaches the meter immediately', async () => {
  render(<><AccountRegion /><RiskMeter /></>);
  const input = screen.getByRole('spinbutton');
  await userEvent.clear(input);
  await userEvent.type(input, '1{Enter}');
  expect(await screen.findByRole('alert')).toHaveTextContent(/over the 1% limit/);
});

it('raising the limit clears an existing breach', async () => {
  setTestState({ guardrail: { openRisk: 60_000, limit: 50_000, pct: 2.4,
                              limitPct: 2, headroom: -10_000, breach: true } });
  render(<><AccountRegion /><RiskMeter /></>);
  const input = screen.getByRole('spinbutton');
  await userEvent.clear(input);
  await userEvent.type(input, '3{Enter}');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
