interface Formula {
  anchor: string;
  section: string;
  title: string;
  page: number;
  code: string;
  fixture: string;
  note?: string;
}

const FORMULAS: readonly Formula[] = [
  {
    anchor: '1-risk-budget-and-sizing',
    section: '§1',
    title: 'Risk budget and sizing',
    page: 1,
    code: `B      = E · r
d      = |entry − stop|
c      = costBps / 10_000 · entry
units  = floor( B / (d + c) / unitScale ) · unitScale`,
    fixture:
      'E = 25 000.00, r = 0.008, entry 50.00, stop 48.50, c 0.10 → budget 200.00, lossPerUnit 1.60, units 125, notional 6 250.00, R/R 2.75.',
    note: 'Direction-agnostic via |·|. Skip reasons are values, not exceptions.',
  },
  {
    anchor: '2-true-range-and-atr',
    section: '§2',
    title: 'True range and ATR',
    page: 2,
    code: `TR   = max(H−L, |H−C₋₁|, |L−C₋₁|)
ATR  = (ATR₋₁·(n−1) + TR) / n    seeded with mean(TR₁..TRₙ)
stop = swingLow − buffer·ATR     (short: swingHigh + buffer·ATR)`,
    fixture:
      'entry 105, swingLow 101, ATR 3.40, buffer 0.5 → stop 99.30, priceRisk 5.70 → 34 units.',
    note: 'True Wilder smoothing, not an ewm approximation. NaN until the seed window closes.',
  },
  {
    anchor: '3-drawdown-and-recovery',
    section: '§3',
    title: 'Drawdown and recovery',
    page: 3,
    code: `D = 1 − E/H                      required gain = D / (1 − D)
fractional streak:   Eₙ = E₀ · (1 − f)ⁿ
fixed-cash streak:   Eₙ = E₀ − n·B`,
    fixture: 'D 0.20 → required 0.25 (25%). 2% × 10 losses → 20 426.82.',
  },
  {
    anchor: '4-expectancy',
    section: '§4',
    title: 'Expectancy',
    page: 4,
    code: `EV = p·W − (1−p)·L        breakEven = L / (W + L)`,
    fixture:
      '(0.40, 2.5R) → +0.40R. breakEven(2.5) → 28.571%. (0.80, 0.2R) → −0.04R, the high-win-rate trap.',
    note: 'Best-trade sensitivity deletes the single largest winner and recomputes EV.',
  },
  {
    anchor: '5-portfolio',
    section: '§5',
    title: 'Portfolio',
    page: 5,
    code: `σ²p = wA²σA² + wB²σB² + 2·wA·wB·ρ·σA·σB
openRisk = Σ unitsᵢ · |entryᵢ − stopᵢ|`,
    fixture:
      'openRisk 337.50 = 1.35% of 25 000. ρ=0, σ=2% each, w=0.5 → 1.4142%. Guardrail 2.0%.',
    note: 'Correlation is not a loss limit — both legs gap together in a real crash.',
  },
  {
    anchor: '6-execution',
    section: '§6',
    title: 'Execution',
    page: 6,
    code: `walkBook: best level first, min(remaining, size); throw InsufficientLiquidity on a short book
costVsMid = Σ(qty·price) − qty·mid
spreadBp  = (ask − bid) / mid · 10_000`,
    fixture:
      'buy 150 against [(100.10,40),(100.20,60),(100.30,100)] → avgFill 100.206667, fee 7.5155, costVsMid 31.00, spread 20bp.',
  },
  {
    anchor: '7-exits',
    section: '§7',
    title: 'Exits',
    page: 7,
    code: `planA = all units at target, R = (target − entry)·sign / risk
planB = batches [(price, units)], remainder keeps the original stop
failedRallyPaths(k) → P&L in R when the rally dies after k batches`,
    fixture:
      '100 units, 50→48, target 56 → Plan A +3.0R; batches (52,40)(54,40)(56,20) → Plan B +1.8R.',
  },
  {
    anchor: '8-journal',
    section: '§8',
    title: 'Journal',
    page: 8,
    code: `realizedR = netPnl / dollarRisk
audit → n, winRate, netR, PF, maxDD (R), evWithoutBestTrade`,
    fixture:
      '[400,−200,−100,300,−200,100] over 200 risk → winRate 0.5, netR +1.5, PF 1.60, maxDD 1.5R.',
    note: 'Invalidation is required before entry — the store rejects a trade without one.',
  },
];

export function Formulas() {
  return (
    <section className="formulas" aria-labelledby="formulas-h">
      <h1 id="formulas-h" className="calc__title">Formula reference</h1>
      <p className="field__desc">
        Every formula the engine computes, pinned to its worked example. Changing a formula means
        changing its fixture in the same commit.{' '}
        <a className="provenance" href="/docs/02-math-spec.md" title="Full math spec">
          02-math-spec.md
        </a>
      </p>

      <ol className="formulas__list">
        {FORMULAS.map((f) => (
          <li key={f.anchor} className="formulas__item">
            <h2 className="formulas__title">
              {f.section} {f.title}
              <span className="formulas__page">page {f.page}</span>
            </h2>
            <pre className="formulas__code">
              <code>{f.code}</code>
            </pre>
            <p className="formulas__fixture">{f.fixture}</p>
            {f.note !== undefined ? <p className="field__desc">{f.note}</p> : null}
            <a
              className="provenance"
              href={`/docs/02-math-spec.md#${f.anchor}`}
              title="Formula provenance"
            >
              source §{f.title}
            </a>
          </li>
        ))}
      </ol>

      <p className="field__desc">
        Every export is <code>{'(...readonly inputs) => Result'}</code> — no mutation, no clock, no{' '}
        <code>Math.random</code>, no <code>Date</code>. Results carry the inputs back so a CSV row is
        self-describing.
      </p>
    </section>
  );
}
