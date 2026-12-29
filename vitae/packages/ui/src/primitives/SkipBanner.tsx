export function SkipBanner({ headline, remedy, tone }: {
  headline: string; remedy: string; tone: 'warn' | 'neutral';
}) {
  return (
    <div
      data-tone={tone}
      className="rounded-[--radius] border-l-2 border-[--warn] bg-[--surface] px-3 py-2"
      // Announced once by the parent status node; the banner must not double-speak.
      role="group"
    >
      <p className="text-sm">{headline}</p>
      <p className="mt-1 text-xs text-[--muted]">{remedy}</p>
    </div>
  );
}
