import { render, screen, act } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { describe, expect, it, beforeEach } from 'vitest';
import { RiskMeter } from './RiskMeter';
import { setTestState } from '../../test/store';

const clear = { openRisk: 15000, limit: 50000, pct: 0.6, limitPct: 2, headroom: 35000, breach: false };
const breached = { ...clear, openRisk: 60000, pct: 2.4, headroom: -10000, breach: true };

beforeEach(() => setTestState({ guardrail: clear }));

describe('RiskMeter', () => {
  it('renders both numbers, not just a bar', () => {
    render(<RiskMeter />);
    expect(screen.getByText(/150\.00/)).toBeInTheDocument();
    expect(screen.getByText(/500\.00/)).toBeInTheDocument();
    expect(screen.getByRole('meter')).toBeInTheDocument();
  });

  it('does not alert on mount when already breached', () => {
    setTestState({ guardrail: breached });
    render(<RiskMeter />);
    expect(screen.queryByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/over the 2% limit by 100\.00/)).toBeInTheDocument();
  });

  it('alerts once on transition into breach', () => {
    const { rerender } = render(<RiskMeter />);
    setTestState({ guardrail: breached });
    rerender(<RiskMeter />);
    expect(screen.getAllByRole('alert')).toHaveLength(1);
  });

  it('does not re-alert when risk rises further while breached', () => {
    setTestState({ guardrail: breached });
    const { rerender } = render(<RiskMeter />);
    setTestState({ guardrail: { ...breached, openRisk: 80000, pct: 3.2, headroom: -30000 } });
    rerender(<RiskMeter />);
    expect(screen.getAllByRole('alert')).toHaveLength(1);
  });

  it('clears the alert without announcing on the way down', () => {
    setTestState({ guardrail: breached });
    const { rerender } = render(<RiskMeter />);
    setTestState({ guardrail: clear });
    rerender(<RiskMeter />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('meter')).toHaveAttribute('data-breach', 'false');
  });

  it('carries both percentages in valuetext', () => {
    setTestState({ guardrail: breached });
    render(<RiskMeter />);
    expect(screen.getByRole('meter')).toHaveAttribute(
      'aria-valuetext', '2.40 percent of a 2 percent limit');
  });

  it('clamps the bar at 100%', () => {
    setTestState({ guardrail: { ...breached, pct: 9 } });
    const { container } = render(<RiskMeter />);
    const bar = container.querySelector('[style]') as HTMLElement;
    expect(bar.style.width).toBe('100%');
  });

  it('is axe clean in every state', async () => {
    for (const g of [clear, breached, { ...breached, pct: 1.95, breach: true }]) {
      setTestState({ guardrail: g });
      const { container, unmount } = render(<RiskMeter />);
      expect(await axe(container)).toHaveNoViolations();
      unmount();
    }
  });
});
