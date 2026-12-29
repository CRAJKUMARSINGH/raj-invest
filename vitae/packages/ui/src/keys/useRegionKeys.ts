import { useEffect } from 'react';
import { useStore } from '@vitae/store';

const ORDER = ['A', 'B', 'C', 'D', 'E'] as const;

export function useRegionKeys() {
  const focusRegion = useStore((s) => s.focusRegion);
  const commit = useStore((s) => s.commitTrade);
  const exportCsv = useStore((s) => s.exportCsv);
  const revertField = useStore((s) => s.revertFocusedField);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const mod = e.ctrlKey || e.metaKey;

      if (e.altKey && /^[1-5]$/.test(e.key)) {
        e.preventDefault();
        focusRegion(ORDER[Number(e.key) - 1]);
      } else if (mod && e.key === 'Enter') {
        e.preventDefault();
        void commit();
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        void exportCsv();
      } else if (e.key === 'Escape') {
        revertField();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusRegion, commit, exportCsv, revertField]);
}
