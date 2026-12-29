/**
 * Opt-in telemetry. No PII, no journal contents, no levels — counters and
 * timings only, and only when the user enables it in settings.
 */

export interface TelemetryEvent {
  readonly name: string;
  readonly props?: Record<string, number | string | boolean>;
}

type Sink = (e: TelemetryEvent) => void;

let enabled = false;
let sink: Sink | null = null;

export function configureTelemetry(opts: { enabled: boolean; sink?: Sink }) {
  enabled = opts.enabled;
  sink = opts.sink ?? null;
}

export function track(e: TelemetryEvent): void {
  if (!enabled || !sink) return;
  try {
    sink(e);
  } catch {
    // Telemetry must never break the app.
  }
}
