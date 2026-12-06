"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Deck } from "./Deck";
import { Chip } from "@/components/ui/ui";
import { StepFrame } from "@/components/ui/Steps";
import { useDraft, type ExperienceProps } from "@/lib/useDraft";
import { KNOT } from "@/lib/data/scenarios";
import type { KnotResult } from "@/lib/types";
import { cn } from "@/lib/utils";

const num = (id: string) => Number(id.slice(1));

interface Data {
  placement: Record<string, string>;
  coreId: string;
  custom: string;
  evidence: string[];
  links: [string, string][];
}

export default function Knot({ onComplete, onExit, total, kicker }: ExperienceProps<Omit<KnotResult, "reflection">>) {
  const { data, set, step, setStep } = useDraft<Data>("knot", () => ({ placement: {}, coreId: "", custom: "", evidence: [], links: [] }));
  const [pick, setPick] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const cards = KNOT.cards;
  const placed = Object.keys(data.placement).length;
  const frame = { total, kicker, onBack: step === 0 ? onExit : () => { setErr(""); setStep(step - 1); } };

  const finish = () => onComplete({
    placement: data.placement, coreId: data.coreId, coreCustom: data.coreId === "custom" ? data.custom.trim() : undefined,
    evidence: data.evidence, links: data.links,
  });

  if (step === 0) {
    return (
      <StepFrame {...frame} index={0} title={KNOT.title} hint="A founder asks for your help. Read the case, then you will sort the clues." onNext={() => setStep(1)} nextLabel="Show me the clues">
        <div className="rounded-3xl border border-clay-300 bg-clay-100/50 px-6 py-6">
          <p className="font-display text-[1.25rem] leading-snug">{KNOT.intro}</p>
        </div>
      </StepFrame>
    );
  }

  if (step === 1) {
    const all = placed === cards.length;
    return (
      <StepFrame {...frame} index={1} title="Where does each clue belong?" hint="Some matter, some are noise. Set aside what you think is noise."
        onNext={() => setStep(2)} nextDisabled={!all} nextLabel={all ? "Continue" : `${cards.length - placed} clues left`}>
        <Deck
          items={cards.map((c) => ({ id: c.id, text: c.text, tag: String(num(c.id)) }))}
          options={KNOT.buckets.map((b) => ({ id: b.id, label: b.label, hint: b.hint }))}
          value={data.placement} onChange={(n) => set({ placement: n })}
        />
      </StepFrame>
    );
  }

  if (step === 2) {
    return (
      <StepFrame {...frame} index={2} title="What is really going on?" hint="Pick the reading you would bet on."
        error={err}
        onNext={() => {
          if (!data.coreId) { setErr("Choose one, or write your own."); return; }
          if (data.coreId === "custom" && data.custom.trim().length < 8) { setErr("Write your reading in a sentence."); return; }
          setErr(""); setStep(3);
        }}>
        <div role="radiogroup" aria-label="Core problem" className="space-y-2">
          {[...KNOT.cores.map((c) => ({ id: c.id, text: c.text })), { id: "custom", text: "Something else. I will say it myself." }].map((c) => {
            const on = data.coreId === c.id;
            return (
              <button key={c.id} type="button" role="radio" aria-checked={on} onClick={() => set({ coreId: c.id })}
                className={cn("flex w-full items-start gap-3 rounded-2xl border px-4 py-3.5 text-left transition-colors", on ? "border-sage-700 bg-sage-100" : "border-sand-line bg-paper hover:border-sand-edge")}>
                <span className={cn("mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2", on ? "border-sage-700" : "border-sand-edge")}>{on && <span className="h-2.5 w-2.5 rounded-full bg-sage-700" />}</span>
                <span className="text-[16px] leading-snug">{c.text}</span>
              </button>
            );
          })}
        </div>
        {data.coreId === "custom" && (
          <textarea autoFocus rows={3} className="field mt-3" aria-label="Your own reading" placeholder="In your own words…" value={data.custom} onChange={(e) => set({ custom: e.target.value })} />
        )}
      </StepFrame>
    );
  }

  if (step === 3) {
    return (
      <StepFrame {...frame} index={3} title="Which clues back you up?" hint={`Pin up to ${KNOT.maxEvidence}. ${data.evidence.length} pinned.`} onNext={() => setStep(4)}>
        <div className="space-y-2">
          {cards.filter((c) => data.placement[c.id] !== "noise").concat(cards.filter((c) => data.placement[c.id] === "noise")).map((c) => {
            const on = data.evidence.includes(c.id);
            const full = !on && data.evidence.length >= KNOT.maxEvidence;
            return (
              <button key={c.id} type="button" aria-pressed={on} disabled={full}
                onClick={() => set((d) => ({ evidence: on ? d.evidence.filter((x) => x !== c.id) : [...d.evidence, c.id] }))}
                className={cn("flex w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left text-[15px] leading-snug transition-colors disabled:opacity-40",
                  on ? "border-clay-500 bg-clay-100/70" : "border-sand-line bg-paper hover:border-sand-edge",
                  data.placement[c.id] === "noise" && !on && "text-ink-muted")}>
                <span className={cn("mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs tabular-nums", on ? "bg-clay-500 text-paper" : "bg-sand-deep")}>{num(c.id)}</span>
                <span>{c.text}</span>
              </button>
            );
          })}
        </div>
      </StepFrame>
    );
  }

  // Step 4: connect, optional.
  const choose = (id: string) => {
    if (pick === null) { setPick(id); return; }
    if (pick === id) { setPick(null); return; }
    const exists = data.links.some(([a, b]) => (a === pick && b === id) || (a === id && b === pick));
    if (exists) { setPick(null); return; }
    if (data.links.length >= KNOT.maxLinks) { setErr(`Up to ${KNOT.maxLinks} lines. Remove one to add another.`); setPick(null); return; }
    setErr(""); set((d) => ({ links: [...d.links, [pick, id]] })); setPick(null);
  };
  const R = 128, C = 160;
  const pos = (i: number) => { const a = (i / cards.length) * Math.PI * 2 - Math.PI / 2; return { x: C + Math.cos(a) * R, y: C + Math.sin(a) * R }; };
  const idx = (id: string) => cards.findIndex((c) => c.id === id);
  const picked = pick ? cards.find((c) => c.id === pick) : null;

  return (
    <StepFrame {...frame} index={4} wide title="Which clues push on each other?" hint={`Tap two numbers to draw a line. Up to ${KNOT.maxLinks}.`}
      error={err} onNext={finish} nextLabel="Finish" onSkip={data.links.length ? undefined : finish} skipLabel="Skip this part">
      <div className="grid items-start gap-6 md:grid-cols-[20rem_1fr]">
        <svg viewBox="0 0 320 320" className="mx-auto h-auto w-full max-w-[20rem]" role="group" aria-label="Web of clues">
          {data.links.map(([a, b], i) => { const pa = pos(idx(a)), pb = pos(idx(b)); return <line key={i} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke="#B65F3C" strokeWidth="2" strokeLinecap="round" />; })}
          {cards.map((c, i) => {
            const p = pos(i);
            const sel = pick === c.id;
            const aside = data.placement[c.id] === "noise";
            const linked = data.links.some(([a, b]) => a === c.id || b === c.id);
            return (
              <g key={c.id} onClick={() => choose(c.id)} style={{ cursor: "pointer" }} role="button" tabIndex={0} aria-label={`Clue ${num(c.id)}: ${c.text}`} aria-pressed={sel}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(c.id); } }}>
                <circle cx={p.x} cy={p.y} r="18" fill={sel ? "#B65F3C" : linked ? "#C6D0B6" : aside ? "#E2D6BD" : "#F6F0E3"} stroke={sel ? "#7C3B24" : "#637552"} strokeWidth={sel ? 2.4 : 1.4} strokeDasharray={aside && !linked ? "3 3" : undefined} />
                <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize="13" fill={sel ? "#F6F0E3" : "#2A2622"} style={{ pointerEvents: "none" }}>{num(c.id)}</text>
              </g>
            );
          })}
        </svg>
        <div className="space-y-4">
          <div className="min-h-[5.5rem] rounded-2xl border border-sand-line bg-paper px-4 py-3 text-[15px]">
            {picked ? (
              <><p className="text-sm text-ink-muted">Clue {num(picked.id)}. Now tap the one it pushes on.</p><p className="mt-1 leading-snug">{picked.text}</p></>
            ) : <p className="text-ink-muted">Tap a number to read the clue.</p>}
          </div>
          {data.links.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {data.links.map(([a, b], i) => (
                <span key={i} className="inline-flex items-center gap-2 rounded-full border border-clay-300 bg-clay-100/70 py-1 pl-3.5 pr-1.5 text-sm">
                  {num(a)} and {num(b)}
                  <button type="button" onClick={() => set((d) => ({ links: d.links.filter((_, j) => j !== i) }))} aria-label={`Remove the line between ${num(a)} and ${num(b)}`} className="grid h-6 w-6 place-items-center rounded-full hover:bg-clay-200"><X size={13} /></button>
                </span>
              ))}
            </div>
          )}
          <details className="text-sm text-ink-muted">
            <summary className="cursor-pointer hover:text-ink">See all clues</summary>
            <ul className="mt-2 space-y-1.5">
              {cards.map((c) => (
                <li key={c.id}><Chip selected={pick === c.id} onClick={() => choose(c.id)} className="!whitespace-normal text-left"><span className="tabular-nums">{num(c.id)}</span> {c.text}</Chip></li>
              ))}
            </ul>
          </details>
        </div>
      </div>
    </StepFrame>
  );
}
