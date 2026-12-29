import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ResultRegion } from './ResultRegion';
import { setTestState } from '../../test/store';
import { SKIP_COPY, WAITING, HONESTY } from '../copy/result';

const sized = {
  riskBudget: 20000, priceRisk: 150, costPerUnit: 10, lossPerUnit: 160,
  unitsMicro: 125, units: 125, notional: 625000, capitalUsedPct: 25,
  rewardRisk: 2.75, lossAtStop: 20000, skip: null,
};

beforeEach(() => setTestState({ sizing: null }));

describe('ResultRegion', () => {
  it('waits with no sizing and shows no numbers', () => {
    render(<ResultRegion />);
    expect(screen.getByRole('status')).toHaveTextContent(WAITING);
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
  });

  it('announces one sentence, not the table', () => {
    setTestState({ sizing: sized });
    render(<ResultRegion />);
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('125 units');
    expect(status).toHaveTextContent('Loss at stop');
    expect(status.textContent).not.toMatch(/notional|capital/i);
  });

  it('renders every skip reason with its remedy', () => {
    for (const [reason, copy] of Object.entries(SKIP_COPY)) {
      setTestState({ sizing: { ...sized, unitsMicro: 0, units: 0, skip: reason } });
      const { unmount } = render(<ResultRegion />);
      expect(screen.getByText(copy.headline)).toBeInTheDocument();
      expect(screen.getByText(copy.remedy)).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent(copy.headline);
      unmount();
    }
  });

  it('keeps the numbers visible during a skip', () => {
    setTestState({ sizing: { ...sized, skip: 'rounds-to-zero', unitsMicro: 0, units: 0 } });
    render(<ResultRegion />);
    expect(screen.getByText('Notional')).toBeInTheDocument();
    expect(screen.getByText('Loss at stop')).toBeInTheDocument();
  });

  it('does not use a live region on the banner', () => {
    setTestState({ sizing: { ...sized, skip: 'stop-wrong-side' } });
    render(<ResultRegion />);
    expect(screen.getByRole('group')).not.toHaveAttribute('aria-live');
  });

  it('always states the honesty line', () => {
    render(<ResultRegion />);
    expect(screen.getByText(HONESTY)).toBeInTheDocument();
  });

  it('keeps commit enabled while skipped', async () => {
    const commit = vi.fn();
    setTestState({ sizing: { ...sized, skip: 'rounds-to-zero' }, commitTrade: commit });
    render(<ResultRegion />);
    await userEvent.click(screen.getByRole('button', { name: /log/i }));
    expect(commit).toHaveBeenCalledOnce();
  });

  it('is axe clean in every state', async () => {
    for (const state of [null, sized, { ...sized, skip: 'empty-budget' }]) {
      setTestState({ sizing: state });
      const { container, unmount } = render(<ResultRegion />);
      expect(await axe(container)).toHaveNoViolations();
      unmount();
    }
  });
});
