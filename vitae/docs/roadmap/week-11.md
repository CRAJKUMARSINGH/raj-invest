# Week 11 — Accessibility, mobile, performance

## Scope

The pass that makes it usable by people who aren't the author.

## Deliverables

- Full keyboard path per screen, focus restoration on panel close
- Live-region announcements trimmed to one sentence each
- 200% zoom and 320px width fixes
- Bundle split: chart and backtest lazily loaded
- `size-limit` budget enforced in CI
- VoiceOver script written for the sizing flow

## Exit criteria

- axe clean on every screen
- Zero horizontal scroll at 320px and 200% zoom
- Initial route JS under 120 kB gzipped
- Chart and backtest chunks absent from the initial load
- Every green/red pair carries a sign or word

## Tests

- E2E keyboard-only: size, log, export, all without pointer
- E2E at 320px: assert `scrollWidth === clientWidth`
- `size-limit` job green, and proven to fail by inflating a chunk
- Reduced-motion spec: no transition fires
