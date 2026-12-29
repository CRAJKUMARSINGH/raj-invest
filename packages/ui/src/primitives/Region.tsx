import type { ReactNode } from 'react';

export function Region({ id, label, scroll, children }: {
  id: 'A' | 'B' | 'C' | 'D' | 'E';
  label: string;
  scroll?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={`region-${id}`}
      role="region"
      aria-label={label}
      tabIndex={-1}
      className={`flex min-h-0 flex-col outline-none ${
        scroll ? 'overflow-y-auto' : ''
      }`}
      data-region={id}
    >
      {children}
    </section>
  );
}
