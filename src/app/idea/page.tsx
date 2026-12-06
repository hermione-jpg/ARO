"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { Block } from "@/components/ui/Block";
import { Button, ButtonLink, Chip, EmptyState, InlineError, PageHeader, PrototypeNote, Ready } from "@/components/ui/ui";
import { useAro } from "@/lib/store";
import { TakeFurther } from "@/components/context/TakeFurther";
import { SKILLS, skillLabel } from "@/lib/data/content";
import { skillStatus, statusLabel } from "@/lib/engine/fit";
import { tierOn } from "@/lib/engine/breakdown";
import { ASSUMPTIONS } from "@/lib/engine/assumptions";
import type { IdeaComponent, Scope, Size, SkillId } from "@/lib/types";
import { cn, joinList, uid } from "@/lib/utils";

const SCOPES: { id: Exclude<Scope, "custom">; name: string; line: string }[] = [
  { id: "seed", name: "Seed", line: "Only what the pilot needs. The smallest honest version." },
  { id: "sapling", name: "Sapling", line: "Add what a small, real group of users would expect." },
  { id: "tree", name: "Tree", line: "The whole thing, including what can wait." },
];

const TIER_NAME = { core: "Start here", extend: "Next ring", later: "Can wait" } as const;

export default function IdeaPage() {
  return (
    <Ready>
      <Idea />
    </Ready>
  );
}

