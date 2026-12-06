"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Download, Plus, Printer, Trash2 } from "lucide-react";
import { Block } from "@/components/ui/Block";
import { Button, ButtonLink, EmptyState, PageHeader, PrototypeNote, Ready } from "@/components/ui/ui";
import { Mandala } from "@/components/brand/Marks";
import { useAro } from "@/lib/store";
import { TakeFurther } from "@/components/context/TakeFurther";
import { generateRoadmap } from "@/lib/engine/roadmap";
import { briefMarkdown, strengthsFor } from "@/lib/engine/exporters";
import type { Assumption, Milestone, Roadmap } from "@/lib/types";
import { cn, uid } from "@/lib/utils";

const STATUS: { id: Assumption["status"]; label: string }[] = [
  { id: "untested", label: "Untested" }, { id: "testing", label: "Testing" }, { id: "holds", label: "Holds" }, { id: "fails", label: "Does not hold" },
];

export default function RoadmapPage() {
  return (
    <Ready>
      <RoadmapView />
    </Ready>
  );
}

function RoadmapView() {
  const { state, derived, update } = useAro();
  const [copied, setCopied] = useState(false);
  const chosen = state.chosenDirection;
  const dir = derived.directions.find((d) => d.key === chosen);
  const r = state.roadmap;

  if (!chosen || !dir) {
    return (
      <>
        <PageHeader title="My Roadmap" deva="नक्शा" />
        <EmptyState
          title="Choose a direction first"
          body="Your roadmap grows out of the direction you pick. Compare the three ways forward, then come back."
          action={<ButtonLink href="/directions">Explore directions</ButtonLink>}
        />
      </>
    );
  }

  const build = () => update((s) => ({ ...s, roadmap: generateRoadmap(dir, s.idea, s.profile, s.roadmap?.witness) }));
  const edit = (fn: (r: Roadmap) => Roadmap) => update((s) => (s.roadmap ? { ...s, roadmap: { ...fn(s.roadmap), edited: true } } : s));

  if (!r) {
    return (
      <>
        <PageHeader title="My Roadmap" deva="नक्शा" lead={`You chose “${dir.title}”. ARO can turn that into a first set of milestones, assumptions and actions that you then make your own.`} />
        <Button onClick={build}>Make my roadmap</Button>
        <PrototypeNote className="mt-6">The first draft is built from fixed templates and your saved numbers, not by an AI model. Everything in it can be edited.</PrototypeNote>
      </>
    );
  }

  const mismatch = r.direction !== chosen;
  const doneMs = r.milestones.filter((m) => m.done).length;
  const doneAc = r.actions.filter((a) => a.done).length;
  const strengths = strengthsFor(state, derived);

  const setMs = (id: string, patch: Partial<Milestone>) => edit((x) => ({ ...x, milestones: x.milestones.map((m) => (m.id === id ? { ...m, ...patch } : m)) }));
  const moveMs = (i: number, d: number) => edit((x) => { const a = [...x.milestones]; const j = i + d; if (j < 0 || j >= a.length) return x; [a[i], a[j]] = [a[j], a[i]]; return { ...x, milestones: a }; });
  const md = () => briefMarkdown(state, derived, directionFor(r, derived));

  const copy = async () => {
    try { await navigator.clipboard.writeText(md()); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { window.prompt("Copy your brief:", md()); }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([md()], { type: "text/markdown" }));
    const a = document.createElement("a");
    a.href = url; a.download = `${(state.idea.name || "aro").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-brief.md`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader title="My Roadmap" deva="नक्शा">
        <Button variant="outline" size="sm" onClick={copy}><Copy size={14} aria-hidden /> {copied ? "Copied" : "Copy the brief"}</Button>
        <Button variant="outline" size="sm" onClick={download}><Download size={14} aria-hidden /> Download</Button>
        <Button variant="outline" size="sm" onClick={() => window.print()} className="no-print"><Printer size={14} aria-hidden /> Print</Button>
      </PageHeader>

      {mismatch && (
        <div role="status" className="no-print mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-clay-300 bg-clay-100/60 px-4 py-3 text-[15px] text-clay-800">
          <span>You chose a different direction since this roadmap was made. Rebuild it for “{dir.title}”, or keep what you have.</span>
          <span className="flex gap-2">
            <Button size="sm" onClick={build}>Rebuild</Button>
            <Button size="sm" variant="outline" onClick={() => edit((x) => ({ ...x, direction: chosen }))}>Keep mine</Button>
          </span>
        </div>
      )}

      <section className="grid items-center gap-6 pb-9 md:grid-cols-[1fr_11rem]">
        <div>
          <p className="t-quiet">Your direction</p>
          <h2 className="t-display mt-1 !text-[clamp(2rem,4vw,3rem)]">{dir.title}</h2>
          {state.idea.sankalp && <p className="t-lead mt-4 italic">{state.idea.sankalp}</p>}
          <p className="mt-4 text-sm text-ink-muted">{doneMs} of {r.milestones.length} milestones and {doneAc} of {r.actions.length} next actions done.</p>
        </div>
        <Mandala seed={state.idea.name + state.idea.pitch} sankalp experiences={derived.progress.done} beej={derived.progress.beej} raaste naksha className="mx-auto hidden h-44 w-44 md:block" animate={false} />
      </section>

      <Block title="Why it makes sense" note="Edit this in your own words.">
        <textarea rows={3} className="field text-[16px] leading-relaxed" aria-label="Why it makes sense" value={r.why} onChange={(e) => edit((x) => ({ ...x, why: e.target.value }))} />
      </Block>

      <Block title="Strengths that matter here" note="From what was seen and what you said. Seen is stronger than said.">
        {strengths.length ? <ul className="space-y-2 text-[15px] text-ink-soft">{strengths.map((s) => <li key={s}>{s}</li>)}</ul> : <p className="text-ink-soft">None yet. Do more experiences and they will show up here.</p>}
      </Block>

      <Block title="Immediate next actions" note="Small enough to start this week.">
        <ul className="space-y-1">
          {r.actions.map((a) => (
            <li key={a.id} className="flex items-start gap-3 py-1.5">
              <input type="checkbox" checked={a.done} aria-label={`Done: ${a.text}`} onChange={(e) => edit((x) => ({ ...x, actions: x.actions.map((y) => (y.id === a.id ? { ...y, done: e.target.checked } : y)) }))} className="mt-2 h-5 w-5 shrink-0 accent-sage-700" />
              <input type="text" value={a.text} aria-label="Action" onChange={(e) => edit((x) => ({ ...x, actions: x.actions.map((y) => (y.id === a.id ? { ...y, text: e.target.value } : y)) }))}
                className={cn("field !border-transparent !bg-transparent !px-2 !py-1.5 hover:!bg-paper focus:!bg-paper", a.done && "text-ink-muted line-through")} />
              <button type="button" aria-label="Remove action" onClick={() => edit((x) => ({ ...x, actions: x.actions.filter((y) => y.id !== a.id) }))} className="no-print mt-1.5 rounded-lg p-1.5 text-ink-muted hover:bg-clay-100 hover:text-clay-700"><Trash2 size={15} /></button>
            </li>
          ))}
        </ul>
        <Button variant="quiet" className="no-print mt-2" onClick={() => edit((x) => ({ ...x, actions: [...x.actions, { id: uid("ac"), text: "", done: false }] }))}><Plus size={15} aria-hidden /> Add an action</Button>
      </Block>

      <Block title="Key milestones" note="Windows are rough, from your hours and the direction. Move or rewrite them.">
        <ol className="space-y-5">
          {r.milestones.map((m, i) => (
            <li key={m.id} className="grid gap-x-4 gap-y-1 sm:grid-cols-[7.5rem_1fr_auto]">
              <input type="text" value={m.window} aria-label="Window" onChange={(e) => setMs(m.id, { window: e.target.value })} className="field !border-transparent !bg-transparent !px-2 !py-1.5 text-sm text-clay-700 hover:!bg-paper focus:!bg-paper" />
              <div className="min-w-0">
                <div className="flex items-start gap-3">
                  <input type="checkbox" checked={m.done} aria-label={`Done: ${m.title}`} onChange={(e) => setMs(m.id, { done: e.target.checked })} className="mt-2.5 h-5 w-5 shrink-0 accent-sage-700" />
                  <input type="text" value={m.title} aria-label="Milestone" onChange={(e) => setMs(m.id, { title: e.target.value })} className={cn("field !border-transparent !bg-transparent !px-2 !py-1.5 font-display text-[1.2rem] hover:!bg-paper focus:!bg-paper", m.done && "text-ink-muted line-through")} />
                </div>
                <textarea rows={2} value={m.detail} aria-label="Detail" onChange={(e) => setMs(m.id, { detail: e.target.value })} className="field ml-8 mt-1 !w-[calc(100%-2rem)] !border-transparent !bg-transparent !px-2 !py-1 text-[14.5px] text-ink-soft hover:!bg-paper focus:!bg-paper" />
              </div>
              <div className="no-print flex items-start gap-0.5">
                <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => moveMs(i, -1)} className="rounded-lg p-1.5 text-ink-muted hover:bg-sand disabled:opacity-25"><ArrowUp size={15} /></button>
                <button type="button" aria-label="Move down" disabled={i === r.milestones.length - 1} onClick={() => moveMs(i, 1)} className="rounded-lg p-1.5 text-ink-muted hover:bg-sand disabled:opacity-25"><ArrowDown size={15} /></button>
                <button type="button" aria-label="Remove milestone" onClick={() => edit((x) => ({ ...x, milestones: x.milestones.filter((y) => y.id !== m.id) }))} className="rounded-lg p-1.5 text-ink-muted hover:bg-clay-100 hover:text-clay-700"><Trash2 size={15} /></button>
              </div>
            </li>
          ))}
        </ol>
        <Button variant="quiet" className="no-print mt-3" onClick={() => edit((x) => ({ ...x, milestones: [...x.milestones, { id: uid("ms"), title: "", window: "Weeks", detail: "", done: false }] }))}><Plus size={15} aria-hidden /> Add a milestone</Button>
      </Block>

      <Block title="Assumptions to validate" note="What has to be true. Test the riskiest first.">
        <ul className="space-y-6">
          {r.assumptions.map((a) => (
            <li key={a.id}>
              <textarea rows={2} value={a.text} aria-label="Assumption" onChange={(e) => edit((x) => ({ ...x, assumptions: x.assumptions.map((y) => (y.id === a.id ? { ...y, text: e.target.value } : y)) }))} className="field !border-transparent !bg-transparent !px-2 !py-1 text-[16px] hover:!bg-paper focus:!bg-paper" />
              <p className="mt-1 px-2 text-[14px] text-ink-soft"><span className="font-medium text-ink">How to test.</span> <input type="text" value={a.test} aria-label="How to test" onChange={(e) => edit((x) => ({ ...x, assumptions: x.assumptions.map((y) => (y.id === a.id ? { ...y, test: e.target.value } : y)) }))} className="inline w-full bg-transparent hover:bg-paper focus:bg-paper sm:w-[85%]" /></p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 px-2" role="radiogroup" aria-label="Status">
                {STATUS.map((s) => (
                  <button key={s.id} type="button" role="radio" aria-checked={a.status === s.id} onClick={() => edit((x) => ({ ...x, assumptions: x.assumptions.map((y) => (y.id === a.id ? { ...y, status: s.id } : y)) }))}
                    className={cn("rounded-full border px-3 py-1 text-[13px] transition-colors", a.status === s.id ? (s.id === "fails" ? "border-clay-600 bg-clay-600 text-paper" : "border-sage-700 bg-sage-700 text-paper") : "border-sand-line bg-paper text-ink-soft hover:border-sand-edge")}>{s.label}</button>
                ))}
                <button type="button" aria-label="Remove assumption" onClick={() => edit((x) => ({ ...x, assumptions: x.assumptions.filter((y) => y.id !== a.id) }))} className="no-print ml-auto rounded-lg p-1.5 text-ink-muted hover:bg-clay-100 hover:text-clay-700"><Trash2 size={14} /></button>
              </div>
            </li>
          ))}
        </ul>
        <Button variant="quiet" className="no-print mt-3" onClick={() => edit((x) => ({ ...x, assumptions: [...x.assumptions, { id: uid("as"), text: "", test: "", status: "untested" }] }))}><Plus size={15} aria-hidden /> Add an assumption</Button>
      </Block>

      <Block title="Skills to develop and support needed">
        <div className="grid gap-8 sm:grid-cols-2">
          <StringList title="Skills to develop" items={r.skillsToDevelop} onChange={(v) => edit((x) => ({ ...x, skillsToDevelop: v }))} empty="None flagged." />
          <StringList title="Support required" items={r.support} onChange={(v) => edit((x) => ({ ...x, support: v }))} empty="None flagged." />
        </div>
      </Block>

      <Block title="Your Sakshi" note="A witness. Someone who will ask how it is going.">
        <div className="grid max-w-xl gap-4 sm:grid-cols-[1fr_11rem]">
          <input type="text" className="field" aria-label="Who will check in on you" placeholder="Who will check in on you?" value={r.witness.name} onChange={(e) => edit((x) => ({ ...x, witness: { ...x.witness, name: e.target.value } }))} />
          <input type="date" className="field" aria-label="Check-in date" value={r.witness.date} onChange={(e) => edit((x) => ({ ...x, witness: { ...x.witness, date: e.target.value } }))} />
        </div>
        <p className="mt-2 text-sm text-ink-muted">Copy the brief and send it to them. It is the easiest way to be seen keeping your word.</p>
      </Block>

      <Block title="Change your mind">
        <p className="max-w-xl text-ink-soft">Nothing here is final. When something changes, update the part that moved.</p>
        <div className="no-print mt-4 flex flex-wrap gap-3">
          <ButtonLink href="/profile" variant="outline" size="sm">Revisit my profile</ButtonLink>
          <ButtonLink href="/directions" variant="outline" size="sm">Change constraints or direction</ButtonLink>
          <ButtonLink href="/idea" variant="outline" size="sm">Adjust my scope</ButtonLink>
          <Button size="sm" variant="quiet" onClick={() => { if (window.confirm("Rebuild the roadmap from scratch? Your edits will be replaced.")) build(); }}>Rebuild from the direction</Button>
        </div>
      </Block>
      <TakeFurther stage="roadmap" className="border-t border-sand-line/80 py-9" />
    </div>
  );
}

function directionFor(r: Roadmap, derived: ReturnType<typeof useAro>["derived"]) {
  return derived.directions.find((d) => d.key === r.direction) ?? derived.directions[0];
}

function StringList({ title, items, onChange, empty }: { title: string; items: string[]; onChange: (v: string[]) => void; empty: string }) {
  return (
    <div>
      <h3 className="font-display text-lg">{title}</h3>
      {items.length === 0 && <p className="mt-1 text-[15px] text-ink-muted">{empty}</p>}
      <ul className="mt-2 space-y-1">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1">
            <input type="text" value={it} aria-label={title} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} className="field !border-transparent !bg-transparent !px-2 !py-1.5 text-[15px] hover:!bg-paper focus:!bg-paper" />
            <button type="button" aria-label={`Remove from ${title}`} onClick={() => onChange(items.filter((_, j) => j !== i))} className="no-print rounded-lg p-1.5 text-ink-muted hover:bg-clay-100 hover:text-clay-700"><Trash2 size={14} /></button>
          </li>
        ))}
      </ul>
      <Button variant="quiet" className="no-print mt-1" onClick={() => onChange([...items, ""])}><Plus size={15} aria-hidden /> Add</Button>
    </div>
  );
}
