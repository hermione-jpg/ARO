"use client";

import { useState } from "react";
import { StepFrame } from "@/components/ui/Steps";
import { useDraft, type ExperienceProps } from "@/lib/useDraft";
import {
  DndContext, MouseSensor, TouchSensor, KeyboardSensor, closestCenter, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronDown, ChevronUp, GripVertical, Plus, Scissors, X } from "lucide-react";
import { Button } from "@/components/ui/ui";
import { useAro } from "@/lib/store";
import { LOOM, type LoomBlock } from "@/lib/data/scenarios";
import type { LoomResult } from "@/lib/types";
import { cn } from "@/lib/utils";

type Phase = "weave" | "snap";

function Step({
  block, index, last, phase, onUp, onDown, onRemove, over,
}: { block: LoomBlock; index: number; last: boolean; phase: Phase; onUp: () => void; onDown: () => void; onRemove: () => void; over: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });
  const core = block.id === "core";
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition, opacity: isDragging ? 0.6 : 1 }}
      className={cn("flex items-center gap-3 rounded-2xl border bg-paper px-3 py-2.5 shadow-soft", core ? "border-clay-400" : "border-sand-line", isDragging && "z-10 shadow-lift")}
    >
      <button type="button" {...attributes} {...listeners} aria-label={`Drag ${block.label}`} className="cursor-grab touch-none rounded-lg p-1.5 text-ink-muted hover:bg-sand active:cursor-grabbing">
        <GripVertical size={17} />
      </button>
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sand-deep text-sm tabular-nums">{index + 1}</span>
      <div className="min-w-0 flex-1">
        <p className="font-display text-[1.05rem] leading-tight">{block.label}</p>
        <p className="text-[13px] text-ink-muted">{block.hint}</p>
      </div>
      <span className="hidden items-center gap-1 text-xs text-ink-muted sm:flex" aria-label={`${block.cost} ${block.cost === 1 ? "thread" : "threads"}`}>
        {Array.from({ length: block.cost }).map((_, i) => <span key={i} className="h-2 w-5 rounded-full bg-sage-500" />)}
      </span>
      <div className="flex items-center">
        <button type="button" onClick={onUp} disabled={index === 0} aria-label={`Move ${block.label} up`} className="rounded-lg p-1.5 text-ink-soft hover:bg-sand disabled:opacity-25"><ChevronUp size={16} /></button>
        <button type="button" onClick={onDown} disabled={last} aria-label={`Move ${block.label} down`} className="rounded-lg p-1.5 text-ink-soft hover:bg-sand disabled:opacity-25"><ChevronDown size={16} /></button>
        {phase === "snap" ? (
          <Button size="sm" variant={over ? "primary" : "outline"} onClick={onRemove} aria-label={`Cut ${block.label}`}><Scissors size={14} aria-hidden /> Cut</Button>
        ) : (
          <button type="button" onClick={onRemove} aria-label={`Remove ${block.label}`} className="rounded-lg p-1.5 text-ink-soft hover:bg-clay-100 hover:text-clay-700"><X size={16} /></button>
        )}
      </div>
    </li>
  );
}

