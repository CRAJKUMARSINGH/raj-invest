import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Engine purity: no clock, no randomness, no DOM, no Intl in
 * packages/engine/src (the worker module is exempt — it is the boundary).
 */
const SRC = new URL('../packages/engine/src', import.meta.url).pathname;
const EXEMPT = new Set(['worker.ts']);
const BANNED = [
  /\bDate\b/, /\bMath\.random\b/, /\bIntl\b/,
  /\bwindow\b/, /\bdocument\b/, /\blocalStorage\b/, /\bfetch\s*\(/,
];

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (name.endsWith('.ts')) yield p;
  }
}

const violations = [];
for (const file of walk(SRC)) {
  if (EXEMPT.has(file.split(/[\\/]/).pop())) continue;
  const text = readFileSync(file, 'utf8');
  text.split('\n').forEach((line, i) => {
    if (line.trimStart().startsWith('//') || line.trimStart().startsWith('*')) return;
    for (const re of BANNED) {
      if (re.test(line)) violations.push(`${file}:${i + 1}  ${line.trim()}`);
    }
  });
}

if (violations.length) {
  console.error('Engine purity violations:');
  for (const v of violations) console.error('  ' + v);
  process.exit(1);
}
console.log('engine purity clean');
