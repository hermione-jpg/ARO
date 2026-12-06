"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Send, X } from "lucide-react";
import { useAro } from "@/lib/store";
import { rulesProvider, stageOf, STAGE_NAME, suggestedPrompts, type CompanionProvider } from "@/lib/engine/companion";
import { cn, uid } from "@/lib/utils";
import { PrototypeNote } from "@/components/ui/ui";

// Swap this for an LLM-backed provider later. The context passed in is already everything it needs.
const provider: CompanionProvider = rulesProvider;

export function Saathi({ open, onClose }: { open: boolean; onClose: () => void }) {
  const path = usePathname();
  const { state, derived, update } = useAro();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const ctx = { path, state, derived };
  const stage = stageOf(path);
  const prompts = suggestedPrompts(ctx);

  useEffect(() => { if (open) { inputRef.current?.focus(); } }, [open]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [state.companion.length, open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    setText(""); setFailed(false); setBusy(true);
    update((s) => ({ ...s, companion: [...s.companion, { id: uid("m"), from: "you" as const, text: question }].slice(-30) }));
    try {
      const reply = await provider.answer(question, ctx);
      update((s) => ({ ...s, companion: [...s.companion, { id: uid("m"), from: "saathi" as const, text: reply }].slice(-30) }));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div
        className={cn("no-print fixed inset-0 z-40 bg-ink/25 transition-opacity lg:bg-transparent", open ? "opacity-100" : "pointer-events-none opacity-0")}
        onClick={onClose} aria-hidden
      />
      <aside
        role="dialog" aria-label="Saathi, your companion" inert={!open}
        className={cn(
          "no-print fixed z-50 flex flex-col border-sand-line bg-paper shadow-lift transition-transform duration-300",
          "inset-x-0 bottom-0 h-[82dvh] rounded-t-3xl border-t",
          "lg:inset-y-0 lg:left-auto lg:right-0 lg:h-dvh lg:w-[26rem] lg:rounded-none lg:border-l lg:border-t-0",
          open ? "translate-y-0 lg:translate-x-0" : "translate-y-full lg:translate-x-full lg:translate-y-0",
        )}
      >
        <header className="flex items-start justify-between gap-3 border-b border-sand-line/70 px-5 py-4">
          <div>
            <div className="flex items-baseline gap-2">
              <h2 className="text-xl">Saathi</h2>
              <span className="deva text-clay-600" aria-hidden>साथी</span>
            </div>
            <p className="mt-0.5 text-sm text-ink-muted">You are on {STAGE_NAME[stage]}.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close Saathi" className="rounded-full p-1.5 text-ink-muted hover:bg-sand hover:text-ink">
            <X size={18} />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4" aria-live="polite">
          <PrototypeNote>
            Rules and your saved answers. Not an AI model yet.
          </PrototypeNote>
          {state.companion.length === 0 && (
            <p className="text-[15px] text-ink-soft">
              Ask me why something was read the way it was, what a term means, or what is still unknown. I only know what is on your screen and in your saved answers.
            </p>
          )}
          {state.companion.map((m) => (
            <div key={m.id} className={cn("max-w-[92%] rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed", m.from === "you" ? "ml-auto bg-sage-700 text-paper" : "bg-sand text-ink")}>
              {m.text}
            </div>
          ))}
          {failed && <p role="alert" className="rounded-xl bg-clay-100 px-3.5 py-2.5 text-sm text-clay-800">Saathi could not answer that. Try rephrasing, or pick one of the suggestions.</p>}
          <div ref={endRef} />
        </div>

        <div className="border-t border-sand-line/70 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <div className="no-scrollbar -mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
            {prompts.map((p) => (
              <button key={p} type="button" onClick={() => ask(p)} disabled={busy}
                className="shrink-0 rounded-full border border-sand-line bg-sand/60 px-3.5 py-1.5 text-[13px] text-ink-soft transition-colors hover:border-sage-600/50 hover:text-ink disabled:opacity-50">
                {p}
              </button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="flex items-center gap-2">
            <input
              ref={inputRef} type="text" value={text} onChange={(e) => setText(e.target.value)}
              placeholder="Ask about what you see" aria-label="Ask Saathi" className="field !py-2.5"
            />
            <button type="submit" disabled={!text.trim() || busy} aria-label="Send"
              className="rounded-full bg-clay-600 p-2.5 text-paper transition-colors hover:bg-clay-700 disabled:bg-sand-edge">
              <Send size={16} />
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
