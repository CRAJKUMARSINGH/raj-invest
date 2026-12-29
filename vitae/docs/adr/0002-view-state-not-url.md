# ADR 0002 — View state in the store, not the URL

**Status:** accepted · **Date:** 2026-W02

## Context

With no router, view state has two candidate homes: the store or
`history.replaceState`. The URL survives reload; the store does not.

## Decision

Store. `settings` persists the durable parts (equity, risk, costs, rail
expanded) to IndexedDB, so a reload restores the working state without a URL.

## Consequences

**Good.** No history noise, no parse/serialise surface, no injection path
through a query string, no hydration ordering problem.

**Bad.** A user cannot send a colleague "this exact configuration" as a link.

**Mitigation.** Scenario export (week 13) covers the sharing case with a file
that also carries the schema version. URL hydration stays a v2 decision.

## Rejected

- `replaceState` on every keystroke (thrashes history, still needs validation)
- Hash routing (a router by another name, contradicts ADR 0001)
