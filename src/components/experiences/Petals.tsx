"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/ui";
import { StepFrame } from "@/components/ui/Steps";
import { useDraft, type ExperienceProps } from "@/lib/useDraft";
import { Diya, Lotus } from "@/components/brand/Marks";
import { DRIVES } from "@/lib/data/content";
import type { DriveId, PetalsResult } from "@/lib/types";
import { shuffled, sum } from "@/lib/utils";

const FLAMES = 5;
const AWAY = 2;
type Stage = "open" | "flames" | "away";

const STAGES: Stage[] = ["open", "flames", "away"];
const STAGE_COPY: Record<Stage, { h: string; p: string }> = {
  open: { h: "Open all eight petals.", p: "Each holds a moment from a founder's life. Tap one to read it." },
  flames: { h: `Light ${FLAMES} flames.`, p: "On the moments you would walk toward. Up to two on one petal." },
  away: { h: `Step away from ${AWAY}.`, p: "The moments you would most want to avoid." },
};

export default function Petals({ onComplete, onExit, total, kicker }: ExperienceProps<Omit<PetalsResult, "reflection">>) {
  const { data, set, step, setStep } = useDraft<{ order: DriveId[]; opened: DriveId[]; toward: Record<DriveId, number>; away: DriveId[] }>("petals", () => ({
    order: shuffled(DRIVES.map((d) => d.id), Math.random),
    opened: [],
    toward: Object.fromEntries(DRIVES.map((d) => [d.id, 0])) as Record<DriveId, number>,
    away: [],
  }));
  const { order, toward, away } = data;
  const opened = new Set(data.opened);
  const stage = STAGES[Math.min(step, 2)];
  const [active, setActive] = useState<DriveId | null>(null);
  const [err, setErr] = useState("");

  const used = sum(Object.values(toward));
  const lotusState = Object.fromEntries(
    DRIVES.map((d) => [d.id, { toward: toward[d.id], away: away.includes(d.id), opened: opened.has(d.id) }]),
  ) as Record<DriveId, { toward: number; away: boolean; opened: boolean }>;

  const pick = (id: DriveId) => { if (!opened.has(id)) set((d) => ({ opened: [...d.opened, id] })); setActive(id); setErr(""); };
  const drive = active ? DRIVES.find((d) => d.id === active)! : null;

  const next = () => {
    setErr("");
    if (stage === "open") {
      if (opened.size < DRIVES.length) { setErr(`${DRIVES.length - opened.size} petals are still closed.`); return; }
      setStep(1); setActive(null); return;
    }
    if (stage === "flames") {
      if (used !== FLAMES) { setErr(`Light exactly ${FLAMES}. You have lit ${used}.`); return; }
      setStep(2); setActive(null); return;
    }
    if (away.length !== AWAY) { setErr(`Choose ${AWAY}. You have chosen ${away.length}.`); return; }
    onComplete({ toward, away });
  };

  const setFlame = (id: DriveId, n: number) => set((d) => ({ toward: { ...d.toward, [id]: n } }));
  const toggleAway = (id: DriveId) => set((d) => ({ away: d.away.includes(id) ? d.away.filter((a) => a !== id) : d.away.length < AWAY ? [...d.away, id] : d.away }));

  return (
    <StepFrame total={total} kicker={kicker} index={step} wide title={STAGE_COPY[stage].h} hint={STAGE_COPY[stage].p} error={err}
      why={stage === "open" ? "The eight moments come from Octalysis, Yu-kai Chou's framework for what moves people. It is a mirror here, not a test." : undefined}
      onBack={step === 0 ? onExit : () => { setErr(""); setStep(step - 1); setActive(null); }}
      onNext={next} nextLabel={stage === "away" ? "Finish" : "Continue"}>
      <div className="grid items-start gap-8 md:grid-cols-[minmax(0,22rem)_1fr]">
        <div>
          <Lotus state={lotusState} order={order} activeId={active} onPick={pick} className="mx-auto h-auto w-full max-w-[22rem]" />
          <div className="mt-3 flex items-center justify-center gap-4 text-sm text-ink-soft" role="status">
            <span>{opened.size} of 8 opened</span>
            {stage !== "open" && <span className="flex items-center gap-1"><Diya size={16} /> {FLAMES - used} flames left</span>}
            {stage === "away" && <span>{AWAY - away.length} to choose</span>}
          </div>
        </div>

        <div className="min-h-[14rem]">
          {!drive ? (
            <div className="jaali grid h-full min-h-[14rem] place-items-center rounded-2xl border border-dashed border-sand-edge px-6 text-center text-ink-muted">
              {stage === "open" ? "Tap a petal to read the moment inside." : "Tap a petal to place a flame or step away."}
            </div>
          ) : (
            <div className="surface px-6 py-6">
              <p className="font-display text-[1.3rem] leading-snug">{drive.moment}</p>
              {stage === "flames" && (
                <div className="mt-6 flex items-center gap-3">
                  <button type="button" aria-label="Take a flame back" disabled={toward[drive.id] === 0} onClick={() => setFlame(drive.id, toward[drive.id] - 1)}
                    className="grid h-9 w-9 place-items-center rounded-full border border-sand-edge text-ink-soft hover:bg-sand disabled:opacity-30"><Minus size={16} /></button>
                  <div className="flex w-20 items-center justify-center gap-1" aria-hidden>
                    {[0, 1].map((i) => <Diya key={i} lit={i < toward[drive.id]} size={30} className={i >= toward[drive.id] ? "opacity-50" : ""} flicker={i < toward[drive.id]} />)}
                  </div>
                  <button type="button" aria-label="Light a flame here" disabled={toward[drive.id] >= 2 || used >= FLAMES} onClick={() => setFlame(drive.id, toward[drive.id] + 1)}
                    className="grid h-9 w-9 place-items-center rounded-full border border-sand-edge text-ink-soft hover:bg-sand disabled:opacity-30"><Plus size={16} /></button>
                  <span className="text-sm text-ink-muted">{toward[drive.id]} here</span>
                </div>
              )}
              {stage === "away" && (
                <div className="mt-6">
                  <Button
                    variant={away.includes(drive.id) ? "primary" : "outline"} size="sm"
                    disabled={toward[drive.id] > 0 || (!away.includes(drive.id) && away.length >= AWAY)}
                    onClick={() => toggleAway(drive.id)}
                  >
                    {away.includes(drive.id) ? "Stepping away from this" : "Step away from this"}
                  </Button>
                  {toward[drive.id] > 0 && <p className="mt-2 text-sm text-ink-muted">You lit a flame here, so it cannot be one you avoid.</p>}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

    </StepFrame>
  );
}
