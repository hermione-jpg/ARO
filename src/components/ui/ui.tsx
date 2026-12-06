"use client";

import Link from "next/link";
import { useId, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { AlertCircle, Check, ChevronDown, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAro } from "@/lib/store";

type Variant = "primary" | "sage" | "outline" | "quiet";
const variants: Record<Variant, string> = {
  primary: "bg-clay-600 text-paper hover:bg-clay-700 active:bg-clay-800 disabled:bg-sand-edge disabled:text-ink-muted",
  sage: "bg-sage-700 text-paper hover:bg-sage-800 disabled:bg-sand-edge disabled:text-ink-muted",
  outline: "border border-ink/25 text-ink hover:bg-paper hover:border-ink/40 disabled:text-ink-muted disabled:border-sand-line",
  quiet: "text-ink-soft hover:text-ink underline-offset-4 hover:underline disabled:text-ink-muted",
};
const sizes = { md: "px-5 py-2.5 text-[15px]", sm: "px-3.5 py-1.5 text-sm" };

export function Button({
  variant = "primary", size = "md", className, ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: keyof typeof sizes }) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors disabled:cursor-not-allowed",
        variant !== "quiet" && sizes[size], variants[variant], className,
      )}
    />
  );
}

export function ButtonLink({
  href, variant = "primary", size = "md", className, children,
}: { href: string; variant?: Variant; size?: keyof typeof sizes; className?: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors",
        variant !== "quiet" && sizes[size], variants[variant], className,
      )}
    >
      {children}
    </Link>
  );
}

export function Chip({
  selected, onClick, children, disabled, className, title,
}: { selected?: boolean; onClick?: () => void; children: ReactNode; disabled?: boolean; className?: string; title?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-pressed={selected}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        selected ? "border-sage-700 bg-sage-700 text-paper" : "border-sand-line bg-paper text-ink-soft hover:border-sand-edge hover:text-ink",
        className,
      )}
    >
      {selected && <Check size={14} aria-hidden />}
      {children}
    </button>
  );
}

export function Meter({ label, value, note }: { label: string; value: number; note?: string }) {
  const tone = value >= 66 ? "bg-sage-600" : value >= 40 ? "bg-flame" : "bg-clay-500";
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-ink">{label}</span>
        <span className="text-ink-muted tabular-nums">{value >= 66 ? "Strong" : value >= 40 ? "Workable" : "Stretched"}</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sand-deep" role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
        <div className={cn("h-full rounded-full transition-all duration-700", tone)} style={{ width: `${Math.max(4, value)}%` }} />
      </div>
      {note && <p className="mt-1.5 text-[13px] leading-snug text-ink-muted">{note}</p>}
    </div>
  );
}

/** Honest labelling: where a result comes from rules and sample data rather than a model. */
export function PrototypeNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-start gap-2 rounded-xl bg-sage-100/80 px-3.5 py-2.5 text-[13px] leading-snug text-sage-800", className)}>
      <Info size={15} className="mt-[1px] shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

export function Disclosure({ title, children, defaultOpen = false, className }: { title: string; children: ReactNode; defaultOpen?: boolean; className?: string }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className={className}>
      <button
        type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 py-2 text-left text-[15px] font-medium text-ink"
      >
        {title}
        <ChevronDown size={18} className={cn("shrink-0 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && <div id={id} className="pb-2 text-[15px] text-ink-soft">{children}</div>}
    </div>
  );
}

export function Labelled({ label, hint, children, htmlFor }: { label: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-[15px] font-medium text-ink">{label}</label>
      {hint && <p className="mt-0.5 text-sm text-ink-muted">{hint}</p>}
      <div className="mt-2">{children}</div>
    </div>
  );
}

export function Slider({
  label, value, onChange, min, max, step = 1, format, left, right,
}: {
  label: string; value: number; onChange: (n: number) => void; min: number; max: number; step?: number;
  format?: (n: number) => string; left?: string; right?: string;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[15px] font-medium text-ink">{label}</label>
        {format && <span className="text-sm tabular-nums text-clay-700">{format(value)}</span>}
      </div>
      <input
        id={id} type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-sand-deep"
      />
      {(left || right) && (
        <div className="mt-1 flex justify-between text-xs text-ink-muted"><span>{left}</span><span>{right}</span></div>
      )}
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="surface-flat jaali relative overflow-hidden px-6 py-10 text-center sm:px-10">
      <div className="mx-auto max-w-md">
        <h2 className="t-sub">{title}</h2>
        <p className="mt-2 text-ink-soft">{body}</p>
        {action && <div className="mt-5 flex justify-center">{action}</div>}
      </div>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-sand-deep/70", className)} />;
}

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-5 w-1/2" />
      <Skeleton className="h-64 w-full" />
      <span className="sr-only">Loading your saved progress</span>
    </div>
  );
}

/** Holds a page until saved progress has been read from this browser. */
export function Ready({ children }: { children: ReactNode }) {
  const { ready } = useAro();
  return ready ? <>{children}</> : <PageSkeleton />;
}

export function PageHeader({
  title, deva, lead, children,
}: { title: string; deva?: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-8 sm:mb-10">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="t-title">{title}</h1>
        {deva && <span className="deva text-xl text-clay-600" aria-hidden>{deva}</span>}
      </div>
      {lead && <p className="t-lead mt-3">{lead}</p>}
      {children && <div className="mt-5 flex flex-wrap items-center gap-3">{children}</div>}
    </header>
  );
}

export function InlineError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl border border-clay-300 bg-clay-100/70 px-3.5 py-2.5 text-sm text-clay-800">
      <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/** A small count of diyas, lit or unlit. */
export function Tally({ total, used }: { total: number; used: number }) {
  return (
    <div className="flex flex-wrap items-center gap-1" role="img" aria-label={`${used} of ${total} used`}>
      {Array.from({ length: total }).map((_, i) => (
        <span key={i} className={cn("h-2.5 w-2.5 rounded-full transition-colors", i < used ? "bg-clay-500" : "bg-sand-line")} />
      ))}
    </div>
  );
}
