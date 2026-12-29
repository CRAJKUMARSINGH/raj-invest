import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = 'packages/engine/fixtures/notes.json';
const OUT = 'packages/engine/fixtures/notes.sha256';

/** Stable stringify: sorted keys, so key order cannot change the hash. */
function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort()
      .map((k) => `${JSON.stringify(k)}:${stable(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

const fixtures = JSON.parse(readFileSync(FILE, 'utf8')).fixtures;
const hash = createHash('sha256').update(stable(fixtures)).digest('hex');

if (process.argv.includes('--check')) {
  const current = readFileSync(OUT, 'utf8').trim();
  if (current === hash) {
    console.log(`fixtures unchanged (${hash.slice(0, 12)})`);
    process.exit(0);
  }
  console.error(`\nFixture checksum mismatch.\n  recorded ${current.slice(0, 12)}\n  actual   ${hash.slice(0, 12)}`);
  console.error('If the formula is correct, run `pnpm fixture:hash` and review the fixture diff.');
  process.exit(1);
}

writeFileSync(OUT, `${hash}\n`);
console.log(`fixtures hashed (${hash.slice(0, 12)})`);
