"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Clock, PenLine } from "lucide-react";
import { Button, ButtonLink, PrototypeNote } from "@/components/ui/ui";
import { StepFrame, WhyThis } from "@/components/ui/Steps";
import { Diya, Lotus } from "@/components/brand/Marks";
import { useAro } from "@/lib/store";
import { DRIVES, EXPERIENCE_BY_ID, EXPERIENCES, RASAS, skillLabel } from "@/lib/data/content";
import { EVIDENCE_LABEL, driveSignals } from "@/lib/engine/evidence";
import { EXPERIENCE_ORDER } from "@/lib/engine/journey";
import type { DriveId, ExperienceId, Experiences, Reflection } from "@/lib/types";
import { cn, joinList } from "@/lib/utils";
import Hands from "./Hands";
import Bazaar from "./Bazaar";
import Knot from "./Knot";
import Loom from "./Loom";
import Petals from "./Petals";

type Phase = "intro" | "play" | "reflect" | "reveal";

export function Runner({ id }: { id: ExperienceId }) {
  const meta = EXPERIENCE_BY_ID[id];
  const { state, saveExperience, clearDraft } = useAro();
  const saved = state.experiences[id];
  const draft = state.drafts[id];
  const [resumed] = useState(() => !!state.drafts[id] && !saved);
  const [phase, setPhase] = useState<Phase>(saved ? "reveal" : draft ? "play" : "intro");
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [sealed, setSealed] = useState(false);
  const [run, setRun] = useState(0);
  const total = meta.steps + 1;

  const top = () => window.scrollTo({ top: 0, behavior: "smooth" });
  const finishPlay = (r: Record<string, unknown>) => { setResult(r); setPhase("reflect"); top(); };
  const finishReflect = (reflection: Reflection) => {
    saveExperience(id, { ...(result as object), reflection } as NonNullable<Experiences[typeof id]>);
    setSealed(true);
    setPhase("reveal");
    top();
  };
  const startOver = () => { clearDraft(id); setRun((n) => n + 1); setPhase("play"); };

  if (phase === "intro") {
    return (
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"><ArrowLeft size={15} aria-hidden /> My Journey</Link>
        <div className="mt-8 flex flex-wrap items-baseline gap-x-4">
          <h1 className="t-display">{meta.title}</h1>
          <span className="deva text-2xl text-clay-600" aria-hidden>{meta.deva}</span>
        </div>
        <p className="t-lead mt-4">{meta.line}</p>
        <p className="mt-5 flex flex-wrap gap-2 text-sm text-ink-soft">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1"><Clock size={14} aria-hidden /> About {meta.minutes} minutes</span>
          <span className="rounded-full bg-paper px-3 py-1">{meta.steps} short steps</span>
          <span className="rounded-full bg-paper px-3 py-1">Saved as you go</span>
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button onClick={() => (draft ? startOver() : setPhase("play"))}>{saved ? "Do it again" : "Begin"}</Button>
          {saved && <Button variant="quiet" onClick={() => setPhase("reveal")}>See my last reading</Button>}
        </div>
        <div className="mt-8">
          <WhyThis label="What this looks at">
            <p>{meta.evaluates}</p>
            <p className="mt-2">{meta.lens}</p>
          </WhyThis>
        </div>
      </div>
    );
  }

  if (phase === "play") {
    const common = { onComplete: finishPlay, onExit: () => setPhase("intro"), total, kicker: meta.title };
    return (
      <div key={run}>
        {resumed && run === 0 && (
          <div className="mx-auto mb-6 flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-sage-300 bg-sage-100/70 px-4 py-2.5 text-sm text-sage-800">
            <span>Picked up where you left off.</span>
            <button type="button" onClick={startOver} className="underline underline-offset-4 hover:text-ink">Start this one over</button>
          </div>
        )}
        {id === "hands" && <Hands {...common} />}
        {id === "bazaar" && <Bazaar {...common} />}
        {id === "knot" && <Knot {...common} />}
        {id === "loom" && <Loom {...common} />}
        {id === "petals" && <Petals {...common} />}
      </div>
    );
  }

  if (phase === "reflect") return <ReflectStep prompt={meta.reflect} total={total} kicker={meta.title} onBack={() => setPhase("play")} onSubmit={finishReflect} />;

  return <Reveal id={id} sealed={sealed} onReplay={() => setPhase("intro")} />;
}

