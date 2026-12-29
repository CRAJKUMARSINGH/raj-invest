# Single-window spec

**This document is a contract.** Regions, order, and keyboard map are reviewed
like code. A PR that adds a panel without amending this file is incomplete.

## Rules

1. One document, one mount, zero navigation events after load.
2. The shell never scrolls vertically at ≥ 1280×800. Regions scroll
   independently inside their own containers.
3. No modals. The single exception is the destructive-confirm on journal
   delete.
4. Every region is reachable and operable by keyboard alone.
5. The result region is always visible — beside the inputs at ≥ 1280, a sticky
   bottom bar below that. It is never scrolled away or collapsed.
6. Nothing auto-focuses on load except the first input.
7. No region may be added below 320px of remaining width without a stated
   reason in the ADR.

## Grid

```
┌──────────────────────────────────────────────────────────────────┐
│ header 48   brand · instrument · guardrail meter · flags · help  │
├────────────┬──────────────────────────────┬──────────────────────┤
│ A 320px    │ B 1fr                        │ C 380px              │
│ account    │ entry · stop · target        │ units                │
│ equity     │ ATR readout · widen table    │ notional · loss@stop │
│ risk %     │ cost bps · slippage bps      │ R/R · capital used   │
│ guardrail  │                              │ skip banner          │
├────────────┴──────────────────────────────┴──────────────────────┤
│ rail 200 (collapsible)  last 5 trades · commit · export          │
├──────────────────────────────────────────────────────────────────┤
│ status 28   schema v · build sha · data state · engine version   │
└──────────────────────────────────────────────────────────────────┘
```

- ≥ 1280px: as drawn. B and A/C are separate scroll containers.
- 768–1279px: A and C collapse into a 300px column pair; B takes the rest.
- < 768px: single column, B above A above C; C becomes the sticky bottom bar
  at 96px; rail becomes a bottom sheet with a 44px handle.
- Height < 800px: rail collapses by default; header shrinks to 40px.

## Regions

| ID | Region | Contents | Empty state |
|---|---|---|---|
| A | Account | equity, risk %, cost bps, slippage bps | prefilled from settings, never blank |
| B | Levels | entry, stop, target, direction toggle, ATR + buffer, widen table | entry prefilled with last close |
| C | Result | units, notional, loss at stop, R/R, capital %, skip banner | "waiting for a stop" |
| D | Guardrail | open risk / limit, breach bar | 0.00% / 2.00% |
| E | Rail | recent trades, commit, export | "no trades logged" |

## Keyboard map

| Keys | Action |
|---|---|
| `Tab` / `Shift+Tab` | visual order, never skipped |
| `Alt+1..5` | focus region A–E |
| `Ctrl/⌘+K` | region jump palette (inline, not a modal) |
| `Ctrl/⌘+Enter` | commit trade (validates, focuses the failing field) |
| `Ctrl/⌘+Shift+E` | export CSV |
| `F2` | edit focused journal row |
| `Esc` | revert focused field to last committed value |
| `?` | shortcut overlay inside the help popover |

No chord longer than two modifiers. No `Ctrl+S` (nothing to save).

## States

| State | Behaviour |
|---|---|
| Empty | result region shows the waiting line, commit disabled |
| Skip | banner in C with the reason in words; commit stays enabled for logging |
| Guardrail breach | D turns `--danger`, persistent until cleared, `role="alert"` once |
| Data unavailable | chart placeholder only; A/B/C unaffected |
| Offline | status bar says so; everything but candles works |
| Read-only (import review) | inputs disabled, banner explains |

## Forbidden

Tabs · accordions · modals other than delete · nested scroll containers ·
horizontal scroll anywhere · a result number that animates · a toast for a
skip reason · a second window.
