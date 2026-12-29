declare global {
  interface Window {
    __sweepOverride?: Record<string, unknown>;
    __guardrailSeed?: { openRisk: number; limitPct: number };
  }
}

export {};
