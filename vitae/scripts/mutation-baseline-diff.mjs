import { readFileSync } from 'node:fs';

/** Markdown table for the PR body. Regressions first, then improvements. */
const REPORT = 'packages/engine/reports/mutation/mutation.json';
const BASELINE = 'packages/engine/mutation-baseline.json';
const TOLERANCE = 1.0;

const report = JSON.parse(readFileSync(REPORT, 'utf8'));
const baseline = JSON.parse(readFileSync(BASELINE, 'utf8'));

const rows = [];
for (const [file, data] of Object.entries(report.files ?? {})) {
  const mutants = data.mutants ?? [];
  if (mutants.length < 5) continue;
  const k = mutants.filter((m) => m.status === 'Killed' || m.status === 'Timeout').length;
  const score = (100 * k) / mutants.length;
  const before = baseline.perFile[file];
  if (before === undefined) { rows.push({ file, before: null, score, delta: null }); continue; }
  const delta = score - before;
  if (Math.abs(delta) >= 0.05) rows.push({ file, before, score, delta });
}

rows.sort((a, b) => (a.delta ?? 0) - (b.delta ?? 0));
const regressions = rows.filter((r) => r.delta !== null && r.delta < -TOLERANCE);

const lines = ['## Mutation baseline diff', ''];

if (rows.length === 0) {
  lines.push('No per-file change beyond 0.05 points.');
} else {
  lines.push('| File | Before | Now | Delta |', '|---|---|---|---|');
  for (const r of rows) {
    const delta = r.delta === null ? 'new' : r.delta.toFixed(1);
    const flag = r.delta !== null && r.delta < -TOLERANCE ? ' ⚠' : '';
    lines.push(`| \`${r.file}\` | ${r.before?.toFixed(1) ?? '—'} | ${r.score.toFixed(1)} | ${delta}${flag} |`);
  }
}

if (regressions.length) {
  lines.push('', `**${regressions.length} file(s) dropped more than ${TOLERANCE} points.** Justify each in the description.`);
}

readFileSync(process.env.GITHUB_STEP_SUMMARY ?? '/dev/null', 'utf8');
process.stdout.write(`${lines.join('\n')}\n`);
