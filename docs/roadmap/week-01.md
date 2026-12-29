# Week 1 — Repo, tooling, tokens, shell

## Scope

Nothing user-facing beyond a shell that renders. The point is that every gate
exists before there is anything to gate.

## Deliverables

- Vite + React 19 + TS strict, `pnpm`, Node 22 pinned in `.nvmrc`
- ESLint (`no-floating-promises`, `no-explicit-any`), Prettier, `pnpm check`
- `ci.yml`, `release.yml`, issue templates, PR template
- Design tokens as CSS custom properties; Tailwind wired to them
- App shell: header, nav, empty screen outlet, `Ctrl+K` command stub
- `engine/money.ts` with `minor()`, `bpsOf()`, `format()`, `parse()`
- `docs/02-math-spec.md` skeleton with every §  heading present and empty
- `vitest`, `playwright`, `fast-check`, `size-limit` configured and **passing
  on a placeholder test** so the gates are proven live

## Exit criteria

- `pnpm check`, `pnpm test`, `pnpm test:e2e`, `pnpm build` all green
- CI runs and is green on a real PR
- Shell renders at 320px and 1440px without scroll
- `engine-gate` job fails when `src/engine/` has no test (verified by deleting
  one deliberately)

## Tests

- `money.test.ts`: parse/format round-trip over 40 locale strings; `minor()`
  throws on 1.5
- E2E: shell loads, `Ctrl+K` opens the palette stub, `Esc` closes it