function ReflectStep({ prompt, total, kicker, onBack, onSubmit }: { prompt: string; total: number; kicker: string; onBack: () => void; onSubmit: (r: Reflection) => void }) {
  const [rasa, setRasa] = useState<Reflection["rasa"]>();
  const [note, setNote] = useState("");
  const [writing, setWriting] = useState(false);
  return (
    <StepFrame index={total - 1} total={total} kicker={kicker} title="How did that feel?" hint="Tap the closest. It is only for you to look back on."
      why="The six feelings are drawn from the rasas of Indian aesthetics, shortened."
      onBack={onBack} onNext={() => onSubmit({ rasa, note: note.trim() || undefined })} nextLabel="Open the seal"
      onSkip={!rasa && !note.trim() ? () => onSubmit({}) : undefined}>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="How it felt">
        {RASAS.map((r) => {
          const on = rasa === r.id;
          return (
            <button key={r.id} type="button" role="radio" aria-checked={on} onClick={() => setRasa(on ? undefined : r.id)}
              className={cn("rounded-2xl border px-4 py-3 text-left transition-colors", on ? "border-sage-700 bg-sage-100" : "border-sand-line bg-paper hover:border-sand-edge")}>
              <span className="flex items-baseline gap-2"><span className="font-display text-lg">{r.label}</span><span className="deva text-clay-600" aria-hidden>{r.deva}</span></span>
              <span className="block text-[13px] text-ink-muted">{r.line}</span>
            </button>
          );
        })}
      </div>
      {writing ? (
        <div className="mt-6">
          <label htmlFor="reflect-note" className="font-medium">{prompt}</label>
          <textarea id="reflect-note" autoFocus rows={2} className="field mt-2 text-[16px]" value={note} onChange={(e) => setNote(e.target.value)} placeholder="A line is plenty" />
        </div>
      ) : (
        <button type="button" onClick={() => setWriting(true)} className="mt-5 inline-flex items-center gap-1.5 text-[15px] text-clay-700 underline-offset-4 hover:underline">
          <PenLine size={15} aria-hidden /> {prompt}
        </button>
      )}
    </StepFrame>
  );
}

