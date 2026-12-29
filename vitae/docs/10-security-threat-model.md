# Threat model

Static bundle, no server, no accounts. The attack surface is the browser
context and the supply chain.

| # | Threat | Vector | Control |
|---|---|---|---|
| T1 | Script injection | imported CSV cell rendered as HTML | render as text only, never `dangerouslySetInnerHTML` |
| T2 | Trusted-types bypass | DOM sink in chart labels | `require-trusted-types-for 'script'` + default policy |
| T3 | Dependency compromise | transitive npm package | pinned lockfile, `dependency-review`, SBOM diff, provenance, 7-day cooldown on new versions |
| T4 | Worker message spoofing | crafted `postMessage` | shape guard per message type, discard unknown |
| T5 | Prototype pollution | CSV header `__proto__` | `Object.create(null)` rows, allow-list columns |
| T6 | Migration data loss | bad Dexie upgrade | forward-only, migration test, export prompt before upgrade |
| T7 | CSV formula injection | cell starting `=`, `+`, `@` | prefix `'` on export for those cells |
| T8 | Clickjacking | iframe embed | `frame-ancestors 'none'` |
| T9 | Stale/malicious candles | upstream vendor | symbol allow-list, numeric range validation, clamp absurd values |
| T10 | Third-party script | CDN tag | none permitted; all bundled |

## Headers

```
Content-Security-Policy: default-src 'self'; script-src 'self' 'strict-dynamic';
  style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://api.vitae.dev;
  frame-ancestors 'none'; require-trusted-types-for 'script'; upgrade-insecure-requests
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
Cross-Origin-Opener-Policy: same-origin
Referrer-Policy: no-referrer
Permissions-Policy: geolocation=(), camera=(), microphone=()
```

`'unsafe-inline'` for styles only (Tailwind runtime). Nonces would break static
caching; documented in ADR 0004.

## Data classification

Public: build sha, version. Local-only: journal, settings, snapshots. Nothing
leaves without the opt-in in `09-observability.md`.

## Supply chain

`pnpm audit --prod` blocks high/critical. SBOM (CycloneDX) attached to each
release. Provenance attestation verified in `release.yml`. Lockfile changes
require `@vitae/core` review.
