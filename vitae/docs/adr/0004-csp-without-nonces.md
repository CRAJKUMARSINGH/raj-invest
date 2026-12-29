# ADR 0004 — CSP with `strict-dynamic`, no nonces

**Status:** accepted · **Date:** 2026-W02

## Context

The bundle is static and CDN-cached. A per-request nonce would force every
HTML response through an edge function and lose full-page caching. Trusted
Types requires `strict-dynamic` to be useful, and `strict-dynamic` needs either
a nonce or a hash.

## Decision

`script-src 'self' 'strict-dynamic'` with `require-trusted-types-for 'script'`
and a single default policy that allows only the Vite-emitted module graph.
`style-src 'self' 'unsafe-inline'` because Tailwind injects at runtime.

## Consequences

**Good.** Full-page cache retained; no inline script anywhere; Trusted Types
active on every DOM sink; a stray `<script>` injection cannot execute.

**Bad.** `unsafe-inline` for styles means a style-based injection is possible;
`strict-dynamic` trusts anything the module graph loads, so a compromised
dependency executes.

**Mitigation.** Style injection is cosmetic-only by policy (no `url()` from
user input). Dependency compromise is covered by T3 controls in the threat
model — SBOM, provenance, cooldown, review.

## Rejected

- Per-request nonce via edge function (cache loss, new server-ish component)
- Hash allow-list (breaks on every build, unmaintainable)
