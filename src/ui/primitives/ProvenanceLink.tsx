export function ProvenanceLink({ section }: { section: string }) {
  return (
    <a
      className="provenance"
      href={`/docs/02-math-spec.md#${section}`}
      title="Formula provenance"
    >
      §{section}
    </a>
  );
}
