"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Chip, Disclosure, InlineError, Labelled, PageHeader, Ready, Button } from "@/components/ui/ui";
import { StepFrame } from "@/components/ui/Steps";
import { ContextPanel } from "@/components/context/ContextPanel";
import { useAro } from "@/lib/store";
import { PROGRESS_STEPS } from "@/lib/data/content";
import { defaultSummary } from "@/lib/engine/breakdown";
import type { Idea, Progress } from "@/lib/types";
import { cn } from "@/lib/utils";

type StepId = "pitch" | "users" | "problem" | "progress" | "context" | "review";
const STEPS: StepId[] = ["pitch", "users", "problem", "progress", "context", "review"];
const FLOW = STEPS.length - 1; // review is not counted as a step

const WHO = [
  "Shopkeepers", "Farmers", "Students", "Parents", "Teachers", "Health workers",
  "Small business owners", "Self-help groups", "Gig and delivery workers", "Local officials",
];

export default function StartPage() {
  return (
    <Ready>
      <Suspense>
        <Setup />
      </Suspense>
    </Ready>
  );
}

function Setup() {
  const { state, update } = useAro();
  const router = useRouter();
  const params = useSearchParams();
  const idea = state.idea;
  const only = params.get("step") as StepId | null;
  const editing = !!only && idea.confirmed && STEPS.includes(only);
  const [step, setStep] = useState<StepId>(editing ? only! : idea.confirmed ? "review" : "pitch");
  const [err, setErr] = useState("");
  const patch = (p: Partial<Idea>) => update((s) => ({ ...s, idea: { ...s.idea, ...p } }));

  useEffect(() => { if (editing) setStep(only!); }, [editing, only]);

  // Keep the assembled summary in step with the answers until the founder edits it by hand.
  useEffect(() => {
    if (!idea.summaryEdited) {
      const next = defaultSummary(idea);
      if (next !== idea.summary) patch({ summary: next });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idea.pitch, idea.problem, idea.users, idea.summaryEdited]);

  const idx = STEPS.indexOf(step);
  const go = (to: StepId) => { setErr(""); setStep(to); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const back = idx > 0 && !editing ? () => go(STEPS[idx - 1]) : undefined;
  const forward = () => (editing ? router.push("/") : go(STEPS[idx + 1]));

  const confirm = () => {
    if (!idea.name.trim()) { setErr("Give it a working name. You can change it any time."); return; }
    const sankalp = idea.sankalp.trim() || `I am building ${idea.name.trim()}${idea.users.trim() ? ` for ${idea.users.trim().toLowerCase()}` : ""}.`;
    update((s) => ({ ...s, idea: { ...s.idea, sankalp, confirmed: true } }));
    router.push("/");
  };

  const toggleWho = (w: string) => {
    const parts = idea.users.split(",").map((x) => x.trim()).filter(Boolean);
    const has = parts.some((p) => p.toLowerCase() === w.toLowerCase());
    patch({ users: (has ? parts.filter((p) => p.toLowerCase() !== w.toLowerCase()) : [...parts, w]).join(", ") });
  };
  const whoOn = (w: string) => idea.users.toLowerCase().split(",").map((x) => x.trim()).includes(w.toLowerCase());

  if (step === "pitch") {
    return (
      <StepFrame
        index={0} total={FLOW} title="What are you building?" hint="One or two lines, the way you would tell a friend."
        onNext={() => (idea.pitch.trim().length < 6 ? setErr("A few more words, so ARO has something to work with.") : forward())}
        nextLabel={editing ? "Save" : "Continue"} error={err}
      >
        <textarea autoFocus rows={3} className="field resize-none text-[18px] leading-relaxed" aria-label="What are you building"
          placeholder="A voice-first credit book for shopkeepers who would rather speak than type…"
          value={idea.pitch} onChange={(e) => patch({ pitch: e.target.value })}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && idea.pitch.trim().length >= 6) { e.preventDefault(); forward(); } }} />
      </StepFrame>
    );
  }

  if (step === "users") {
    return (
      <StepFrame index={1} total={FLOW} title="Who is it for?" hint="Tap any that fit, then add detail if you like." onBack={back} onNext={forward} nextLabel={editing ? "Save" : "Continue"}>
        <div className="flex flex-wrap gap-2">
          {WHO.map((w) => <Chip key={w} selected={whoOn(w)} onClick={() => toggleWho(w)}>{w}</Chip>)}
        </div>
        <input type="text" className="field mt-5" aria-label="Who is it for, in your words"
          placeholder="Where they live, what they do, what phone they hold…" value={idea.users} onChange={(e) => patch({ users: e.target.value })} />
      </StepFrame>
    );
  }

  if (step === "problem") {
    return (
      <StepFrame
        index={2} total={FLOW} title="What goes wrong for them today?" hint="A real moment helps more than a big statement."
        onBack={back} onNext={forward} nextLabel={editing ? "Save" : "Continue"} onSkip={editing ? undefined : forward} skipLabel="Not sure yet"
      >
        <textarea autoFocus rows={3} className="field resize-none text-[17px] leading-relaxed" aria-label="What goes wrong for them today"
          placeholder="They keep credit in a notebook, forget who owes what…" value={idea.problem} onChange={(e) => patch({ problem: e.target.value })} />
      </StepFrame>
    );
  }

  if (step === "progress") {
    return (
      <StepFrame index={3} total={FLOW} title="How far along are you?" hint="It only changes where your roadmap starts." onBack={back} onNext={forward} nextLabel={editing ? "Save" : "Continue"}>
        <div role="radiogroup" aria-label="How far along are you" className="grid gap-2 sm:grid-cols-2">
          {PROGRESS_STEPS.map((p) => {
            const on = idea.progress === p.id;
            return (
              <button key={p.id} type="button" role="radio" aria-checked={on} onClick={() => patch({ progress: p.id as Progress })}
                className={cn("rounded-2xl border px-4 py-3.5 text-left transition-colors", on ? "border-sage-700 bg-sage-100" : "border-sand-line bg-paper hover:border-sand-edge")}>
                <span className="block text-[16px] font-medium">{p.label}</span>
                <span className="block text-sm text-ink-muted">{p.line}</span>
              </button>
            );
          })}
        </div>
      </StepFrame>
    );
  }

  if (step === "context") {
    return (
      <StepFrame
        index={4} total={FLOW} title="Want ARO to know you faster?"
        hint="Bring what already exists about you, and skip some questions later."
        onBack={back} onNext={forward} nextLabel={editing ? "Done" : "Continue"}
        onSkip={editing ? undefined : () => { update((s) => ({ ...s, context: { ...s.context, skipped: true } })); forward(); }} skipLabel="Not now"
      >
        <ContextPanel initial={editing ? "assistant" : undefined} />
      </StepFrame>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Here is what I heard." lead="Give it a name, and you are in." />

      <div className="space-y-7">
        <Labelled label="What will you call it, for now?" htmlFor="name">
          <input id="name" type="text" autoFocus={!idea.name} className="field text-lg" placeholder="A working name is fine" value={idea.name} onChange={(e) => patch({ name: e.target.value })} />
        </Labelled>

        <Labelled label="Your Sankalp, in one line" htmlFor="sankalp" hint="What you are building and for whom. It sits at the centre of your mandala.">
          <textarea id="sankalp" rows={2} className="field font-display text-xl leading-snug" value={idea.sankalp}
            placeholder={`I am building ${idea.name.trim() || "this"} so that…`} onChange={(e) => patch({ sankalp: e.target.value })} />
        </Labelled>

        <Disclosure title="Your idea in one paragraph" className="rounded-2xl border border-sand-line bg-paper px-5 py-2">
          <div className="space-y-3 pb-3 pt-1">
            <textarea rows={4} className="field text-[15px] leading-relaxed" aria-label="Your idea in one paragraph" value={idea.summary}
              onChange={(e) => patch({ summary: e.target.value, summaryEdited: true })} />
            <p className="text-[13px] text-ink-muted">Put together from your answers by simple rules, not written by AI. Edit freely.</p>
            {idea.summaryEdited && (
              <button type="button" className="text-sm text-clay-700 underline underline-offset-4" onClick={() => patch({ summary: defaultSummary(idea), summaryEdited: false })}>Put back the assembled version</button>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              {(["pitch", "users", "problem", "progress", "context"] as StepId[]).map((s) => (
                <Button key={s} size="sm" variant="outline" onClick={() => go(s)}>
                  {{ pitch: "Change the idea", users: "Change who", problem: "Change the problem", progress: "Change progress", context: "Context", review: "" }[s]}
                </Button>
              ))}
            </div>
          </div>
        </Disclosure>

        {err && <InlineError>{err}</InlineError>}

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={confirm}>{idea.confirmed ? "Save and go back" : "Begin"}</Button>
          {!idea.confirmed && <Button variant="quiet" onClick={() => go("context")}>Back</Button>}
        </div>
      </div>
    </div>
  );
}
