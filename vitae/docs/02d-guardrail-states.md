# Guardrail states

The only region allowed to use `role="alert"`.

## Thresholds

Limit default 2.0% of equity, editable in Account, range 0.1–10.0. Open risk is
`Σ unitsᵢ · |entryᵢ − stopᵢ|` across open positions.

| State | Condition |
|---|---|
| clear | `openRisk ≤ limit` |
| breach | `openRisk > limit` |
| clearing | was breached, now `openRisk ≤ limit − 0.1pp` |

Hysteresis is 0.1 percentage points. Without it, a position sitting exactly on
the limit flaps the meter and re-fires the alert on every keystroke.

## Behaviour

1. Alert fires **on transition into breach only**. Mounting with a pre-existing
   breach is silent — the user did not just do it.
2. Clearing fires no alert; the colour returns to accent and the bar persists.
3. Breach is persistent: the bar, the numbers, and the sentence stay until the
   risk actually falls.
4. Breach never blocks commit. It records a decision, not a veto.
5. Both numbers are always rendered, at every width. The bar is decoration.

## Copy

One sentence, with the excess amount and the limit, then the caveat that
correlation is not a loss limit — because two correlated positions at 1.9%
each are not 1.9% of risk.

## Access

`role="meter"` with `aria-valuemin/max/now` and an `aria-valuetext` carrying
both percentages. The sentence is `role="alert"`; a hidden assertive region
carries the repeat so a second breach re-announces without a node swap.

## Tests

- breach on transition alerts exactly once
- a second position while breached does not re-alert
- clearing does not alert
- mounting pre-breached does not alert
- hysteresis holds between limit and limit − 0.1pp
- `aria-valuetext` present in both states
- axe clean clear, breach, clearing
- numbers present at 375px
