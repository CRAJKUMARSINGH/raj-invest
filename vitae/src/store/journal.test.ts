import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { useJournal, selectAudit, selectOpenRisk } from './journal';
import { minor } from '../engine/money';
import type { Sizing } from '../engine/types';

const sizing = (): Sizing => ({
  riskBudget: minor(200_00),
  priceRisk: minor(1_50),
  costPerUnit: minor(0_10),
  lossPerUnit: minor(1_60),
  units: 125,
  notional: minor(6_250_00),
  capitalUsedPct: 25,
  rewardRisk: 2.75,
  lossAtStop: minor(200_00),
  skip: null,
});

const meta = {
  symbol: 'INFY',
  direction: 'long' as const,
  entry: minor(50_00),
  stop: minor(48_50),
  costBps: 20,
};

describe('journal store', () => {
  beforeEach(() => {
    useJournal.setState({ trades: [], draft: null, error: null });
  });

  it('rejects a draft commit with an empty invalidation', async () => {
    useJournal.getState().beginDraft(sizing(), meta);
    await expect(useJournal.getState().commitDraft('', 'breakout')).rejects.toThrow();
    expect(useJournal.getState().error).toMatch(/at least 8 characters/);
    expect(useJournal.getState().trades).toHaveLength(0);
  });

  it('rejects an invalidation that is too short', async () => {
    useJournal.getState().beginDraft(sizing(), meta);
    await expect(useJournal.getState().commitDraft('closes', 'breakout')).rejects.toThrow();
  });

  it('commits with a real invalidation and freezes dollarRisk', async () => {
    useJournal.getState().beginDraft(sizing(), meta);
    const id = await useJournal.getState().commitDraft('closes under the prior low', 'breakout');

    const t = useJournal.getState().trades.find((x) => x.id === id)!;
    expect(t.dollarRisk).toBe(200_00);
    expect(t.invalidation).toBe('closes under the prior low');
    expect(t.closedAt).toBeNull();
  });

  it('refuses to begin a draft on a skipped sizing', () => {
    useJournal.getState().beginDraft({ ...sizing(), units: 0, skip: 'rounds-to-zero' }, meta);
    expect(useJournal.getState().draft).toBeNull();
    expect(useJournal.getState().error).toMatch(/rounds-to-zero/);
  });

  it('does not move realizedR when the entry is edited after close', async () => {
    useJournal.getState().beginDraft(sizing(), meta);
    const id = await useJournal.getState().commitDraft('closes under the prior low', 'breakout');
    await useJournal.getState().closeTrade(id, minor(400_00), 'target');

    const before = selectAudit(useJournal.getState()).netR;
    await useJournal.getState().editNote(id, 'edited after close');

    expect(selectAudit(useJournal.getState()).netR).toBe(before);
  });

  it('computes openRisk only from open trades', async () => {
    useJournal.getState().beginDraft(sizing(), meta);
    const id = await useJournal.getState().commitDraft('closes under the prior low', 'breakout');
    expect(selectOpenRisk(useJournal.getState())).toBe(125 * 150);

    await useJournal.getState().closeTrade(id, minor(400_00), 'target');
    expect(selectOpenRisk(useJournal.getState())).toBe(0);
  });

  it('orders trades newest first', async () => {
    for (const sym of ['A', 'B']) {
      useJournal.getState().beginDraft(sizing(), { ...meta, symbol: sym });
      await useJournal.getState().commitDraft('closes under the prior low', 'breakout');
    }
    const symbols = useJournal.getState().trades.map((t) => t.symbol);
    expect(symbols).toEqual(['B', 'A']);
  });
});
