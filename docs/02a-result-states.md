# Result region states

The result is the product. It has six states and no seventh.

| State | Trigger | Units | Banner | Commit |
|---|---|---|---|---|
| waiting | no entry or no stop | `—` | none | disabled |
| sized | `skip === null` | number | none | enabled |
| skip | `skip !== null` | `0` | headline + remedy | **enabled** |
| breach | open risk > limit | number | breach banner above numbers | enabled |
| stale | data older than the session | number | "prices are stale" | enabled |
| read-only | import review | number | review banner | disabled |

## Rules

1. **Numbers never disappear.** A skip zeroes units but leaves notional, loss,
   R/R and capital on screen, so the user can see *how* it failed.
2. **One live sentence.** A single `role="status"` node carries the sentence.
   The banner is a `group`, not a second live region, or VoiceOver double-reads.
3. **Commit stays enabled while skipped.** Logging a skipped setup is a real
   decision worth grading later.
4. **No animation on any number.** A number that moves is a number you re-read.
5. **The honesty line is permanent** and sits below the fold of nothing.
6. Breach is the only state that uses `role="alert"`, and only on transition.

## Copy rules

Sentence case, present tense, no "sorry", no "invalid". Name the field to
change. `rounds-to-zero` is a budget problem before it is a stop problem, and
the copy says so.