function Idea() {
  const { state, derived, update } = useAro();
  const { breakdown: b } = derived;
  const st = state.breakdown;
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<{ name: string; description: string; kind: IdeaComponent["kind"]; size: Size; skills: SkillId[] }>({ name: "", description: "", kind: "non-technical", size: "M", skills: [] });
  const [err, setErr] = useState("");

  if (!state.idea.confirmed) {
    return (
      <>
        <PageHeader title="My Idea" deva="बीज" />
        <EmptyState title="Your idea is not set yet" body="ARO breaks down what you tell it. Start with a few sentences about your idea." action={<ButtonLink href="/start">Name your idea</ButtonLink>} />
      </>
    );
  }

  const patch = (fn: (s: typeof st) => typeof st) => update((s) => ({ ...s, breakdown: { ...fn(s.breakdown), confirmed: false } }));
  const customToggles = () => Object.fromEntries(st.custom.map((c) => [c.id, st.toggles[c.id] ?? true]));

  const setScope = (scope: Exclude<Scope, "custom">) => patch((s) => ({ ...s, scope, toggles: customToggles() }));
  const toggle = (c: IdeaComponent, on: boolean) =>
    patch((s) => {
      if (c.custom || s.scope === "custom") return { ...s, toggles: { ...s.toggles, [c.id]: on } };
      const full = Object.fromEntries(b.all.map((x) => [x.id, b.isOn(x.id)]));
      return { ...s, scope: "custom", toggles: { ...full, [c.id]: on } };
    });
  const setSize = (id: string, size: Size) => patch((s) => ({ ...s, sizes: { ...s.sizes, [id]: size } }));

  const addCustom = () => {
    if (draft.name.trim().length < 3) { setErr("Give the component a name."); return; }
    const c: IdeaComponent = {
      id: uid("cx"), custom: true, name: draft.name.trim(), description: draft.description.trim() || "Added by you.",
      kind: draft.kind, tier: "extend", size: draft.size, dependsOn: [], resources: [],
      skills: draft.skills.map((id) => ({ id, weight: 2 as const })),
    };
    patch((s) => ({ ...s, custom: [...s.custom, c], toggles: { ...s.toggles, [c.id]: true } }));
    setDraft({ name: "", description: "", kind: "non-technical", size: "M", skills: [] });
    setAdding(false); setErr("");
  };
  const removeCustom = (id: string) => patch((s) => { const t = { ...s.toggles }; delete t[id]; return { ...s, custom: s.custom.filter((c) => c.id !== id), toggles: t }; });

  const weeks = Math.ceil(b.hours / Math.max(1, state.profile.hours * ASSUMPTIONS.focusFactor));
  const maxNeed = Math.max(1, ...b.skills.map((s) => s.need));
  const groups = (["core", "extend", "later"] as const).map((t) => ({ t, items: b.all.filter((c) => (c.custom ? t === "extend" : c.tier === t)) }));

  return (
    <div>
      <PageHeader
        title="My Idea" deva="बीज"
        lead="Your idea, taken apart into the pieces it needs. Switch pieces on or off to make it smaller or larger, and add your own."
      >
        <ButtonLink href="/start" variant="outline" size="sm">Edit my words</ButtonLink>
      </PageHeader>

      <PrototypeNote>
        Picked by fixed rules from a library of building blocks{b.archetypes.length ? `, matching ${joinList(b.archetypes.map((a) => a.toLowerCase()))}` : ""}. Not AI. Correct it freely.
      </PrototypeNote>

      <Block title="What it is" first note="From your own answers.">
        <div className="space-y-5">
          <p className="font-display text-[1.35rem] leading-snug">{state.idea.summary}</p>
          <dl className="grid gap-5 text-[15px] sm:grid-cols-2">
            <div><dt className="font-medium">The core problem</dt><dd className="mt-1 text-ink-soft">{state.idea.problem}</dd></div>
            <div><dt className="font-medium">Who it is for</dt><dd className="mt-1 text-ink-soft">{state.idea.users}</dd></div>
          </dl>
        </div>
      </Block>

      <Block title="How big to start" note="Pick a size, then adjust any piece by hand.">
        <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Scope">
          {SCOPES.map((s) => {
            const on = st.scope === s.id;
            return (
              <button key={s.id} type="button" role="radio" aria-checked={on} onClick={() => setScope(s.id)}
                className={cn("rounded-2xl border px-4 py-4 text-left transition-colors", on ? "border-sage-700 bg-sage-100" : "border-sand-line bg-paper hover:border-sand-edge")}>
                <span className="font-display text-xl">{s.name}</span>
                <span className="mt-1 block text-[13px] leading-snug text-ink-muted">{s.line}</span>
                <span className="mt-2 block text-sm text-ink-soft">{b.all.filter((c) => (c.custom ? true : tierOn(c.tier, s.id))).length} pieces</span>
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-[15px] text-ink-soft">
          {st.scope === "custom" ? "Custom scope. " : ""}You have {b.active.length} {b.active.length === 1 ? "piece" : "pieces"} switched on, about <span className="font-medium text-ink">{b.hours} focused hours</span>. At {state.profile.hours} hours a week that is roughly {weeks} weeks. This is a rough estimate.
        </p>
      </Block>

      <Block title="What it is made of" note="Switch pieces on or off. Change a size if my guess is off.">
        <div className="space-y-8">
          {groups.map(({ t, items }) => items.length > 0 && (
            <div key={t}>
              <h3 className="mb-2 font-display text-lg text-ink-soft">{TIER_NAME[t]}</h3>
              <ul className="divide-y divide-sand-line/70 border-y border-sand-line/70">
                {items.map((c) => {
                  const on = b.isOn(c.id);
                  return (
                    <li key={c.id} className={cn("flex gap-4 py-4 transition-opacity", !on && "opacity-55")}>
                      <button type="button" role="switch" aria-checked={on} aria-label={`Include ${c.name}`} onClick={() => toggle(c, !on)}
                        className={cn("mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 transition-colors", on ? "border-sage-700 bg-sage-700 text-paper" : "border-sand-edge bg-paper")}>
                        {on && <Check size={15} aria-hidden />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <p className="font-display text-[1.15rem] leading-tight">{c.name}</p>
                          <span className={cn("rounded-full px-2.5 py-0.5 text-xs", c.kind === "technical" ? "bg-sage-100 text-sage-800" : "bg-clay-100 text-clay-800")}>{c.kind === "technical" ? "Technical" : "Non-technical"}</span>
                        </div>
                        <p className="mt-1 text-[15px] text-ink-soft">{c.description}</p>
                        {c.note && <p className="mt-1 text-[14px] italic text-sage-800">{c.note}</p>}
                        {c.skills.length > 0 && <p className="mt-1.5 text-[13px] text-ink-muted">Needs {joinList(c.skills.map((s) => skillLabel(s.id).toLowerCase()))}.</p>}
                        {c.dependsOn.length > 0 && <p className="text-[13px] text-ink-muted">Comes after {joinList(c.dependsOn.map((d) => b.all.find((x) => x.id === d)?.name.toLowerCase() ?? d))}.</p>}
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className="text-[13px] text-ink-muted">Size</span>
                          {(["S", "M", "L"] as Size[]).map((sz) => (
                            <button key={sz} type="button" onClick={() => setSize(c.id, sz)} aria-pressed={c.size === sz}
                              className={cn("h-7 w-9 rounded-full border text-[13px] transition-colors", c.size === sz ? "border-clay-600 bg-clay-600 text-paper" : "border-sand-line bg-paper text-ink-soft hover:border-sand-edge")}>{sz}</button>
                          ))}
                          <span className="text-[13px] text-ink-muted">about {ASSUMPTIONS.sizeHours[c.size]} hours</span>
                          {c.custom && <button type="button" onClick={() => removeCustom(c.id)} className="ml-auto inline-flex items-center gap-1 text-sm text-ink-muted hover:text-clay-700"><Trash2 size={14} aria-hidden /> Remove</button>}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          {adding ? (
            <div className="surface space-y-4 px-5 py-5">
              <p className="font-medium">Add your own piece</p>
              <input type="text" className="field" aria-label="Name" placeholder="Name, for example: Get a letter of support" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              <input type="text" className="field" aria-label="What it is" placeholder="What it is, in a line" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
              <div className="flex flex-wrap gap-2">
                <Chip selected={draft.kind === "technical"} onClick={() => setDraft({ ...draft, kind: "technical" })}>Technical</Chip>
                <Chip selected={draft.kind === "non-technical"} onClick={() => setDraft({ ...draft, kind: "non-technical" })}>Non-technical</Chip>
                <span className="mx-1 w-px bg-sand-line" />
                {(["S", "M", "L"] as Size[]).map((sz) => <Chip key={sz} selected={draft.size === sz} onClick={() => setDraft({ ...draft, size: sz })}>Size {sz}</Chip>)}
              </div>
              <div>
                <p className="mb-2 text-sm text-ink-muted">Skills it needs</p>
                <div className="flex flex-wrap gap-1.5">
                  {SKILLS.map((s) => <Chip key={s.id} selected={draft.skills.includes(s.id)} onClick={() => setDraft({ ...draft, skills: draft.skills.includes(s.id) ? draft.skills.filter((x) => x !== s.id) : [...draft.skills, s.id] })}>{s.label}</Chip>)}
                </div>
              </div>
              {err && <InlineError>{err}</InlineError>}
              <div className="flex gap-3"><Button onClick={addCustom}>Add this piece</Button><Button variant="quiet" onClick={() => { setAdding(false); setErr(""); }}>Cancel</Button></div>
            </div>
          ) : (
            <Button variant="outline" onClick={() => setAdding(true)}><Plus size={16} aria-hidden /> Add a piece of my own</Button>
          )}
        </div>
      </Block>

      <Block title="What it asks of you" note="Totals for the pieces switched on.">
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <h3 className="font-display text-lg">Technical requirements</h3>
            <ul className="mt-2 space-y-1 text-[15px] text-ink-soft">{b.technical.length ? b.technical.map((c) => <li key={c.id}>{c.name}</li>) : <li className="text-ink-muted">None switched on.</li>}</ul>
          </div>
          <div>
            <h3 className="font-display text-lg">Non-technical requirements</h3>
            <ul className="mt-2 space-y-1 text-[15px] text-ink-soft">{b.nonTechnical.length ? b.nonTechnical.map((c) => <li key={c.id}>{c.name}</li>) : <li className="text-ink-muted">None switched on.</li>}</ul>
          </div>
        </div>

        <div className="mt-9">
          <h3 className="font-display text-lg">Skills required</h3>
          <p className="text-sm text-ink-muted">Longer bar, heavier demand. The label shows where you stand today.</p>
          <ul className="mt-3 space-y-2.5">
            {b.skills.map((s) => {
              const f = skillStatus(s.id, state.profile, derived.demo);
              return (
                <li key={s.id} className="grid grid-cols-[minmax(0,11rem)_1fr_auto] items-center gap-3 text-[14.5px]">
                  <span className="truncate" title={skillLabel(s.id)}>{skillLabel(s.id)}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-sand-deep"><span className={cn("block h-full rounded-full", f.status === "support" ? "bg-clay-400" : f.status === "learn" ? "bg-flame" : "bg-sage-600")} style={{ width: `${(s.need / maxNeed) * 100}%` }} /></span>
                  <span className="w-32 text-right text-[13px] text-ink-muted">{statusLabel[f.status]}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-9 grid gap-10 md:grid-cols-2">
          <div>
            <h3 className="font-display text-lg">Dependencies</h3>
            <ul className="mt-2 space-y-1.5 text-[15px] text-ink-soft">
              {b.dependencies.length ? b.dependencies.map((d, i) => <li key={i}>{d.to} comes after {d.from.toLowerCase()}.</li>) : <li className="text-ink-muted">No ordering between the pieces you chose.</li>}
            </ul>
          </div>
          <div>
            <h3 className="font-display text-lg">Resources required</h3>
            <ul className="mt-2 space-y-1.5 text-[15px] text-ink-soft">{b.resources.map((r) => <li key={r}>{r}</li>)}</ul>
          </div>
        </div>
      </Block>

      <Block title="Ready to compare?">
        <p className="max-w-xl text-ink-soft">You can change this scope any time. Directions will recalculate each time you do.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            onClick={() => update((s) => ({ ...s, breakdown: { ...s.breakdown, confirmed: true } }))}
            disabled={b.active.length === 0}
            variant={st.confirmed ? "sage" : "primary"}
          >
            {st.confirmed ? "Scope saved" : "This is the scope I want to explore"}
          </Button>
          <ButtonLink href="/directions" variant="outline">Explore directions</ButtonLink>
        </div>
        {b.active.length === 0 && <div className="mt-3"><InlineError>Switch at least one piece on.</InlineError></div>}
        {!state.experiences.hands && <p className="mt-4 text-sm text-ink-muted">Directions are rougher until you have <Link href="/experiences/hands" className="text-clay-700 underline underline-offset-4">opened your hands</Link>.</p>}
      </Block>
      <TakeFurther stage="idea" className="border-t border-sand-line/80 py-9" />
    </div>
  );
}
