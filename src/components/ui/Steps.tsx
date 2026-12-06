"use client";

import { useState, type ReactNode } from "react";
import { ArrowLeft, CircleHelp } from "lucide-react";
import { Button, InlineError } from "./ui";
import { cn } from "@/lib/utils";

/** A thin segmented bar with "2 of 5". Tells you where you are without a list of every step. */
export function StepProgress({ index, total, className }: { index: number; total: number; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="flex flex-1 gap-1.5" aria-hidden>
        {Array.from({ length: total }).map((_, i) => (
          <span key={i} className={cn("h-1.5 flex-1 rounded-full transition-colors duration-500", i < index ? "bg-sage-600" : i === index ? "bg-clay-500" : "bg-sand-line")} />
        ))}
      </div>
      <span className="shrink-0 text-[13px] tabular-nums text-ink-muted">{index + 1} of {total}</span>
    </div>
  );
}

/** "Why this?" folded away, so the screen stays about the task. */
export function WhyThis({ children, label = "Why this?" }: { children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex items-center gap-1.5 text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline">
        <CircleHelp size={14} aria-hidden /> {label}
      </button>
      {open && <div className="animate-settle mt-2 max-w-xl rounded-xl bg-paper/80 px-4 py-3 text-[14px] leading-relaxed text-ink-soft">{children}</div>}
    </div>
  );
}

export interface StepFrameProps {
  index: number;
  total: number;
  title: ReactNode;
  hint?: ReactNode;
  why?: ReactNode;
  children?: ReactNode;
  error?: string;
  onBack?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  onSkip?: () => void;
  skipLabel?: string;
  wide?: boolean;
  /** Small text above the title, such as the experience name. */
  kicker?: ReactNode;
}

/** One task per screen: where you are, one short ask, the thing to do, and one clear way on. */
export function StepFrame({
  index, total, title, hint, why, children, error, onBack, onNext, nextLabel = "Continue", nextDisabled, onSkip, skipLabel = "Skip", wide, kicker,
}: StepFrameProps) {
  return (
    <div className={cn("mx-auto", wide ? "max-w-4xl" : "max-w-2xl")}>
      <StepProgress index={index} total={total} className="mb-8" />
      <div key={index} className="animate-settle">
        {kicker && <p className="t-quiet mb-2">{kicker}</p>}
        <h1 className="t-title">{title}</h1>
        {hint && <p className="t-lead mt-2">{hint}</p>}
        {why && <div className="mt-3"><WhyThis>{why}</WhyThis></div>}
        {children && <div className="mt-7">{children}</div>}
      </div>
      {error && <div className="mt-5"><InlineError>{error}</InlineError></div>}
      {(onBack || onNext || onSkip) && (
        <div className="mt-9 flex items-center justify-between gap-3">
          <Button variant="quiet" onClick={onBack} className={cn(!onBack && "invisible")}>
            <ArrowLeft size={16} aria-hidden /> Back
          </Button>
          <div className="flex items-center gap-4">
            {onSkip && <Button variant="quiet" onClick={onSkip}>{skipLabel}</Button>}
            {onNext && <Button onClick={onNext} disabled={nextDisabled}>{nextLabel}</Button>}
          </div>
        </div>
      )}
    </div>
  );
}
