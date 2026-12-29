export function ProvenanceLink({ to, label }: { to: string; label: string }) {
  return (
    <a className="text-xs text-[--muted] underline" href={`/docs/${to}`}>
      {label || to}
    </a>
  );
}