function Reveal({ id, sealed, onReplay }: { id: ExperienceId; sealed: boolean; onReplay: () => void }) {
  const { state, derived } = useAro();
  const meta = EXPERIENCE_BY_ID[id];
  const [open, setOpen] = useState(!sealed);
  const obs = derived.obs.filter((o) => o.experience === id);
  const saved = state.experiences[id];
  const reflection = saved && "reflection" in saved ? saved.reflection : undefined;
  const nextId = EXPERIENCE_ORDER.find((e) => !derived.progress.done[e]);
  const nextMeta = nextId ? EXPERIENCES.find((e) => e.id === nextId) : undefined;
  const rasa = RASAS.find((r) => r.id === reflection?.rasa);

  if (!open) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center py-10 text-center">
        <button
          type="button" onClick={() => setOpen(true)} aria-label="Open the seal"
          className="group relative grid h-44 w-44 place-items-center rounded-full border-2 border-clay-600 bg-clay-500 text-paper shadow-lift transition-transform hover:scale-[1.03] focus-visible:scale-[1.03]"
        >
          <span className="absolute inset-3 rounded-full border border-paper/50" />
          <span className="absolute inset-7 rounded-full border border-dashed border-paper/40" />
          <Diya size={54} flicker />
        </button>
        <h1 className="t-title mt-8">Your reading is ready.</h1>
        <p className="t-lead mt-3">Open the seal to see what ARO noticed.</p>
        <Button className="mt-6" onClick={() => setOpen(true)}>Open the seal</Button>
      </div>
    );
  }

  return (
    <div className="seal-open mx-auto max-w-3xl">
      <div className="flex flex-wrap items-baseline gap-x-4">
        <h1 className="t-title">What ARO noticed</h1>
        <span className="text-ink-muted">{meta.title}</span>
      </div>

      {id === "petals" && saved && "toward" in saved && <PetalsReveal />}

      {id === "hands" && <HandsReveal />}

      {obs.length > 0 && (
        <ul className="mt-8 divide-y divide-sand-line/70 border-y border-sand-line/70">
          {obs.map((o) => (
            <li key={o.id} className="py-4">
              <p className="text-[17px] leading-snug text-ink">{o.text}</p>
              {o.skill && (
                <p className="mt-1 text-sm text-sage-800">
                  Points to {skillLabel(o.skill).toLowerCase()}. {EVIDENCE_LABEL[o.strength]}.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      {id !== "hands" && id !== "petals" && obs.length === 0 && (
        <p className="mt-6 text-ink-soft">Nothing stood out. That is also an answer.</p>
      )}

      {reflection && (reflection.note || rasa) && (
        <div className="mt-8 rounded-2xl bg-paper px-5 py-4">
          <p className="text-sm text-ink-muted">Your reflection</p>
          {reflection.note && <p className="mt-1 font-display text-lg leading-snug">{reflection.note}</p>}
          {rasa && <p className="mt-2 text-sm text-ink-soft">It felt like <span className="font-medium">{rasa.label.toLowerCase()}</span> <span className="deva text-clay-600" aria-hidden>{rasa.deva}</span></p>}
        </div>
      )}

      <PrototypeNote className="mt-8">
        Read by fixed rules from your choices, not AI. Not a verdict. Dismiss anything that is not you on My Profile.
      </PrototypeNote>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        {nextMeta ? (
          <ButtonLink href={`/experiences/${nextMeta.id}`}>Next: {nextMeta.title}</ButtonLink>
        ) : (
          <ButtonLink href="/idea">Break down your idea</ButtonLink>
        )}
        <ButtonLink href="/profile" variant="outline">See my profile</ButtonLink>
        <Button variant="quiet" onClick={onReplay}>Do it again</Button>
      </div>
    </div>
  );
}

function HandsReveal() {
  const { state } = useAro();
  const p = state.profile;
  const strong = Object.entries(p.ratings).filter(([, v]) => v === "strong").map(([k]) => skillLabel(k as never).toLowerCase());
  const learning = Object.entries(p.ratings).filter(([, v]) => v === "learning").map(([k]) => skillLabel(k as never).toLowerCase());
  const notyet = Object.entries(p.ratings).filter(([, v]) => v === "notyet").map(([k]) => skillLabel(k as never).toLowerCase());
  return (
    <div className="mt-8 space-y-5 text-[17px] leading-snug">
      <p>You put <span className="font-medium">{joinList(strong) || "nothing"}</span> down as things you can do. These are your words, and no activity has tested them yet.</p>
      <p>You want to learn <span className="font-medium">{joinList(learning) || "nothing in particular yet"}</span>{notyet.length ? `, and would rather hand off ${joinList(notyet)}` : ""}.</p>
      <p>You can give <span className="font-medium">{p.hours} hours a week</span> for about <span className="font-medium">{p.runwayMonths} months</span>, and what you can lose without losing sleep is already set. ARO will check every direction against it.</p>
    </div>
  );
}

function PetalsReveal() {
  const { state } = useAro();
  const p = state.experiences.petals!;
  const sig = driveSignals(p);
  const lotusState = Object.fromEntries(sig.map((s) => [s.id, { toward: s.toward, away: s.away, opened: true }])) as Record<DriveId, { toward: number; away: boolean; opened: boolean }>;
  const order = DRIVES.map((d) => d.id);
  const toward = sig.filter((s) => s.toward > 0).sort((a, b) => b.toward - a.toward);
  return (
    <div className="mt-8 grid items-center gap-8 md:grid-cols-[1fr_1.1fr]">
      <Lotus state={lotusState} order={order} reveal className="mx-auto h-auto w-full max-w-[22rem]" />
      <div>
        <p className="text-[17px] leading-snug">Longer petals are where you put more flames. A dotted edge with a dark dot is where you stepped away.</p>
        <ul className="mt-4 space-y-3 text-[15px]">
          {toward.map((s) => {
            const d = DRIVES.find((x) => x.id === s.id)!;
            return (
              <li key={s.id}>
                <span className="font-medium">{d.name}.</span> <span className="text-ink-soft">You moved toward {d.towardLine}.</span>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-[13px] leading-snug text-ink-muted">
          Framework: Octalysis, by Yu-kai Chou. It is a design framework for motivation, not a validated test. Treat this as one afternoon&apos;s reading and a prompt to think about.
        </p>
      </div>
    </div>
  );
}
