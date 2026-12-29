import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { describe, expect, it, beforeEach } from 'vitest';
import { LimitEditor } from './LimitEditor';
import { setTestState, readState } from '../../test/store';

beforeEach(() => setTestState({ settings: { limitPct: 2 } }));

describe('LimitEditor', () => {
  it('clamps typed values into range on blur', async () => {
    render(<LimitEditor />);
    const input = screen.getByRole('spinbutton');
    await userEvent.clear(input);
    await userEvent.type(input, '99');
    await userEvent.tab();
    expect(readState().settings.limitPct).toBe(10);
  });

  it('accepts a comma decimal separator', async () => {
    render(<LimitEditor />);
    const input = screen.getByRole('spinbutton');
    await userEvent.clear(input);
    await userEvent.type(input, '2,5{Enter}');
    expect(readState().settings.limitPct).toBe(2.5);
  });

  it('reverts to the stored value on Escape', async () => {
    render(<LimitEditor />);
    const input = screen.getByRole('spinbutton');
    await userEvent.clear(input);
    await userEvent.type(input, '7{Escape}');
    expect(input).toHaveValue('2.0');
    expect(readState().settings.limitPct).toBe(2);
  });

  it('steps with the arrow keys and stops at the bounds', async () => {
    setTestState({ settings: { limitPct: 9.9 } });
    render(<LimitEditor />);
    const input = screen.getByRole('spinbutton');
    await userEvent.type(input, '{ArrowUp}{ArrowUp}');
    expect(readState().settings.limitPct).toBe(10);
    await userEvent.type(input, '{ArrowDown}');
    expect(readState().settings.limitPct).toBe(9.9);
  });

  it('disables the steppers at the bounds', () => {
    setTestState({ settings: { limitPct: 10 } });
    render(<LimitEditor />);
    expect(screen.getByLabelText(/increase limit/i)).toBeDisabled();
    expect(screen.getByLabelText(/decrease limit/i)).toBeEnabled();
  });

  it('warns above the wide threshold', () => {
    setTestState({ settings: { limitPct: 6 } });
    render(<LimitEditor />);
    expect(screen.getByText(/is wide/i)).toBeInTheDocument();
  });

  it('reports an invalid draft through aria-invalid', async () => {
    render(<LimitEditor />);
    const input = screen.getByRole('spinbutton');
    await userEvent.clear(input);
    await userEvent.type(input, 'abc');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(/Enter a number between/)).toBeInTheDocument();
  });

  it('exposes spinbutton value semantics', () => {
    setTestState({ settings: { limitPct: 3.5 } });
    render(<LimitEditor />);
    const input = screen.getByRole('spinbutton');
    expect(input).toHaveAttribute('aria-valuenow', '3.5');
    expect(input).toHaveAttribute('aria-valuetext', '3.5 percent');
  });

  it('resets to the default and then disables reset', async () => {
    setTestState({ settings: { limitPct: 8 } });
    render(<LimitEditor />);
    await userEvent.click(screen.getByRole('button', { name: /reset to 2/i }));
    expect(readState().settings.limitPct).toBe(2);
    expect(screen.getByRole('button', { name: /reset to 2/i })).toBeDisabled();
  });

  it('is axe clean', async () => {
    const { container } = render(<LimitEditor />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
