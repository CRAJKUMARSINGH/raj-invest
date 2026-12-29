/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  mutate: ['packages/engine/src/**/*.ts', '!packages/engine/src/worker.ts'],
  testRunner: 'vitest',
  reporters: ['clear-text', 'progress', 'html'],
  thresholds: { high: 95, low: 92, break: 92 },
  timeoutMS: 12_000,
  concurrency: 4,
  incremental: true,
  ignoreStatic: true,
  vitest: { configFile: 'packages/engine/vitest.config.ts' },
};
