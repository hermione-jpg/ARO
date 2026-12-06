"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { StepFrame } from "@/components/ui/Steps";
import { useDraft, type ExperienceProps } from "@/lib/useDraft";
import { Diya } from "@/components/brand/Marks";
import { BAZAAR, type Priority } from "@/lib/data/scenarios";
import type { BazaarResult } from "@/lib/types";
import { cn, sum } from "@/lib/utils";

type Twist = (typeof BAZAAR.twists)[number];

function Row({ p, value, onChange, canAdd, cap }: { p: Priority; value: number; onChange: (n: number) => void; canAdd: boolean; cap: number }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3.5">
      <div className="min-w-[11rem] flex-1">
        <p className="font-display text-[1.12rem] leading-tight">{p.label}</p>
        <p className="text-sm text-ink-muted">{p.hint}</p>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" aria-label={`Take a diya off ${p.label}`} disabled={value === 0} onClick={() => onChange(value - 1)}
          className="grid h-8 w-8 place-items-center rounded-full border border-sand-edge text-ink-soft transition-colors hover:bg-sand disabled:opacity-30"><Minus size={15} /></button>
        <div className="flex w-[6.2rem] items-center gap-0.5" aria-hidden>
          {Array.from({ length: cap }).map((_, i) => <Diya key={i} lit={i < value} size={i < value ? 24 : 15} className={cn(i >= value && "opacity-60")} />)}
        </div>
        <button type="button" aria-label={`Put a diya on ${p.label}`} disabled={!canAdd || value >= cap} onClick={() => onChange(value + 1)}
          className="grid h-8 w-8 place-items-center rounded-full border border-sand-edge text-ink-soft transition-colors hover:bg-sand disabled:opacity-30"><Plus size={15} /></button>
        <span className="w-4 text-right text-sm tabular-nums text-ink-soft" aria-label={`${value} on ${p.label}`}>{value}</span>
      </div>
    </div>
  );
}

export default function Bazaar({ onComplete, onExit, total, kicker }: ExperienceProps<Omit<BazaarResult, "reflection">>) {
  const { data, set, step, setStep } = useDraft<{ first: Record<string, number>; second: Record<string, number>; twistId: string }>(
    "bazaar", () => ({ first: {}, second: {}, twistId: "" }),
  );
  const [err, setErr] = useState("");
  const twist: Twist | undefined = BAZAAR.twists.find((t) => t.id === data.twistId);
  const used1 = sum(Object.values(data.first));
  const budget2 = twist ? BAZAAR.total - twist.lose : BAZAAR.total;
  const used2 = sum(Object.values(data.second));
  const rows: Priority[] = twist && "add" in twist && twist.add ? [...BAZAAR.priorities, twist.add] : BAZAAR.priorities;
  const frame = { total, kicker, error: err, onBack: step === 0 ? onExit : () => { setErr(""); setStep(step - 1); } };

  const beginWeek = () => {
    // The twist is drawn once and kept in the draft, so leaving and coming back does not reroll it.
    const t = twist ?? BAZAAR.twists[Math.floor(Math.random() * BAZAAR.twists.length)];
    set({ twistId: t.id, second: { ...data.first } });
    setErr(""); setStep(1);
  };

  const finish = () => {
    if (used2 !== budget2) {
      setErr(used2 > budget2 ? `Take ${used2 - budget2} off first.` : `Place ${budget2 - used2} more.`);
      return;
    }
    onComplete({ first: data.first, twistId: twist!.id, second: data.second });
  };

  if (step === 1 && twist) {
    return (
      <StepFrame {...frame} index={1} kicker="Wednesday" title="Something changes." onNext={() => setStep(2)} nextLabel="Re-plan the week">
        <p className="rounded-3xl border border-clay-300 bg-clay-100/60 px-6 py-6 font-display text-[1.35rem] leading-snug">{twist.text}</p>
        <p className="mt-5 text-ink-soft">You now have {budget2} diyas. Your plan is still on the table.</p>
      </StepFrame>
    );
  }

  const isFirst = step === 0 || !twist;
  const remaining = isFirst ? BAZAAR.total - used1 : budget2 - used2;
  const budget = isFirst ? BAZAAR.total : budget2;

  return (
    <StepFrame {...frame} index={isFirst ? 0 : 2}
      title={isFirst ? "Plan your week." : "Re-plan the week."}
      hint={isFirst ? "Your pilot is in two weeks. Each diya is half a day. At most four on one thing." : "Take away what you must, move what you choose."}
      why={isFirst ? "There is no right answer. What you protect when the week shrinks says more than what you plan." : undefined}
      onNext={isFirst ? beginWeek : finish} nextDisabled={isFirst && remaining !== 0}
      nextLabel={isFirst ? (remaining === 0 ? "Begin the week" : `${remaining} diyas left`) : "Lock in the week"}>
      <div className="sticky top-[3.4rem] z-20 -mx-2 mb-2 flex items-center justify-between gap-4 rounded-2xl border border-sand-line bg-paper/95 px-4 py-3 shadow-soft backdrop-blur lg:top-3">
        <div className="flex flex-wrap items-center gap-1" aria-hidden>
          {Array.from({ length: budget }).map((_, i) => <Diya key={i} size={20} lit={i < remaining} className={cn(i >= remaining && "opacity-40")} />)}
        </div>
        <p className="shrink-0 text-sm text-ink-soft" role="status">
          {remaining === 0 ? (isFirst ? "All placed" : "Fits the new week") : remaining > 0 ? `${remaining} left` : `${-remaining} too many`}
        </p>
      </div>
      <div className="divide-y divide-sand-line/70">
        {rows.map((p) => {
          const v = isFirst ? data.first[p.id] ?? 0 : data.second[p.id] ?? 0;
          const setV = (n: number) => set((d) => (isFirst ? { first: { ...d.first, [p.id]: n } } : { second: { ...d.second, [p.id]: n } }));
          const isNew = !isFirst && twist && "add" in twist && twist.add?.id === p.id;
          return (
            <div key={p.id} className={cn(isNew && "rounded-xl bg-clay-100/50 px-3")}>
              <Row p={p} value={v} onChange={setV} canAdd={remaining > 0} cap={BAZAAR.cap} />
            </div>
          );
        })}
      </div>
    </StepFrame>
  );
}
