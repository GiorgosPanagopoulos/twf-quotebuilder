import type { ReactNode } from 'react';

interface Props {
  id: string;
  index: number;
  title: string;
  open: boolean;
  onToggle: () => void;
  /** Compact status shown on the right of the title row (e.g. "38 σειρές, 3 εικόνες"). */
  summary?: ReactNode;
  /** Small count badge next to the title. */
  badge?: number;
  children: ReactNode;
}

export function Section({ id, index, title, open, onToggle, summary, badge, children }: Props) {
  const panelId = `${id}-panel`;
  return (
    <section id={id} className="rounded-card border border-border bg-surface">
      <h2 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex w-full items-center gap-3 rounded-card px-5 py-4 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span
            className={`tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
              open ? 'border-accent text-accent' : 'border-border text-text-muted'
            }`}
          >
            {index}
          </span>
          <span className={`text-base font-semibold ${open ? 'text-accent' : 'text-text'}`}>{title}</span>
          {badge !== undefined && badge > 0 && (
            <span className="tabular rounded-full bg-accent-2/15 px-2 py-0.5 text-xs font-semibold text-accent-2">
              {badge}
            </span>
          )}
          <span className="ml-auto truncate text-sm font-normal text-text-muted">{summary}</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className={`h-4 w-4 shrink-0 text-text-muted transition-transform ${open ? 'rotate-180' : ''}`}
          >
            <path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </h2>
      <div id={panelId} hidden={!open} className="border-t border-border px-5 py-5">
        {children}
      </div>
    </section>
  );
}
