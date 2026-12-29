import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

/**
 * Layering law, enforced without a plugin:
 *   engine → nothing · store → engine · db → engine · telemetry → nothing
 *   ui → store/engine/db · web → everything
 * A violation is a lint error, not a review note.
 */
const ROOT = new URL('..', import.meta.url).pathname;
const PACKAGES = join(ROOT, 'packages');
const WEB = join(ROOT, 'apps', 'web');

const ALLOW = {
  engine: [],
  store: ['engine'],
  db: ['engine'],
  telemetry: [],
  ui: ['ui', 'store', 'engine', 'db'],
};

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (/\.(ts|tsx)$/.test(name)) yield p;
  }
}

const pkgOf = (file) => {
  const rel = relative(ROOT, file).replaceAll('\\', '/');
  const m = rel.match(/^(packages|apps)\/([^/]+)/);
  if (!m) return null;
  return m[1] === 'apps' ? 'web' : m[2];
};

const violations = [];
const importRe = /(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g;

for (const base of [PACKAGES, WEB]) {
  let files;
  try { files = [...walk(base)]; } catch { continue; }
  for (const file of files) {
    if (file.includes('test') || file.includes('__tests__')) continue;
    const from = pkgOf(file);
    if (!from) continue;
    const allowed = from === 'web'
      ? ['ui', 'store', 'engine', 'db', 'telemetry']
      : ALLOW[from] ?? [];
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(importRe)) {
      const spec = m[1];
      const target = spec.startsWith('@vitae/') ? spec.split('/')[1] : null;
      if (target && target !== from && !allowed.includes(target)) {
        violations.push(`${relative(ROOT, file)} imports @vitae/${target}`);
      }
    }
  }
}

if (violations.length) {
  console.error('Boundary violations:');
  for (const v of violations) console.error('  ' + v);
  process.exit(1);
}
console.log('boundaries clean');
