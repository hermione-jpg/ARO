"use client";

import { useState } from "react";
import { Copy, ExternalLink, Sparkles } from "lucide-react";
import { useAro } from "@/lib/store";
import { takeFurther, type PromptStage } from "@/lib/engine/prompts";
import { ASSISTANTS, assistantUrl } from "@/lib/engine/context";
import { cn } from "@/lib/utils";

/** Ready-made prompts to take a step further in the founder's own ChatGPT or Claude. */
export function TakeFurther({ stage, className }: { stage: PromptStage; className?: string }) {
  const { state, derived } = useAro();
  const cards = takeFurther(stage, state, derived);
  const [copied, setCopied] = useState<string | null>(null);
  const [peek, setPeek] = useState<string | null>(null);
  if (!cards.length) return null;

  const copy = async (id: string, text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(id); setTimeout(() => setCopied(null), 2000); }
    catch { setPeek(id); }
  };

  return (
    <section className={cn("no-print", className)} aria-labelledby={`tf-${stage}`}>
      <div className="mb-3 flex items-center gap-2">
        <Sparkles size={16} className="text-clay-600" aria-hidden />
        <h2 id={`tf-${stage}`} className="text-[1.15rem]">Take it further with your own assistant</h2>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {cards.map((c) => (
          <div key={c.id} className="flex flex-col rounded-2xl border border-sand-line bg-paper px-4 py-4">
            <p className="font-display text-[1.1rem] leading-snug">{c.title}</p>
            <p className="mt-1 flex-1 text-sm text-ink-muted">{c.line}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {ASSISTANTS.map((a) => (
                <a key={a.id} href={assistantUrl(a.id, c.prompt)} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 px-3 py-1.5 text-[13px] font-medium text-ink hover:border-ink/40 hover:bg-sand/50">
                  {a.name} <ExternalLink size={12} aria-hidden />
                </a>
              ))}
              <button type="button" onClick={() => copy(c.id, c.prompt)} className="inline-flex items-center gap-1.5 px-1 text-[13px] text-ink-muted hover:text-ink">
                <Copy size={12} aria-hidden /> {copied === c.id ? "Copied" : "Copy"}
              </button>
              <button type="button" onClick={() => setPeek(peek === c.id ? null : c.id)} className="px-1 text-[13px] text-ink-muted underline-offset-4 hover:text-ink hover:underline">
                {peek === c.id ? "Hide" : "See prompt"}
              </button>
            </div>
            {peek === c.id && <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap rounded-xl bg-sand/60 p-3 text-[12px] leading-relaxed text-ink-soft">{c.prompt}</pre>}
          </div>
        ))}
      </div>
      <p className="mt-2 text-[13px] text-ink-muted">Opens in a new tab with only what you entered here. Each prompt asks your assistant not to make up facts.</p>
    </section>
  );
}
