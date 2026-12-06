"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DeckItem { id: string; text: string; sub?: string; tag?: string }
export interface DeckOption { id: string; label: string; hint?: string }
export interface DeckSuggestion { option?: string; note: string }

interface Props {
  items: DeckItem[];
  options: DeckOption[];
  value: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
  /** A hint for one card, such as what the founder's own assistant said. Never applied without a tap. */
  suggest?: (id: string) => DeckSuggestion | undefined;
  /** Label for leaving a card unplaced, if allowed. */
  skipLabel?: string;
  optionCols?: string;
}

/**
 * One card at a time. Tap where it belongs (or press 1 to 4). Much lighter than a board of every card at once,
 * and it works the same with a mouse, a thumb or a keyboard.
 */
export function Deck({ items, options, value, onChange, suggest, skipLabel, optionCols = "grid-cols-2" }: Props) {
  const firstOpen = () => {
    const i = items.findIndex((it) => !value[it.id]);
    return i === -1 ? items.length : i;
  };
  const [pos, setPosState] = useState(firstOpen);
  // Refs keep fast taps and key presses from acting on a stale card before React re-renders.
  const posRef = useRef(pos);
  const valueRef = useRef(value);
  valueRef.current = value;
  const setPos = (n: number) => { posRef.current = n; setPosState(n); };
  const done = pos >= items.length;
  const item = items[pos];
  const sug = item && suggest ? suggest(item.id) : undefined;

  const place = (opt: string | null) => {
    const cur = items[posRef.current];
    if (!cur) return;
    const next = { ...valueRef.current };
    if (opt) next[cur.id] = opt; else delete next[cur.id];
    valueRef.current = next;
    onChange(next);
    // Move to the next card still waiting, so cards placed earlier (or from suggestions) are not asked twice.
    const after = items.findIndex((it, i) => i > posRef.current && !next[it.id]);
    setPos(after === -1 ? items.length : after);
  };

  useEffect(() => {
    if (done) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      const n = Number(e.key);
      if (n >= 1 && n <= options.length) { e.preventDefault(); place(options[n - 1].id); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (done) {
    const unplaced = items.filter((i) => !value[i.id]);
    return (
      <div className="animate-settle space-y-4">
        <div className={cn("grid gap-3", options.length > 2 ? "sm:grid-cols-2" : "")}>
          {options.map((o) => {
            const inIt = items.filter((i) => value[i.id] === o.id);
            return (
              <div key={o.id} className="rounded-2xl border border-sand-line bg-paper/70 px-4 py-3">
                <p className="flex items-baseline justify-between gap-2"><span className="font-display text-[1.05rem]">{o.label}</span><span className="text-sm tabular-nums text-ink-muted">{inIt.length}</span></p>
                {inIt.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {inIt.map((i) => (
                      <button key={i.id} type="button" onClick={() => setPos(items.indexOf(i))} title="Change"
                        className="rounded-full border border-sand-line bg-sand/50 px-2.5 py-1 text-left text-[13px] leading-snug text-ink-soft hover:border-sage-600">
                        {i.tag ? `${i.tag}. ` : ""}{i.text.length > 48 ? `${i.text.slice(0, 46)}…` : i.text}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {unplaced.length > 0 && (
          <p className="text-sm text-ink-muted">
            Left out: {unplaced.map((i, k) => (
              <button key={i.id} type="button" onClick={() => setPos(items.indexOf(i))} className="underline underline-offset-4 hover:text-ink">{k ? ", " : ""}{i.text.length > 30 ? `${i.text.slice(0, 28)}…` : i.text}</button>
            ))}
          </p>
        )}
        <p className="text-sm text-ink-muted">Tap any card to change where it went.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between text-sm text-ink-muted">
        <span className="tabular-nums">Card {pos + 1} of {items.length}</span>
        {pos > 0 && (
          <button type="button" onClick={() => setPos(pos - 1)} className="inline-flex items-center gap-1 hover:text-ink"><Undo2 size={14} aria-hidden /> Previous card</button>
        )}
      </div>

      <div className="relative">
        {/* the stack behind, for a sense of how many are left */}
        {items.length - pos > 2 && <div aria-hidden className="absolute inset-x-4 -bottom-2 h-full rounded-3xl border border-sand-line bg-paper/50" />}
        {items.length - pos > 1 && <div aria-hidden className="absolute inset-x-2 -bottom-1 h-full rounded-3xl border border-sand-line bg-paper/80" />}
        <div key={item.id} className="animate-settle relative rounded-3xl border border-sand-line bg-paper px-6 py-7 shadow-soft sm:px-8" aria-live="polite">
          {item.tag && <span className="mb-2 inline-grid h-6 min-w-6 place-items-center rounded-full bg-sand-deep px-1.5 text-xs tabular-nums">{item.tag}</span>}
          <p className="font-display text-[1.45rem] leading-snug">{item.text}</p>
          {item.sub && <p className="mt-2 text-[15px] text-ink-muted">{item.sub}</p>}
          {sug && (
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-sage-100 px-3 py-1 text-[13px] text-sage-800">
              <Sparkles size={13} aria-hidden /> {sug.note}
            </p>
          )}
        </div>
      </div>

      <div className={cn("mt-6 grid gap-2", optionCols)} role="group" aria-label="Where does it belong">
        {options.map((o, i) => {
          const current = value[item.id] === o.id;
          const suggested = sug?.option === o.id;
          return (
            <button key={o.id} type="button" onClick={() => place(o.id)}
              className={cn(
                "group rounded-2xl border px-4 py-3 text-left transition-all active:scale-[0.98]",
                current ? "border-sage-700 bg-sage-100" : suggested ? "border-sage-600 bg-paper ring-2 ring-sage-200" : "border-sand-line bg-paper hover:border-sand-edge hover:shadow-soft",
              )}>
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-[15.5px] font-medium leading-tight">{o.label}</span>
                <kbd className="hidden rounded border border-sand-line px-1.5 text-[11px] text-ink-muted sm:inline">{i + 1}</kbd>
              </span>
              {o.hint && <span className="mt-0.5 block text-[13px] leading-snug text-ink-muted">{o.hint}</span>}
            </button>
          );
        })}
      </div>
      {skipLabel && (
        <div className="mt-3 text-center">
          <button type="button" onClick={() => place(null)} className="text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline">{skipLabel}</button>
        </div>
      )}
    </div>
  );
}
