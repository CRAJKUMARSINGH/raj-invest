# Security policy

## Supported versions

Latest minor only. Static bundle, no server, no accounts.

## Report a vulnerability

security@vitae.dev (PGP: `docs/adr/0004` appendix). Do not open a public issue.
Acknowledgement within 2 business days, triage within 5.

## Scope

In scope: XSS via imported CSV, CSP bypass, dependency compromise, Dexie
migration data loss, worker message spoofing, prototype pollution through the
import path.

Out of scope: local-device access to IndexedDB, a compromised browser
extension, stale candles from the upstream vendor.

## Commitments

- No third-party script tags. Ever.
- `strict-dynamic` CSP with `require-trusted-types-for 'script'`.
- Every dependency pinned, reviewed, and in the SBOM.
- Provenance attestation on every release artifact.

## Response SLA

| Severity | Mitigate | Disclose |
|---|---|---|
| Critical (RCE, data exfil) | 24h | 7 days |
| High (XSS, CSP bypass) | 72h | 14 days |
| Medium | next train | 30 days |
| Low | backlog | with release |
