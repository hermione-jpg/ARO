"use client";

import Link from "next/link";
import { ArrowRight, Check, Clock, Flower2, Hand, Layers, Lock, Store, Waypoints } from "lucide-react";
import { Mandala } from "@/components/brand/Marks";
import { ButtonLink, Button, Disclosure, Ready } from "@/components/ui/ui";
import { useAro } from "@/lib/store";
import { EXPERIENCE_BY_ID, EXPERIENCES } from "@/lib/data/content";
import { EXPERIENCE_ORDER, journeyStages } from "@/lib/engine/journey";
import type { ExperienceId } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS: Record<ExperienceId, typeof Hand> = { hands: Hand, bazaar: Store, knot: Waypoints, loom: Layers, petals: Flower2 };

export default function JourneyPage() {
  return (
    <Ready>
      <Journey />
    </Ready>
  );
}

function Journey() {
  const { state } = useAro();
  return state.idea.confirmed ? <Started /> : <Welcome />;
}

function Welcome() {
  const { loadSample } = useAro();
  const steps = [
    { n: "1", title: "Tell ARO your idea", line: "Two minutes, mostly taps." },
    { n: "2", title: "Five small experiences", line: "Sort, plan, untangle. No forms." },
    { n: "3", title: "Leave with a way forward", line: "A direction and a roadmap you can edit." },
  ];
  return (
    <div>
      <section className="grid items-center gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-6">
        <div>
          <h1 className="t-display">Know yourself. Know your idea. Find your way.</h1>
          <p className="t-lead mt-5">For first-time founders who have an idea and are not sure what they can realistically build.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ButtonLink href="/start">Begin with your idea <ArrowRight size={16} aria-hidden /></ButtonLink>
            <Button variant="outline" onClick={loadSample}>See a sample journey</Button>
          </div>
          <p className="mt-4 text-sm text-ink-muted">About 30 minutes in short steps. Stop any time. It stays in this browser.</p>
        </div>
        <div className="relative mx-auto w-full max-w-[24rem]">
          <Mandala seed="aro" sankalp={false} experiences={{ hands: false, bazaar: false, knot: false, loom: false, petals: false }} beej={false} raaste={false} naksha={false} className="h-auto w-full" />
          <p className="mt-2 text-center text-sm text-ink-muted">Your mandala grows as you go.</p>
        </div>
      </section>

      <ol className="mt-14 grid gap-3 sm:grid-cols-3">
        {steps.map((s) => (
          <li key={s.n} className="flex gap-4 rounded-2xl border border-sand-line/80 bg-paper/70 px-5 py-4">
            <span className="font-display text-3xl leading-none text-clay-500">{s.n}</span>
            <span>
              <span className="block font-medium">{s.title}</span>
              <span className="block text-sm text-ink-muted">{s.line}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-sm text-ink-muted">
        Readings come from fixed, readable rules, not AI. <Link href="/about" className="text-clay-700 underline underline-offset-4">How ARO works</Link>
      </p>
    </div>
  );
}

function Started() {
  const { state, derived } = useAro();
  const p = derived.progress;
  const { stages, current } = journeyStages(state);
  const nextExp = EXPERIENCE_ORDER.find((id) => !p.done[id]);
  const draftFor = nextExp && state.drafts[nextExp] ? nextExp : (EXPERIENCE_ORDER.find((id) => state.drafts[id] && !p.done[id]) as ExperienceId | undefined);
  const draft = draftFor ? state.drafts[draftFor] : undefined;
  const nextMeta = nextExp ? EXPERIENCE_BY_ID[nextExp] : undefined;

  // The one thing to do next.
  const next = draftFor && draft
    ? { href: `/experiences/${draftFor}`, label: `Continue ${EXPERIENCE_BY_ID[draftFor].title}`, line: `You stopped at step ${draft.step + 1} of ${EXPERIENCE_BY_ID[draftFor].steps}. It is saved.`, minutes: undefined as number | undefined }
    : { href: p.next.href, label: p.next.label, line: p.next.line, minutes: current === "self" ? nextMeta?.minutes : undefined };

  return (
    <div>
      <section className="grid items-center gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-8">
        <div>
          <p className="t-quiet">Your Sankalp</p>
          <h1 className="mt-2 max-w-[30ch] font-display text-[clamp(1.6rem,2.8vw,2.3rem)] leading-tight">{state.idea.sankalp || state.idea.name}</h1>

          <Link href={next.href} className="group mt-8 block rounded-3xl border border-clay-400/70 bg-paper px-6 py-5 shadow-lift transition-transform hover:-translate-y-0.5">
            <p className="text-sm font-medium text-clay-700">Next up</p>
            <p className="mt-1 flex items-center justify-between gap-3 font-display text-[1.6rem] leading-tight">
              {next.label}
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-clay-600 text-paper transition-transform group-hover:translate-x-0.5"><ArrowRight size={18} aria-hidden /></span>
            </p>
            <p className="mt-1 text-[15px] text-ink-soft">{next.line}</p>
            {next.minutes && <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-ink-muted"><Clock size={14} aria-hidden /> About {next.minutes} minutes</p>}
          </Link>
        </div>
        <div className="relative mx-auto w-full max-w-[22rem]">
          <Mandala seed={state.idea.name + state.idea.pitch} sankalp={p.sankalp} experiences={p.done} beej={p.beej} raaste={p.raaste} naksha={p.naksha} className="h-auto w-full" />
        </div>
      </section>

      <section className="mt-14" aria-labelledby="trail-h">
        <h2 id="trail-h" className="sr-only">Your journey</h2>
        <ol className="grid grid-cols-5 gap-1 sm:gap-2">
          {stages.map((s, i) => {
            const isCurrent = s.id === current;
            const inner = (
              <>
                <span className={cn("relative z-10 grid h-9 w-9 place-items-center rounded-full border text-sm transition-colors sm:h-10 sm:w-10",
                  s.done ? "border-sage-700 bg-sage-700 text-paper" : isCurrent ? "border-clay-500 bg-clay-500 text-paper" : s.open ? "border-sand-edge bg-paper text-ink-soft" : "border-sand-line bg-sand text-ink-muted")}>
                  {s.done ? <Check size={16} aria-hidden /> : !s.open ? <Lock size={13} aria-hidden /> : i + 1}
                </span>
                <span className={cn("mt-2 block text-[12.5px] leading-tight sm:text-sm", isCurrent ? "font-medium text-ink" : s.open || s.done ? "text-ink-soft" : "text-ink-muted")}>{s.label}</span>
                <span className="mt-0.5 block text-[11.5px] text-ink-muted sm:text-xs">
                  {s.id === "self" && s.open ? s.detail : !s.open ? <span className="hidden sm:inline">Opens {s.lockedBecause}</span> : s.done ? "Done" : ""}
                </span>
              </>
            );
            return (
              <li key={s.id} className="relative text-center">
                {i > 0 && <span aria-hidden className={cn("absolute right-1/2 top-[18px] h-px w-full sm:top-5", stages[i - 1].done ? "bg-sage-600" : "bg-sand-line")} />}
                {s.open ? <Link href={s.href} className="flex flex-col items-center" aria-current={isCurrent ? "step" : undefined}>{inner}</Link>
                  : <span className="flex flex-col items-center" title={`Opens ${s.lockedBecause}`}>{inner}</span>}
              </li>
            );
          })}
        </ol>

        {current === "self" && (
          <ul className="mt-8 grid grid-cols-5 gap-2">
            {EXPERIENCES.map((e) => {
              const Icon = ICONS[e.id];
              const done = p.done[e.id];
              const isNext = nextExp === e.id;
              const partial = !!state.drafts[e.id] && !done;
              return (
                <li key={e.id}>
                  <Link href={`/experiences/${e.id}`} aria-label={`${e.title}${done ? ", done" : isNext ? ", next" : ""}`}
                    className={cn("arch flex h-full flex-col items-center border px-1.5 pb-3 pt-6 text-center transition-all sm:px-3 sm:pt-8",
                      done ? "border-sage-600/50 bg-sage-100" : isNext ? "border-clay-400 bg-paper shadow-soft" : "border-sand-line bg-paper/60 hover:bg-paper")}>
                    <span className={cn("grid h-9 w-9 place-items-center rounded-full", done ? "bg-sage-700 text-paper" : isNext ? "bg-clay-500 text-paper" : "bg-sand text-ink-soft")}>
                      {done ? <Check size={16} aria-hidden /> : <Icon size={17} strokeWidth={1.6} aria-hidden />}
                    </span>
                    <span className="mt-2 text-[12px] leading-tight sm:text-[14px] sm:font-display sm:text-[1rem]">{e.title}</span>
                    {partial && <span className="mt-1 text-[11px] text-clay-700">In progress</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {derived.unknowns.length > 0 && (
        <Disclosure title={`What ARO cannot tell yet (${derived.unknowns.length})`} className="mt-12 border-t border-sand-line/80 pt-3">
          <ul className="mt-1 space-y-2.5">
            {derived.unknowns.map((u) => (
              <li key={u} className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-clay-400" aria-hidden />{u}</li>
            ))}
          </ul>
        </Disclosure>
      )}
    </div>
  );
}
