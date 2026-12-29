import { describeSkip } from '../../engine/sizing';
import type { SkipReason } from '../../engine/types';

export function SkipBanner({ reason }: { reason: SkipReason }) {
  return (
    <p className="skip" role="status">
      <strong>No size.</strong> {describeSkip(reason)}
    </p>
  );
}
