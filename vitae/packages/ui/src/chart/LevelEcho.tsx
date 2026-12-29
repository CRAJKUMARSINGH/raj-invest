import { useStore } from '@vitae/store';
import { format } from '../format';

/** Read-only echo of the levels drawn on the chart, with a jump back to edit. */
export function LevelEcho({ onEdit }: { onEdit: () => void }) {
  const levels = useStore((s) => s.levels);

  return (
    <div className="flex items-center gap-3 text-xs">
      <span className="font-num tabular-nums">
        E {levels.entry === null ? '—' : format(levels.entry)}
        {' · '}S {levels.stop === null ? '—' : format(levels.stop)}
        {' · '}T {levels.target === null ? '—' : format(levels.target)}
      </span>
      <button type="button" onClick={onEdit} className="underline">
        Edit levels
      </button>
    </div>
  );
}
