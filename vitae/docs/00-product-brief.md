# Product brief

## One line

A single-window calculator that tells you how many units to buy so a stop-out
costs exactly what you decided it could, and a rail that grades whether you
obeyed it.

## Origin

Eight pages of notes on sizing, ATR stops, drawdown, expectancy, portfolio
risk, execution cost, staged exits, journaling, attached to a tweet promising
$300/day. A Python build matched the notes to the decimal and found no edge.
Vitae is that arithmetic, made usable mid-order, and honest about the missing
edge. It replaces Riskwright's five-screen IA with one window.

## User

A discretionary trader with a defined setup, a defined stop, and no patience
for a spreadsheet at the moment of entry. Secondary: a student learning why
expectancy math is unforgiving.

## The job

> "I know my entry and my stop. Give me the size, tell me if the book is
> already too heavy, and let me log it without leaving this view."

## Success

| Measure | Target |
|---|---|
| Cold open → defensible unit count | < 12s |
| Keystrokes from open to logged trade | ≤ 9 |
| Float drift in money math | 0 |
| Context switches (navigation events) | 0 |
| Journal export completes | always, offline |

## Refusals in v1

| Temptation | Why not |
|---|---|
| Router / tabs | Costs a navigation per decision |
| Signals, screener, alerts | Notes contain none; inventing hides that |
| Cloud accounts | IndexedDB plus CSV is enough |
| Broker routing | Clipboard is fine |
| AI commentary | Latency, and it earns no trust on arithmetic |
| Onboarding tour | The window explains itself; a tour is a tax |

## The honesty constraint

Every derived number carries a one-line provenance link. Every assumption
(slippage, cost bps, correlation) is visible and editable, never a silent
default. The result panel states, permanently and in one line, that the
strategy these formulas describe has no measured edge.
