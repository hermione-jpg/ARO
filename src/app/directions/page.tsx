"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { Block } from "@/components/ui/Block";
import { Button, ButtonLink, Disclosure, EmptyState, Meter, PageHeader, PrototypeNote, Ready, Slider } from "@/components/ui/ui";
import { useAro } from "@/lib/store";
import { TakeFurther } from "@/components/context/TakeFurther";
import { AIMS, skillLabel } from "@/lib/data/content";
import { closestFit } from "@/lib/engine/directions";
import { ASSUMPTION_LINES } from "@/lib/engine/assumptions";
import { statusLabel } from "@/lib/engine/fit";
import type { Direction, SkillId } from "@/lib/types";
import { cn, formatINR, joinList } from "@/lib/utils";

const LOSS_STEPS = [0, 5000, 10000, 25000, 50000, 100000, 200000, 500000];
const lc = (ids: SkillId[]) => joinList(ids.map((i) => skillLabel(i).toLowerCase()));

export default function DirectionsPage() {
  return (
    <Ready>
      <Directions />
    </Ready>
  );
}

function Directions() {
  const { state, derived, update } = useAro();
  const p = state.profile;

  if (!state.idea.confirmed || !state.experiences.hands) {
    return (
      <>
        <PageHeader title="Explore Directions" deva="रास्ते" />
        <EmptyState
          title={state.idea.confirmed ? "ARO needs to know what you hold" : "Start with your idea"}
          body={state.idea.confirmed
            ? "Directions compare what your idea needs with what you have. Open your hands first, so there is something to compare."
            : "Directions are built around your idea. Start with a few sentences about it."}
          action={<ButtonLink href={state.idea.confirmed ? "/experiences/hands" : "/start"}>{state.idea.confirmed ? "Open your hands" : "Name your idea"}</ButtonLink>}
        />
      </>
    );
  }

  const { directions, fit, breakdown: b } = derived;
  const closest = closestFit(directions);
  const chosen = state.chosenDirection;
  const set = (patch: Partial<typeof p>) => update((s) => ({ ...s, profile: { ...s.profile, ...patch } }));
  const choose = (d: Direction) => update((s) => ({ ...s, chosenDirection: d.key }));
  const early = derived.progress.doneCount < 3;

  return (
    <div>
      <PageHeader
        title="Explore Directions" deva="रास्ते"
        lead="Three ways to take the same idea forward, compared with what you hold today."
      />

      {early && (
        <PrototypeNote className="mb-6">
          You have done {derived.progress.doneCount} of 5 experiences, so this is an early read. It gets sharper as ARO sees more.
        </PrototypeNote>
      )}

      <section className="pb-9" aria-labelledby="dir-h">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="dir-h" className="t-sub">Three ways forward</h2>
          <p className="max-w-md text-sm text-ink-muted">All three are for the same idea. They differ in who does the work and how fast.</p>
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          {directions.map((d) => (
            <DirectionCard key={d.key} d={d} closest={closest === d.key} chosen={chosen === d.key} onChoose={() => choose(d)} aims={p.aims} />
          ))}
        </div>
      </section>

      <Block title="Decide">
        {chosen ? (
          <div>
            <p className="font-display text-xl">You chose: {directions.find((d) => d.key === chosen)?.title}.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <ButtonLink href="/roadmap">{state.roadmap ? "Open my roadmap" : "Make my roadmap"}</ButtonLink>
              <Button variant="quiet" onClick={() => update((s) => ({ ...s, chosenDirection: undefined }))}>Reconsider</Button>
            </div>
          </div>
        ) : (
          <p className="max-w-xl text-ink-soft">Pick the direction that feels right on one of the cards above. You can change your mind, and your roadmap will follow.</p>
        )}
        <p className="mt-6 text-sm text-ink-muted">Want to change what the idea needs? <Link href="/idea" className="text-clay-700 underline underline-offset-4">Adjust your scope</Link>.</p>
      </Block>
      <TakeFurther stage="directions" className="border-t border-sand-line/80 py-9" />
      <Block title="What if" note="Your real limits. Move one and watch the directions change.">
        <div className="grid gap-7 sm:grid-cols-3">
          <Slider label="Hours a week" min={2} max={40} value={p.hours} onChange={(n) => set({ hours: n })} format={(n) => `${n} hours`} />
          <Slider label="Months of runway" min={1} max={24} value={p.runwayMonths} onChange={(n) => set({ runwayMonths: n })} format={(n) => `${n} ${n === 1 ? "month" : "months"}`} />
          <Slider label="Affordable loss" min={0} max={LOSS_STEPS.length - 1} value={Math.max(0, LOSS_STEPS.findIndex((v) => v >= p.affordableLoss))} onChange={(n) => set({ affordableLoss: LOSS_STEPS[n] })} format={(n) => formatINR(LOSS_STEPS[n])} />
        </div>
      </Block>

      <Block title="Your fit with this idea" note={`For the ${b.active.length} pieces in your scope.`}>
        <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
          <FitList title="Can do" tone="sage" empty="Nothing in your scope is covered yet." items={fit.canDo.map((f) => ({ id: f.skill, tag: statusLabel[f.status] }))} />
          <FitList title="Can learn" tone="flame" empty="Nothing flagged as within reach." items={fit.canLearn.map((f) => ({ id: f.skill, tag: f.reason.startsWith("You said") ? "You want to" : "With effort" }))} />
          <FitList title="Needs support" tone="clay" empty="No gaps flagged." items={fit.needsSupport.map((f) => ({ id: f.skill, tag: p.ratings[f.skill] === "notyet" ? "You would hand off" : "Not yet placed" }))} />
          <div>
            <h3 className="font-display text-xl">Constraints</h3>
            <ul className="mt-3 space-y-3">
              {fit.constraints.map((c) => (
                <li key={c.id} className="text-[15px]">
                  <p className="flex items-center gap-2 font-medium">
                    <span className={cn("h-2.5 w-2.5 rounded-full", c.level === "ok" ? "bg-sage-600" : c.level === "tight" ? "bg-flame" : "bg-clay-500")} aria-hidden />
                    {c.label}
                    <span className="text-sm font-normal text-ink-muted">{c.level === "ok" ? "Comfortable" : c.level === "tight" ? "Tight" : "Short"}</span>
                  </p>
                  <p className="mt-0.5 text-ink-soft">{c.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Block>

      <Block title="Side by side">
        <div className="-mx-1 overflow-x-auto px-1">
          <table className="w-full min-w-[34rem] border-collapse text-left text-[14.5px]">
            <caption className="sr-only">Comparison of the three directions</caption>
            <thead>
              <tr className="border-b border-sand-line">
                <th scope="col" className="py-2 pr-4 font-normal text-ink-muted"><span className="sr-only">Measure</span></th>
                {directions.map((d) => <th key={d.key} scope="col" className="py-2 pr-4 font-display text-[1.05rem] font-normal">{d.title.split(" ").slice(0, 4).join(" ")}</th>)}
              </tr>
            </thead>
            <tbody className="align-top text-ink-soft">
              {[
                ["Time at your pace", (d: Direction) => `About ${d.weeks} weeks`],
                ["Complexity", (d: Direction) => `${d.complexity} of 5`],
                ["Out of pocket, rough", (d: Direction) => d.budgetNote.match(/₹[\d.,]+\s?(?:k|lakh|Cr)?/)?.[0] ?? "Small"],
                ["You cover", (d: Direction) => lc(d.independent.slice(0, 4)) || "Little yet"],
                ["You learn", (d: Direction) => lc(d.learn.slice(0, 3)) || "Nothing new"],
                ["Outside help", (d: Direction) => (d.key === "pair" ? "A partner" : lc(d.outsource.slice(0, 3)) || "None flagged")],
                ["Fit with what you hold", (d: Direction) => `${d.fit} of 100`],
                ["Fit with your four aims", (d: Direction) => `${d.aimFit} of 100`],
              ].map(([label, fn]) => (
                <tr key={label as string} className="border-b border-sand-line/60">
                  <th scope="row" className="py-3 pr-4 text-left font-medium text-ink">{label as string}</th>
                  {directions.map((d) => <td key={d.key} className="py-3 pr-4">{(fn as (d: Direction) => string)(d)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Disclosure title="How these numbers are worked out" className="mt-6 border-t border-sand-line/70 pt-2">
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {ASSUMPTION_LINES.map((l) => <li key={l}>{l}</li>)}
            <li>Fit with what you hold weighs skills covered (40%), time (25%), money (20%) and learning you asked for (15%).</li>
            <li>Fit with your four aims compares your eight diyas with how each direction usually leans.</li>
          </ul>
          <p className="mt-3 text-sm text-ink-muted">These are placeholders in a plain file, not data from other founders. Treat the order as a conversation starter.</p>
        </Disclosure>
      </Block>

    </div>
  );
}

function FitList({ title, items, tone, empty }: { title: string; items: { id: SkillId; tag: string }[]; tone: "sage" | "flame" | "clay"; empty: string }) {
  const dot = tone === "sage" ? "bg-sage-600" : tone === "flame" ? "bg-flame" : "bg-clay-500";
  return (
    <div>
      <h3 className="flex items-center gap-2 font-display text-xl"><span className={cn("h-2.5 w-2.5 rounded-full", dot)} aria-hidden />{title}</h3>
      {items.length === 0 ? <p className="mt-2 text-[15px] text-ink-muted">{empty}</p> : (
        <ul className="mt-3 space-y-1.5 text-[15px]">
          {items.map((i) => <li key={i.id} className="flex justify-between gap-3"><span>{skillLabel(i.id)}</span><span className="shrink-0 text-[13px] text-ink-muted">{i.tag}</span></li>)}
        </ul>
      )}
    </div>
  );
}

function DirectionCard({ d, closest, chosen, onChoose, aims }: { d: Direction; closest: boolean; chosen: boolean; onChoose: () => void; aims: Record<string, number> }) {
  return (
    <article className={cn("flex flex-col rounded-3xl border px-5 py-6 transition-colors", chosen ? "border-sage-700 bg-sage-100/70" : closest ? "border-clay-400 bg-paper shadow-lift" : "border-sand-line bg-paper/80")}>
      <div className="min-h-[1.5rem]">
        {chosen ? <span className="inline-flex items-center gap-1 rounded-full bg-sage-700 px-2.5 py-0.5 text-xs text-paper"><Check size={12} aria-hidden /> Your choice</span>
          : closest ? <span className="rounded-full bg-clay-100 px-2.5 py-0.5 text-xs text-clay-800">Closest fit right now</span> : null}
      </div>
      <h3 className="mt-2 text-[1.45rem] leading-tight">{d.title}</h3>
      <p className="mt-2 text-[15px] text-ink-soft">{d.line}</p>

      <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-sand/70 px-3 py-3 text-center">
        <div><p className="font-display text-xl">{d.weeks}</p><p className="text-xs text-ink-muted">weeks</p></div>
        <div><p className="font-display text-xl">{d.hours}</p><p className="text-xs text-ink-muted">your hours</p></div>
        <div><p className="font-display text-xl">{d.complexity} of 5</p><p className="text-xs text-ink-muted">complexity</p></div>
      </div>

      <h4 className="mt-5 text-[15px] font-medium">Why it fits you</h4>
      <ul className="mt-1.5 space-y-2 text-[14px] text-ink-soft">{d.why.slice(0, 2).map((w) => <li key={w}>{w}</li>)}</ul>
      {d.tradeoffs[0] && <p className="mt-3 text-[14px] text-ink-soft"><span className="font-medium text-ink">The catch.</span> {d.tradeoffs[0]}</p>}

      <Disclosure title="See the full picture" className="mt-4 border-t border-sand-line/70 pt-1">
        <h4 className="mt-2 text-[15px] font-medium text-ink">What you would build</h4>
        <ul className="mt-1.5 space-y-1 text-[14px]">
          {d.build.slice(0, 7).map((x) => <li key={x}>{x}</li>)}
          {d.build.length > 7 && <li className="text-ink-muted">and {d.build.length - 7} more</li>}
        </ul>
        {d.why.length > 2 && <ul className="mt-4 space-y-2 text-[14px]">{d.why.slice(2).map((w) => <li key={w}>{w}</li>)}</ul>}
        <dl className="mt-5 space-y-3 text-[14px]">
          <div><dt className="font-medium text-ink">You can handle</dt><dd>{lc(d.independent.slice(0, 5)) || "Little of it yet."}</dd></div>
          <div><dt className="font-medium text-ink">To learn</dt><dd>{lc(d.learn) || "Nothing new needed."}</dd></div>
          <div><dt className="font-medium text-ink">{d.key === "pair" ? "Your partner" : "To outsource"}</dt><dd>{d.key === "pair" ? d.partnerProfile : lc(d.outsource) || "Nothing flagged."}</dd></div>
        </dl>
        <p className="mt-4 text-[13px] text-ink-muted">{d.budgetNote}</p>
        <div className="mt-5 space-y-4">
          {d.meters.map((m) => <Meter key={m.label} label={m.label} value={m.value} note={m.note} />)}
        </div>
        <div className="mt-5">
          <h4 className="text-[15px] font-medium text-ink">Four aims</h4>
          <ul className="mt-2 space-y-1.5">
            {AIMS.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 text-[13.5px]">
                <span className={cn((aims[a.id] ?? 0) >= 3 ? "font-medium text-ink" : "text-ink-soft")}>{a.name} <span className="deva text-clay-600" aria-hidden>{a.deva}</span></span>
                <span className="flex gap-1" aria-label={`Leans ${d.aims[a.id]} of 3`}>
                  {[0, 1, 2].map((i) => <span key={i} className={cn("h-2 w-4 rounded-full", i < d.aims[a.id] ? "bg-clay-500" : "bg-sand-line")} />)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[13px] text-ink-muted">Matches your aims {d.aimFit} out of 100. Bold means you gave it three or more diyas.</p>
        </div>
        {d.tradeoffs.length > 1 && (
          <>
            <h4 className="mt-5 text-[15px] font-medium text-ink">Other trade-offs</h4>
            <ul className="mt-1.5 space-y-1.5 text-[14px]">{d.tradeoffs.slice(1).map((t) => <li key={t}>{t}</li>)}</ul>
          </>
        )}
      </Disclosure>

      <div className="mt-auto pt-7">
        <Button onClick={onChoose} variant={chosen ? "sage" : "primary"} className="w-full">{chosen ? "Chosen" : "Choose this direction"}</Button>
      </div>
    </article>
  );
}
