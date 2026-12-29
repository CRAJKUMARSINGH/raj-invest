import { readFileSync } from 'node:fs';

const REPORT = 'packages/engine/reports/mutation/mutation.json';
const BASELINE = 'packages/engine/mutation-baseline.json';
const FLOOR = 92;
const REGRESSION = 1.0; // points of overall score

const report = JSON.parse(readFileSync(REPORT, 'utf8'));
const baseline = JSON.parse(readFileSync(BASELINE, 'utf8'));

let killed = 0;
let total = 0;
const perFile = [];

for (const [file, data] of Object.entries(report.files ?? {})) {
  const mutants = data.mutants ?? [];
  const k = mutants.filter((m) => m.status === 'Killed' || m.status === 'Timeout').length;
  if (mutants.length === 0) continue;
  const score = (100 * k) / mutants.length;
  perFile.push({ file, score, total: mutants.length });
  killed += k;
  total += mutants.length;
}

const overall = total === 0 ? 100 : (100 * killed) / total;
const failures = [];

if (overall < FLOOR) failures.push(`overall ${overall.toFixed(1)}% below floor ${FLOOR}%`);
if (overall < baseline.overall - REGRESSION) {
  failures.push(`overall regressed ${(baseline.overall - overall).toFixed(1)} points`);
}

for (const f of perFile) {
  if (f.total < 5) continue;
  const known = baseline.perFile[f.file] ?? FLOOR;
  if (f.score < known - REGRESSION) {
    failures.push(`${f.file} regressed to ${f.score.toFixed(1)}% (was ${known.toFixed(1)}%)`);
  }
}

console.log(`mutation: ${overall.toFixed(1)}% (baseline ${baseline.overall.toFixed(1)}%)`);
for (const f of perFile.sort((a, b) => a.score - b.score).slice(0, 5)) {
  console.log(`  ${f.score.toFixed(1).padStart(5)}%  ${f.file}`);
}

if (failures.length) {
  console.error(`\n${failures.length} mutation budget failure(s):`);
  failures.forEach((f) => console.error(`  - ${f}`));
  process.exit(1);
}
