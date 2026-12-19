import type { ReactNode } from 'react';

/** One content column (max 1280px) with the page's vertical rhythm. */
export function HomeSection({
  id, labelledBy, tone = 'base', children, className = '',
}: { id?: string; labelledBy: string; tone?: 'base' | 'muted'; children: ReactNode; className?: string }) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={`scroll-mt-28 !py-16 lg:!py-24 ${tone === 'muted' ? 'bg-surface-2' : 'bg-background'} ${className}`}
    >
      <div className="mx-auto w-full max-w-content px-4 sm:px-6 lg:px-8">{children}</div>
    </section>
  );
}

export function HomeHeading({
  id, eyebrow, title, lead, action,
}: { id: string; eyebrow: string; title: string; lead?: string; action?: ReactNode }) {
  return (
    <div className="mb-10 flex flex-col gap-4 lg:mb-12 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-2xl">
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={id} className="mt-2">{title}</h2>
        {lead && <p className="mt-3 text-muted-foreground">{lead}</p>}
      </div>
      {action}
    </div>
  );
}
