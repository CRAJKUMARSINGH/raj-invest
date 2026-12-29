import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

/**
 * A formula edit with an unchanged fixture hash means one of two things:
 * the fixtures were not updated (bad), or the change is genuinely
 * fixture-neutral and the PR is labelled `math:no-fixture` (allowed).
 */
const base = process.env.BASE_SHA;
if (!base) { console.log('no BASE_SHA, skipping'); process.exit(0); }

const changed = execSync(`git diff --name-only ${base}...HEAD`, { encoding: 'utf8' })
  .split('\n').filter(Boolean);

const touchedFormula = changed.some((f) =>
  f.startsWith('packages/engine/src/') && f.endsWith('.ts'));
const touchedFixtures = changed.some((f) => f.includes('fixtures/notes'));

if (touchedFormula && !touchedFixtures) {
  const labels = (process.env.PR_LABELS ?? '').split(',');
  if (labels.includes('math:no-fixture')) {
    console.log('formula changed, fixtures not — allowed by label');
    process.exit(0);
  }
  console.error('Formula changed but no fixture changed.');
  console.error('Add or update a fixture, or label the PR `math:no-fixture` with a reason.');
  process.exit(1);
}
console.log('fixture guard passed');
