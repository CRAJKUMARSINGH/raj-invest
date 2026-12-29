import { readFileSync, writeFileSync } from 'node:fs';

const REPORT = 'packages/engine/reports/mutation/mutation.json';
const BASELINE = 'packages/engine/mutation-baseline.json';
const FLOOR = 92;

const force = process.argv.includes('--force');
const dryRun = process.argv.includes('--dry-run');

const report = JSON.parse(readFileSync(REPORT, 'utf8'));
const previous = JSON.parse(readFileSync(BASELINE, 'utf8'));

let killed = 0;
let total = 0;
const perFile = {};

for (const [file, data] of Object.entries(report.files ?? {})) {
  const mutants = data.mutants ?? [];
  if (mutants.length < 5) continue;            // too small to be a stable rate
  const k = mutants.filter((m) => m.status === 'Killed' || m.status === 'Timeout').length;
  perFile[file] = Number(((100 * k) / mutants.length).toFixed(1));
  killed += k;
  total += mutants.length;
}

const overall = total === 0 ? 0 : Number(((100 * killed) / total).toFixed(1));

// Files deleted since the last baseline are pruned; a stale entry would
// silently excuse a low score for a file that no longer exists.
const pruned = Object.keys(previous.perFile).filter((f) => !(f in perFile));
const added = Object.keys(perFile).filter((f) => !(f in previous.perFile));

const next = {
  recorded: new Date().toISOString().slice(0, 10),
  overall,
  perFile: Object.fromEntries(Object.entries(perFile).sort(([a], [b]) => a.localeCompare(b))),
};

if (overall < FLOOR && !force) {
  console.error(`overall ${overall}% is below the ${FLOOR}% floor; rerun with --force to record it anyway.`);
  process.exit(1);
}

if (dryRun) {
  console.log(JSON.stringify(next, null, 2));
  process.exit(0);
}

writeFileSync(BASELINE, `${JSON.stringify(next, null, 2)}\n`);
console.log(`baseline written: ${overall}% overall, ${Object.keys(perFile).length} files`);
if (added.length) console.log(`  added:   ${added.join(', ')}`);
if (pruned.length) console.log(`  pruned:  ${pruned.join(', ')}`);
