import { Region } from '../primitives/Region';
import { AccountRegion } from '../regions/AccountRegion';
import { LevelsRegion } from '../regions/LevelsRegion';
import { ResultRegion } from '../regions/ResultRegion';
import { GuardrailBar } from '../regions/GuardrailBar';
import { JournalRail } from '../regions/JournalRail';
import { StatusBar } from '../regions/StatusBar';
import { ErrorBoundary } from '../primitives/ErrorBoundary';
import { useRegionKeys } from '../keys/useRegionKeys';

export function Shell() {
  useRegionKeys();

  return (
    <div className="grid h-dvh grid-rows-[48px_minmax(0,1fr)_auto_28px] overflow-hidden">
      <header className="flex items-center gap-4 border-b border-[--line] px-4">
        <span className="text-sm font-medium">Vitae</span>
        <GuardrailBar />
      </header>

      <main className="grid min-h-0 grid-cols-[320px_minmax(0,1fr)_380px]">
        <Region id="A" label="Account">
          <ErrorBoundary region="A"><AccountRegion /></ErrorBoundary>
        </Region>
        <Region id="B" label="Levels" scroll>
          <ErrorBoundary region="B"><LevelsRegion /></ErrorBoundary>
        </Region>
        <Region id="C" label="Result">
          <ErrorBoundary region="C"><ResultRegion /></ErrorBoundary>
        </Region>
      </main>

      <Region id="E" label="Journal">
        <ErrorBoundary region="E"><JournalRail /></ErrorBoundary>
      </Region>

      <StatusBar />
    </div>
  );
}
