import { execSync } from 'node:child_process';

const LIMIT_MS = 16;
const out = execSync('pnpm exec vitest bench --run --reporter=json packages/engine/bench',
                     { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const results = JSON.parse(out.slice(out.indexOf('{')));

const mean = results.files[0].groups[0].benchmarks[0].mean;
if (mean > LIMIT_MS) {
  console.error(`sizing recompute mean ${mean.toFixed(2)}ms exceeds ${LIMIT_MS}ms (one frame)`);
  process.exit(1);
}
console.log(`sizing recompute mean ${mean.toFixed(2)}ms — within ${LIMIT_MS}ms`);
