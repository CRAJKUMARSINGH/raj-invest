import { readFileSync } from 'node:fs';

const MARKER = '<!-- flaky-report -->';
const report = JSON.parse(readFileSync(process.argv[2], 'utf8'));

const flaky = [];
const walk = (suite, trail = []) => {
  const path = suite.title ? [...trail, suite.title] : trail;
  for (const spec of suite.specs ?? []) {
    const tests = spec.tests ?? [];
    if (tests.some((t) => t.status === 'flaky')) {
      const browser = tests[0]?.projectName ?? 'unknown';
      flaky.push({ title: [...path, spec.title].join(' › '), file: spec.file, browser,
                   retries: tests[0]?.results?.length - 1 });
    }
  }
  for (const child of suite.suites ?? []) walk(child, path);
};
(report.suites ?? []).forEach((s) => walk(s));

const lines = [MARKER, '## Flaky tests', ''];

if (flaky.length === 0) {
  lines.push('None. Every test passed on the first attempt.');
} else {
  lines.push(`${flaky.length} test(s) passed only after a retry:`, '');
  lines.push('| Test | Browser | Retries |', '|---|---|---|');
  for (const f of flaky) lines.push(`| \`${f.title}\` | ${f.browser} | ${f.retries} |`);
  lines.push('', 'Three appearances in one week means quarantine — see `docs/17-test-tags.md`.');
}

console.log(lines.join('\n'));
process.exit(flaky.length > 0 ? 2 : 0);
