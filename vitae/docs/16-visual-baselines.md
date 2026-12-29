# Visual baselines

Eleven shots. Each one exists because a specific regression would otherwise
pass the functional suite.

## What is stabilised

Reduced motion, caret hidden, clock pinned to 2026-01-05T10:00Z, and the status
bar masked (it carries the sha). Without all four, every run differs.

## What is deliberately not stabilised

Font rendering across machines — baselines are captured in the CI container,
never locally, and `deviceScaleFactor` is pinned to 1. A local update is a
guess; the CI artifact is the truth.

## Naming

`<surface>-<state>-<width>.png`. `sweep-ready-1440.png` says what, which state,
which viewport. A name that needs a comment is the wrong name.

## Updating

```bash
pnpm test:visual:update
```

Then **open every changed PNG**. An updated baseline nobody looked at is a
baseline that has stopped being an assertion. Attach the before/after to the
PR.

## Acceptable reasons to change a baseline

Copy change · token change · spacing change · a state gaining a glyph it
lacked. Not acceptable: a one-pixel shift with no corresponding diff hunk —
that means something moved that the code does not explain.

## Coverage

| Surface | States |
|---|---|
| sweep | ready, focused, preview, none-clearing, computing, error, mobile |
| guardrail | clear, breach, hysteresis, limit warning, mobile breach |

Missing on purpose: the chart overlay (canvas noise needs its own masking
strategy) and hover states (covered by tokens, not pixels).
