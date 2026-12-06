"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Eye, EyeOff, Minus, Plus } from "lucide-react";
import { Button, ButtonLink, Chip, EmptyState, PageHeader, Ready, Slider } from "@/components/ui/ui";
import { Diya, Lotus } from "@/components/brand/Marks";
import { useAro } from "@/lib/store";
import { TakeFurther } from "@/components/context/TakeFurther";
import { ContextPanel } from "@/components/context/ContextPanel";
import {
  AIMS, DRIVES, INTERESTS, NETWORK, RATING_ZONES, SKILL_BY_ID, SORT_SKILLS, skillLabel,
} from "@/lib/data/content";
import { EVIDENCE_LABEL, driveSignals } from "@/lib/engine/evidence";
import type { AimId, DriveId, ProfileState, SelfRating, SkillId } from "@/lib/types";
import { cn, formatINR, sum } from "@/lib/utils";

const LOSS_STEPS = [0, 5000, 10000, 25000, 50000, 100000, 200000, 500000];

function Block({ title, note, children, id }: { title: string; note?: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-20 grid gap-4 border-t border-sand-line/80 py-9 md:grid-cols-[13rem_1fr] md:gap-10">
      <div>
        <h2 className="t-sub">{title}</h2>
        {note && <p className="mt-1.5 text-sm text-ink-muted">{note}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default function ProfilePage() {
  return (
    <Ready>
      <Profile />
    </Ready>
  );
}

function Profile() {
  const { state, derived, update } = useAro();
  const p = state.profile;
  const [showDismissed, setShowDismissed] = useState(false);
  const [editSkills, setEditSkills] = useState(false);
  const set = (patch: Partial<ProfileState>) => update((s) => ({ ...s, profile: { ...s.profile, ...patch } }));

  const anyDone = derived.progress.doneCount > 0;
  const demoEntries = Object.entries(derived.demo) as [SkillId, NonNullable<(typeof derived.demo)[SkillId]>][];
  const noSkillObs = derived.obs.filter((o) => !o.skill);
  const dismissedObs = derived.obs.filter((o) => p.dismissed.includes(o.id));
  const learning = (Object.entries(p.ratings) as [SkillId, SelfRating][]).filter(([, r]) => r === "learning").map(([k]) => k);
  const aimsUsed = sum(Object.values(p.aims));

  if (!state.idea.confirmed && !anyDone) {
    return (
      <>
        <PageHeader title="My Profile" deva="आईना" />
        <EmptyState
          title="Nothing to show yet"
          body="Your profile fills in as you go through the experiences. Start with your idea, then open your hands."
          action={<ButtonLink href="/start">Name your idea</ButtonLink>}
        />
      </>
    );
  }

  return (
    <div>
      <PageHeader
        title="My Profile" deva="आईना"
        lead="A mirror, not a verdict. What you did, what you said and what is still unknown, kept apart on purpose."
      />

      <Block title="Seen in the experiences" note="Skills ARO saw you use. A glimpse is one moment. Seen clearly means it held up.">
        {demoEntries.length === 0 ? (
          <p className="text-ink-soft">Nothing yet. The Bazaar, the Knot and the Loom are where ARO can see you work. <Link href="/" className="text-clay-700 underline underline-offset-4">Go to the experiences</Link>.</p>
        ) : (
          <ul className="space-y-6">
            {demoEntries.map(([id, d]) => (
              <li key={id}>
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="font-display text-xl">{skillLabel(id)}</span>
                  <span className={cn("rounded-full px-2.5 py-0.5 text-xs", d.level === 2 ? "bg-sage-200 text-sage-800" : "bg-sand-deep text-ink-soft")}>{EVIDENCE_LABEL[d.level]}</span>
                </p>
                <ul className="mt-2 space-y-2">
                  {d.evidence.map((e) => (
                    <li key={e.id} className="flex items-start justify-between gap-4 text-[15px] text-ink-soft">
                      <span>{e.text}</span>
                      <button type="button" onClick={() => set({ dismissed: [...p.dismissed, e.id] })} className="inline-flex shrink-0 items-center gap-1 text-sm text-ink-muted hover:text-clay-700">
                        <EyeOff size={14} aria-hidden /> Not me
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
        {noSkillObs.length > 0 && (
          <div className="mt-6">
            <p className="text-sm font-medium">Also noticed, with no skill attached</p>
            <ul className="mt-2 space-y-1.5 text-[15px] text-ink-soft">
              {noSkillObs.filter((o) => !p.dismissed.includes(o.id)).map((o) => <li key={o.id}>{o.text}</li>)}
            </ul>
          </div>
        )}
        {dismissedObs.length > 0 && (
          <div className="mt-5">
            <button type="button" onClick={() => setShowDismissed((s) => !s)} className="inline-flex items-center gap-1.5 text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline">
              <Eye size={14} aria-hidden /> {showDismissed ? "Hide" : "Show"} {dismissedObs.length} dismissed
            </button>
            {showDismissed && (
              <ul className="mt-2 space-y-2 text-[15px] text-ink-muted">
                {dismissedObs.map((o) => (
                  <li key={o.id} className="flex justify-between gap-4"><span className="line-through">{o.text}</span>
                    <button type="button" className="shrink-0 text-sm text-clay-700 underline underline-offset-4" onClick={() => set({ dismissed: p.dismissed.filter((d) => d !== o.id) })}>Restore</button></li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Block>

      <Block title="What I said about myself" note="Self-reported. No activity has tested these, so ARO treats them as claims.">
        {!editSkills ? (
          <div className="space-y-3">
            {RATING_ZONES.map((z) => {
              const ids = SORT_SKILLS.filter((id) => p.ratings[id] === z.id);
              if (!ids.length) return null;
              return (
                <div key={z.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
                  <span className="w-32 shrink-0 text-sm text-ink-muted">{z.label}</span>
                  <span className="flex flex-1 flex-wrap gap-1.5">{ids.map((id) => <span key={id} className="rounded-full bg-paper px-3 py-1 text-sm">{SKILL_BY_ID[id].label}</span>)}</span>
                </div>
              );
            })}
            {Object.keys(p.ratings).length === 0 && <p className="text-ink-soft">Nothing placed yet. <Link href="/experiences/hands" className="text-clay-700 underline underline-offset-4">Open your hands</Link> to place your skills.</p>}
            <Button size="sm" variant="outline" onClick={() => setEditSkills(true)}>Change these</Button>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-sand-line/60">
              {SORT_SKILLS.map((id) => {
                const r = p.ratings[id];
                return (
                  <li key={id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5">
                    <span className="min-w-[11rem] text-[15px]" title={SKILL_BY_ID[id].blurb}>{SKILL_BY_ID[id].label}</span>
                    <div className="flex flex-wrap gap-1" role="radiogroup" aria-label={SKILL_BY_ID[id].label}>
                      {RATING_ZONES.map((z) => (
                        <button key={z.id} type="button" role="radio" aria-checked={r === z.id}
                          onClick={() => set({ ratings: { ...p.ratings, [id]: r === z.id ? undefined : (z.id as SelfRating) } })}
                          className={cn("rounded-full border px-3 py-1 text-[13px] transition-colors", r === z.id ? "border-sage-700 bg-sage-700 text-paper" : "border-sand-line bg-paper text-ink-soft hover:border-sand-edge")}>
                          {z.label}
                        </button>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
            <Button size="sm" variant="sage" className="mt-4" onClick={() => setEditSkills(false)}>Done</Button>
          </>
        )}
      </Block>

      <Block title="Skills I want to develop" note="Anything you set to Want to learn above shows up here.">
        {learning.length ? (
          <div className="flex flex-wrap gap-2">{learning.map((s) => <span key={s} className="rounded-full bg-sage-100 px-3.5 py-1.5 text-sm text-sage-800">{skillLabel(s)}</span>)}</div>
        ) : <p className="text-ink-soft">None chosen. Set a skill to Want to learn and it will appear here.</p>}
      </Block>

      <Block title="Interests">
        <div className="flex flex-wrap gap-2">
          {INTERESTS.map((i) => (
            <Chip key={i} selected={p.interests.includes(i)} onClick={() => set({ interests: p.interests.includes(i) ? p.interests.filter((x) => x !== i) : [...p.interests, i] })}>{i}</Chip>
          ))}
        </div>
      </Block>

      <Block title="Working preferences" note="Self-reported, and they can change with the project.">
        <div className="grid gap-7 sm:grid-cols-3">
          <Slider label="Pace" min={0} max={100} value={p.prefs.pace} onChange={(n) => set({ prefs: { ...p.prefs, pace: n } })} left="Steady" right="Sprints" />
          <Slider label="Company" min={0} max={100} value={p.prefs.company} onChange={(n) => set({ prefs: { ...p.prefs, company: n } })} left="Alone" right="With others" />
          <Slider label="Structure" min={0} max={100} value={p.prefs.structure} onChange={(n) => set({ prefs: { ...p.prefs, structure: n } })} left="Plan first" right="Figure it out" />
        </div>
      </Block>

      <Block title="Time and resources" note="Change these and your directions recalculate.">
        <div className="space-y-8">
          <div className="grid gap-8 sm:grid-cols-2">
            <Slider label="Hours a week" min={2} max={40} value={p.hours} onChange={(n) => set({ hours: n })} format={(n) => `${n} hours`} />
            <Slider label="Months you can keep going" min={1} max={24} value={p.runwayMonths} onChange={(n) => set({ runwayMonths: n })} format={(n) => `${n} ${n === 1 ? "month" : "months"}`} />
          </div>
          <Slider label="Money you could lose without losing sleep" min={0} max={LOSS_STEPS.length - 1}
            value={Math.max(0, LOSS_STEPS.findIndex((v) => v >= p.affordableLoss))} onChange={(n) => set({ affordableLoss: LOSS_STEPS[n] })} format={(n) => formatINR(LOSS_STEPS[n])} />
          <div>
            <p className="mb-2 text-[15px] font-medium">People you can call</p>
            <div className="flex flex-wrap gap-2">
              {NETWORK.map((n) => <Chip key={n} selected={p.network.includes(n)} onClick={() => set({ network: p.network.includes(n) ? p.network.filter((x) => x !== n) : [...p.network, n] })}>{n}</Chip>)}
            </div>
          </div>
        </div>
      </Block>

      <Block title="What this venture must give me" note="Four aims from Indian thought, eight diyas.">
        <ul className="space-y-2.5">
          {AIMS.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-3">
              <span><span className="font-display text-lg">{a.name}</span> <span className="deva text-clay-600" aria-hidden>{a.deva}</span> <span className="text-sm text-ink-muted">{a.gloss}</span></span>
              <span className="flex items-center gap-2">
                <button type="button" aria-label={`Fewer diyas on ${a.name}`} disabled={p.aims[a.id] === 0} onClick={() => set({ aims: { ...p.aims, [a.id as AimId]: p.aims[a.id] - 1 } })} className="grid h-7 w-7 place-items-center rounded-full border border-sand-edge hover:bg-sand disabled:opacity-30"><Minus size={14} /></button>
                <span className="flex min-w-[6.5rem] items-center gap-0.5" aria-label={`${p.aims[a.id]} diyas`}>
                  {Array.from({ length: p.aims[a.id] }).map((_, i) => <Diya key={i} size={20} />)}
                  {p.aims[a.id] === 0 && <span className="text-sm text-ink-muted">none</span>}
                </span>
                <button type="button" aria-label={`More diyas on ${a.name}`} disabled={aimsUsed >= 8} onClick={() => set({ aims: { ...p.aims, [a.id as AimId]: p.aims[a.id] + 1 } })} className="grid h-7 w-7 place-items-center rounded-full border border-sand-edge hover:bg-sand disabled:opacity-30"><Plus size={14} /></button>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-ink-muted">{aimsUsed === 8 ? "All eight placed." : `${8 - aimsUsed} diyas not placed. Directions treat unplaced diyas as no preference.`}</p>
      </Block>

      {state.experiences.petals && (
        <Block title="What draws me" note="One reading from Eight Petals, using the Octalysis framework. A mirror, not a test.">
          <PetalsSummary />
        </Block>
      )}

      <Block title="What I brought" id="context" note="Optional. Links, a short bio, or a summary from your own ChatGPT or Claude.">
        <ContextPanel />
      </Block>

      <Block title="Still unknown" note="What ARO cannot tell yet. Gaps are shown, not smoothed over.">
        <ul className="space-y-3 text-[15px] text-ink-soft">
          {derived.unknowns.map((u) => <li key={u} className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-clay-400" aria-hidden />{u}</li>)}
        </ul>
        {derived.progress.doneCount < 5 && <div className="mt-5"><ButtonLink href={derived.progress.next.href} variant="outline" size="sm">{derived.progress.next.label}</ButtonLink></div>}
      </Block>

      <Block title="My own notes">
        <textarea rows={4} className="field" aria-label="My notes" placeholder="Anything about yourself that ARO got wrong or could not see." value={p.notes} onChange={(e) => set({ notes: e.target.value })} />
        <div className="mt-4 flex gap-3">
          <ButtonLink href="/idea" variant="sage">See what your idea needs</ButtonLink>
          <Button variant="quiet" onClick={() => set({ dismissed: [] })} disabled={p.dismissed.length === 0}>Restore all dismissed</Button>
        </div>
      </Block>
      <TakeFurther stage="profile" className="border-t border-sand-line/80 py-9" />
    </div>
  );
}

function PetalsSummary() {
  const { state } = useAro();
  const sig = driveSignals(state.experiences.petals!);
  const lotusState = Object.fromEntries(sig.map((s) => [s.id, { toward: s.toward, away: s.away, opened: true }])) as Record<DriveId, { toward: number; away: boolean; opened: boolean }>;
  const order = DRIVES.map((d) => d.id);
  const toward = sig.filter((s) => s.toward > 0).sort((a, b) => b.toward - a.toward);
  const away = sig.filter((s) => s.away);
  return (
    <div className="grid items-center gap-6 sm:grid-cols-[14rem_1fr]">
      <Lotus state={lotusState} order={order} reveal className="mx-auto h-auto w-full max-w-[14rem]" />
      <div className="text-[15px] text-ink-soft">
        <p>Toward: {toward.map((s) => DRIVES.find((d) => d.id === s.id)!.name).join("; ")}.</p>
        {away.length > 0 && <p className="mt-2">Away from: {away.map((s) => DRIVES.find((d) => d.id === s.id)!.name).join("; ")}.</p>}
        <p className="mt-3 text-sm text-ink-muted">Octalysis is a framework by Yu-kai Chou for designing motivation. It is not a validated test, and this is one afternoon.</p>
      </div>
    </div>
  );
}