export default function Loom({ onComplete, onExit, total, kicker }: ExperienceProps<Omit<LoomResult, "reflection">>) {
  const { state } = useAro();
  const name = state.idea.name.trim();
  const blocks: LoomBlock[] = LOOM.blocks.map((b) => (b.id === "core" ? { ...b, label: name ? `The core moment of ${name}` : b.label, hint: name ? `The thing ${name} exists to do.` : b.hint } : b));
  const byId = Object.fromEntries(blocks.map((b) => [b.id, b]));

  const { data, set, step, setStep } = useDraft<{ flow: string[]; firstFlow: string[]; removed?: string; success: string }>(
    "loom", () => ({ flow: [], firstFlow: [], removed: undefined, success: "" }),
  );
  const [err, setErr] = useState("");
  const phase: Phase = step === 0 ? "weave" : "snap";
  const flow = data.flow;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const budget = phase === "weave" ? LOOM.budget : LOOM.cutTo;
  const used = flow.reduce((a, id) => a + byId[id].cost, 0);
  const over = used > budget;
  const frame = { total, kicker, error: err, onBack: step === 0 ? onExit : () => { setErr(""); setStep(step - 1); } };

  const setFlow = (f: string[]) => set({ flow: f });
  const move = (i: number, d: number) => setFlow(arrayMove(flow, i, i + d));
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    setFlow(arrayMove(flow, flow.indexOf(String(e.active.id)), flow.indexOf(String(e.over.id))));
  };
  const add = (id: string) => {
    if (used + byId[id].cost > budget) { setErr(`That needs ${byId[id].cost} threads and you have ${budget - used} left. Remove something first.`); return; }
    setErr(""); setFlow([...flow, id]);
  };
  const remove = (id: string) => {
    set((d) => ({ flow: d.flow.filter((f) => f !== id), removed: phase === "snap" && !d.removed ? id : d.removed }));
    setErr("");
  };

  const toSnap = () => {
    if (flow.length < 3) { setErr("Weave at least three steps."); return; }
    setErr(""); set({ firstFlow: flow, removed: undefined }); setStep(1);
  };

  if (step === 2) {
    return (
      <StepFrame {...frame} index={2} title="What should a first user leave with?" hint="One line. It sharpens everything after this."
        onNext={() => onComplete({ flow: data.firstFlow, trimmed: data.flow, removed: data.removed, success: data.success.trim() })}
        nextLabel="Finish" onSkip={data.success.trim() ? undefined : () => onComplete({ flow: data.firstFlow, trimmed: data.flow, removed: data.removed, success: "" })} skipLabel="Skip">
        <input autoFocus type="text" className="field text-[17px]" aria-label="What a first user should leave with" value={data.success} onChange={(e) => set({ success: e.target.value })} placeholder="They…" />
      </StepFrame>
    );
  }

  return (
    <StepFrame {...frame} index={step} title={phase === "weave" ? "Weave a new user's first minutes." : "A thread snaps."}
      hint={phase === "weave" ? `Add steps in order. You have ${LOOM.budget} threads.` : `Your budget drops to ${LOOM.cutTo}. Cut until it fits.`}
      why={phase === "weave" ? "This looks at product thinking and scope: what you put first, and which heavy steps you hold back." : undefined}
      onNext={phase === "weave" ? toSnap : () => {
        if (over) { setErr(`Still ${used - budget} over. Cut one more.`); return; }
        if (!data.removed) { setErr("Cut a thread first. The budget has dropped."); return; }
        setErr(""); setStep(2);
      }}
      nextLabel={phase === "weave" ? "Weave it" : "Continue"}>
      <div className="flex items-center justify-between gap-4 rounded-2xl border border-sand-line bg-paper px-4 py-3">
        <div className="flex items-center gap-1.5" aria-hidden>
          {Array.from({ length: budget }).map((_, i) => <span key={i} className={cn("h-2.5 w-7 rounded-full transition-colors", i < used ? (over ? "bg-clay-500" : "bg-sage-600") : "bg-sand-line")} />)}
        </div>
        <p role="status" className={cn("text-sm", over ? "font-medium text-clay-700" : "text-ink-soft")}>{used} of {budget}{over ? ", over" : ""}</p>
      </div>

      {phase === "weave" && (
        <div className="mt-5 flex flex-wrap gap-2">
          {blocks.filter((b) => !flow.includes(b.id)).map((b) => (
            <button key={b.id} type="button" onClick={() => add(b.id)} title={b.hint}
              className={cn("inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-colors", b.id === "core" ? "border-clay-400 bg-clay-100/60 hover:bg-clay-100" : "border-sand-line bg-paper hover:border-sage-600")}>
              <Plus size={13} aria-hidden /> {b.label.length > 34 ? "The core moment" : b.label}
              <span className="text-xs text-ink-muted">{b.cost === 2 ? "2" : "1"}</span>
            </button>
          ))}
        </div>
      )}

      <div className="mt-5">
        {flow.length === 0 ? (
          <div className="jaali rounded-2xl border border-dashed border-sand-edge px-6 py-10 text-center text-ink-muted">Tap a step above to start weaving.</div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={flow} strategy={verticalListSortingStrategy}>
              <ol className="space-y-2">
                {flow.map((id, i) => (
                  <Step key={id} block={byId[id]} index={i} last={i === flow.length - 1} phase={phase} over={over}
                    onUp={() => move(i, -1)} onDown={() => move(i, 1)} onRemove={() => remove(id)} />
                ))}
              </ol>
            </SortableContext>
          </DndContext>
        )}
      </div>
    </StepFrame>
  );
}
