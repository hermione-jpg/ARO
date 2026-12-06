import type { ReactNode } from "react";

/** A section with its title in a quiet left column. Used wherever the page is a set of distinct parts. */
export function Block({ title, note, children, first }: { title: string; note?: string; children: ReactNode; first?: boolean }) {
  return (
    <section className={`grid gap-4 py-9 md:grid-cols-[13rem_1fr] md:gap-10 ${first ? "" : "border-t border-sand-line/80"}`}>
      <div>
        <h2 className="t-sub">{title}</h2>
        {note && <p className="mt-1.5 text-sm text-ink-muted">{note}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
