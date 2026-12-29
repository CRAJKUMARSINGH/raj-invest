import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, expect } from 'vitest';

afterEach(() => cleanup());

interface AxeViolation {
  readonly id: string;
  readonly impact?: string | null;
  readonly help: string;
}
interface AxeResults {
  readonly violations: readonly AxeViolation[];
}

// vitest-axe@0.1's extend-expect is a stub; register the matcher directly.
expect.extend({
  toHaveNoViolations(received: AxeResults) {
    const violations = received.violations ?? [];
    return {
      pass: violations.length === 0,
      message: () =>
        violations.length === 0
          ? 'expected violations, found none'
          : `expected no violations, found ${violations.length}:\n` +
            violations
              .map((v) => `  ${v.id} (${v.impact}): ${v.help}`)
              .join('\n'),
    };
  },
});
