### packages/engine/fixtures/README.md 
```markdown
# Fixtures

The executable form of `docs/03-math-spec.md`. One fixture per spec §, each
carrying the note page it came from. **This file is checksummed**: editing a
formula without editing a fixture fails `pnpm fixture:check`.

`notes.json` is append-only within a major version. A wrong expected value is
fixed by adding a `supersedes` field and a new fixture, never by quietly
rewriting history — the wrong number is the record of the bug.

## Errata against the spec

Two doc errors found while pinning week 02. The fixtures are correct; the spec
prose gets an erratum line in the same PR.

| Spec § | Claimed | Actual | Cause |
|---|---|---|---|
| §1 | `costPerUnit` from `costBps 0_10` | `costBps: 20` | Spec wrote the *resolved* cost (10 minor) into a field labelled bps. Fixture pins 20 bps at a 50.00 entry, which resolves to 10 minor — the doc's `160` and `125` are then reproduced exactly. |
| §2 | `risked 197_20` | `197_54` | Same confusion, plus a 16-minor arithmetic slip. Units stay `34`. |

## Implementation defects these fixtures caught

1. **`unitScale` returned zero.** `floor(B/(d+c)/unitScale)·unitScale` is
   `floor(125/1e6)*1e6 = 0` for any scale above 1. Corrected to a micro-unit
   numerator. `sizing.fractional` fails against the old form.
2. **`stop-equals-entry` was dead.** The wrong-side check ran first, so a long
   with `stop === entry` returned `stop-wrong-side`. Order swapped.
3. **`lossAtStop` could exceed budget** by up to half a minor unit when rounded
   after the fact. Now derived from the same floored numerator.

## Conventions

All money in minor units. `unitScale` is the instrument's fractional
granularity (1 equity, 1e8 crypto). `unitsMicro` is the integer numerator;
`units = unitsMicro / unitScale`.

## Checksum

`sha256` of the `fixtures` array, stored in `notes.sha256`. Regenerate with
`pnpm fixture:hash` and commit alongside.
```
