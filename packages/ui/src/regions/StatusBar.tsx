const ENGINE_VERSION = '0.1.0';
const SCHEMA_VERSION = 1;

export function StatusBar() {
  const online = typeof navigator === 'undefined' ? true : navigator.onLine;
  const sha = typeof __VITAESHA__ !== 'undefined' ? __VITAESHA__ : 'dev';

  return (
    <footer
      role="contentinfo"
      className="flex items-center gap-4 border-t border-[--line] px-3 text-[11px] text-[--muted]"
    >
      <span>schema v{SCHEMA_VERSION}</span>
      <span>engine {ENGINE_VERSION}</span>
      <span>{online ? 'online' : 'offline — candles unavailable'}</span>
      <span className="ml-auto font-num">{sha}</span>
    </footer>
  );
}

declare const __VITAESHA__: string | undefined;
