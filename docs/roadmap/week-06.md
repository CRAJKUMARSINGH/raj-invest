# Week 6 — Calculator screen

## Scope

First UI over the math. Inputs on the left, live result on the right, skip
banners inline, guardrail bar persistent.

## Deliverables

- `ui/screens/Calculator.tsx` wired to `store/sizing.ts`
- `NumberField` with lenient parse, unit suffix, provenance line
- `SkipBanner`, `RiskMeter`, `ProvenanceLink` primitives
- Sticky result bar under 768px
- `Ctrl+Enter` logs the trade and routes to the journal

## Exit criteria

- Result updates within one frame of the last keystroke
- Every skip reason renders as its own sentence
- Guardrail breach shows a persistent bar with both numbers
- Keyboard-only path completes sizing and logging

## Tests

- E2E happy path: type, read units, log, land on journal row
- E2E skip path: stop equal to entry → banner text asserted
- E2E guardrail: breach shows bar, clearing inputs clears it
- axe clean; announcement contains units and risk in one sentence
