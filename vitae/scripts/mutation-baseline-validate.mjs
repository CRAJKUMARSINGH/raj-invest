import { readFileSync } from 'node:fs';

/** Structural check so a hand-edited or truncated baseline fails loudly. */
const b = JSON.parse(readFileSync('packages/engine/mutation-baseline.json', 'utf8'));
const problems = [];

if (!/^\d{4}-\d{2}-\d{2}$/.test(b.recorded)) problems.push('recorded is not YYYY-MM-DD');
if (typeof b.overall !== 'number' || b.overall < 0 || b.overall > 100)
  problems.push('overall is not a percentage');
if (Object.keys(b.perFile).length === 0) problems.push('perFile is empty');
if (Object.keys(b).sort().join() !== 'overall,perFile,recorded')
  problems.push('unexpected top-level keys');
for (const [f, v] of Object.entries(b.perFile)) {
  if (!f.startsWith('packages/engine/src/')) problems.push(`bad path: ${f}`);
  if (typeof v !== 'number' || v < 0 || v > 100) problems.push(`bad score: ${f}`);
}

if (problems.length) {
  console.error(`baseline invalid:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log('baseline schema ok');
