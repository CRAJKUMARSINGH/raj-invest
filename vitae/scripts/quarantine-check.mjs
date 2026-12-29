import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOTS = ['packages/ui/test', 'packages/engine/test'];
const PATTERN = /@quarantine\s+(\d{4}-\d{2}-\d{2})\s+·\s+#(\d+)\s*\n\s*\*\s*(.+)/g;
const WORKING_DAYS = 5;

const files = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.(spec|test)\.[jt]sx?$/.test(entry)) files.push(full);
  }
};
ROOTS.forEach((r) => { try { walk(r); } catch {} });

const addWorkingDays = (date, days) => {
  const d = new Date(date);
  let added = 0;
  while (added < days) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) added++;
  }
  return d;
};

const today = new Date();
const problems = [];
const active = [];

for (const file of files) {
  const source = readFileSync(file, 'utf8');
  for (const match of source.matchAll(PATTERN)) {
    const [, date, issue, reason] = match;
    if (reason.trim().length < 8) problems.push(`${file}: reason too short`);
    if (new Date(date) > today) problems.push(`${file}: date ${date} is in the future`);

    const expiry = addWorkingDays(date, WORKING_DAYS);
    const daysLeft = Math.ceil((expiry - today) / 86_400_000);
    active.push({ file, date, issue, daysLeft });
    if (daysLeft < 0) problems.push(`${file}: expired ${-daysLeft} day(s) ago (issue #${issue})`);
  }
}

// A bare tag with no header at all.
for (const file of files) {
  const source = readFileSync(file, 'utf8');
  const bare = (source.match(/@quarantine/g) ?? []).length;
  const full = [...source.matchAll(PATTERN)].length;
  if (bare > full) problems.push(`${file}: ${bare - full} malformed @quarantine header(s)`);
}

active.sort((a, b) => a.daysLeft - b.daysLeft);
if (active.length) {
  console.log('quarantined tests:');
  for (const a of active) {
    console.log(`  ${a.daysLeft >= 0 ? `${a.daysLeft}d left` : 'EXPIRED'}  ${a.file}  #${a.issue}`);
  }
}

if (problems.length) {
  console.error(`\n${problems.length} quarantine problem(s):`);
  problems.forEach((p) => console.error(`  - ${p}`));
  process.exit(1);
}
console.log(`\n${active.length} quarantined, all current`);
