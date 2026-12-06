"use client";

import { useState } from "react";
import { Minus, Plus, Sparkles } from "lucide-react";
import { Deck } from "./Deck";
import { Button, Chip, Slider } from "@/components/ui/ui";
import { StepFrame } from "@/components/ui/Steps";
import { Diya } from "@/components/brand/Marks";
import { useAro } from "@/lib/store";
import { useDraft, type ExperienceProps } from "@/lib/useDraft";
import { AIMS, INTERESTS, NETWORK, RATING_ZONES, SKILL_BY_ID, SORT_SKILLS } from "@/lib/data/content";
import { suggestFromText, suggestedRating } from "@/lib/engine/context";
import type { AimId, HandsResult, SelfRating, SkillId } from "@/lib/types";
import { cn, formatINR, sum } from "@/lib/utils";

const LOSS_STEPS = [0, 5000, 10000, 25000, 50000, 100000, 200000, 500000];
const AIM_TOTAL = 8;
const MIN_PLACED = 6;

type Prefs = HandsResult["prefs"];
const STYLE: { key: keyof Prefs; q: string; left: string; right: string }[] = [
  { key: "pace", q: "Your pace", left: "Steady and planned", right: "Bursts and sprints" },
  { key: "company", q: "Your company", left: "Mostly alone", right: "With others" },
  { key: "structure", q: "Your way in", left: "Plan first", right: "Work it out as I go" },
];
const STYLE_VALUES = [15, 50, 85];
const nearest = (v: number) => STYLE_VALUES.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));

interface Data {
  ratings: Partial<Record<SkillId, SelfRating>>;
  network: string[];
  interests: string[];
  hours: number;
  runway: number;
  lossIdx: number;
  prefs: Prefs;
  aims: Record<AimId, number>;
}

export default function Hands({ onComplete, onExit, total, kicker }: ExperienceProps<Omit<HandsResult, "reflection">>) {
  const { state } = useAro();
  const p = state.profile;
  const imp = state.context.imported?.parsed;
  const fresh = !state.experiences.hands;
  const hints = suggestFromText(`${state.context.bio} ${imp?.about ?? ""} ${state.idea.pitch} ${state.idea.users}`);

  const { data, set, step, setStep } = useDraft<Data>("hands", () => ({
    ratings: p.ratings,
    network: fresh && imp?.network.length ? imp.network : p.network,
    interests: fresh && imp?.interests.length ? imp.interests.slice(0, 5) : p.interests,
    hours: fresh && imp?.hours ? imp.hours : p.hours,
    runway: p.runwayMonths,
    lossIdx: Math.max(0, LOSS_STEPS.findIndex((v) => v >= p.affordableLoss)),
    prefs: { pace: nearest(p.prefs.pace), company: nearest(p.prefs.company), structure: nearest(p.prefs.structure) },
    aims: p.aims,
  }));

  const [deckKey, setDeckKey] = useState(0);
  const placed = SORT_SKILLS.filter((s) => data.ratings[s]).length;
  const aimsUsed = sum(Object.values(data.aims));
  const suggestions = SORT_SKILLS.map((id) => ({ id, ...suggestedRating(state, id) })).filter((x) => x.rating);
  const unplacedSuggestions = suggestions.filter((x) => !data.ratings[x.id]);

  const toggle = (key: "network" | "interests", v: string, max?: number) => {
    const list = data[key];
    if (list.includes(v)) set({ [key]: list.filter((x) => x !== v) } as Partial<Data>);
    else if (!max || list.length < max) set({ [key]: [...list, v] } as Partial<Data>);
  };

  const finish = () => onComplete({
    ratings: data.ratings, network: data.network, interests: data.interests, hours: data.hours, runwayMonths: data.runway,
    affordableLoss: LOSS_STEPS[data.lossIdx], prefs: data.prefs, aims: data.aims,
  });

  const frame = { total, kicker, onBack: step === 0 ? onExit : () => setStep(step - 1) };

  if (step === 0) {
    const ready = placed >= MIN_PLACED;
    return (
      <StepFrame {...frame} index={0} title="Where does each skill sit for you?"
        hint="Tap where it honestly belongs. Leave out any you cannot judge."
        why="These are your own words, and ARO keeps them apart from anything it sees you do. They decide which parts of your idea you could take on yourself."
        onNext={() => setStep(1)} nextDisabled={!ready} nextLabel={ready ? "Continue" : `Place ${MIN_PLACED - placed} more`}
      >
        {unplacedSuggestions.length > 1 && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sage-300 bg-sage-100/70 px-4 py-3 text-[15px] text-sage-800">
            <span className="inline-flex items-center gap-2"><Sparkles size={15} aria-hidden /> {unplacedSuggestions[0].from} suggested {unplacedSuggestions.length} placements.</span>
            <Button size="sm" variant="sage" onClick={() => { set((d) => ({ ratings: { ...d.ratings, ...Object.fromEntries(unplacedSuggestions.map((x) => [x.id, x.rating])) } })); setDeckKey((k) => k + 1); }}>
              Use them, then check
            </Button>
          </div>
        )}
        <Deck
          key={deckKey}
          items={SORT_SKILLS.map((id) => ({ id, text: SKILL_BY_ID[id].label, sub: SKILL_BY_ID[id].blurb }))}
          options={RATING_ZONES.map((z) => ({ id: z.id, label: z.label, hint: z.hint }))}
          value={data.ratings as Record<string, string>}
          onChange={(n) => set({ ratings: n as Data["ratings"] })}
          suggest={(id) => {
            const s = suggestedRating(state, id as SkillId);
            if (s.rating) return { option: s.rating, note: `${s.from} suggests: ${RATING_ZONES.find((z) => z.id === s.rating)!.label.toLowerCase()}` };
            if (s.mentioned) return { note: "Your own words mention this" };
            return undefined;
          }}
          skipLabel="I cannot judge this one"
        />
      </StepFrame>
    );
  }

  if (step === 1) {
    return (
      <StepFrame {...frame} index={1} title="Who could you call this month?" hint="Anyone you could ask for a favour. Tap all that fit." onNext={() => setStep(2)}
        onSkip={data.network.length ? undefined : () => setStep(2)} skipLabel="No one yet">
        <div className="flex flex-wrap gap-2">
          {NETWORK.map((n) => <Chip key={n} selected={data.network.includes(n)} onClick={() => toggle("network", n)}>{n}</Chip>)}
        </div>
      </StepFrame>
    );
  }

  if (step === 2) {
    return (
      <StepFrame {...frame} index={2} title="What pulls at you?" hint={`Up to five areas you would keep at, even when it is slow. ${data.interests.length} of 5.`} onNext={() => setStep(3)}>
        <div className="flex flex-wrap gap-2">
          {INTERESTS.map((n) => {
            const on = data.interests.includes(n);
            const hinted = !on && hints.interests.includes(n);
            return (
              <Chip key={n} selected={on} disabled={!on && data.interests.length >= 5} onClick={() => toggle("interests", n, 5)}
                className={cn(hinted && "border-sage-500 ring-2 ring-sage-200")}>
                {n}
              </Chip>
            );
          })}
        </div>
        {hints.interests.some((n) => !data.interests.includes(n)) && <p className="mt-4 text-sm text-ink-muted">Outlined ones come up in your own words.</p>}
      </StepFrame>
    );
  }

  if (step === 3) {
    return (
      <StepFrame {...frame} index={3} title="How much time can you give?" hint="A little conservative is better. A smaller number you keep beats a big one you do not." onNext={() => setStep(4)}>
        <div className="space-y-8 rounded-2xl border border-sand-line bg-paper px-5 py-6">
          <Slider label="Hours a week" min={2} max={40} value={data.hours} onChange={(n) => set({ hours: n })} format={(n) => `${n} hours`} left="2" right="40" />
          <Slider label="For how many months" min={1} max={24} value={data.runway} onChange={(n) => set({ runway: n })} format={(n) => `${n} ${n === 1 ? "month" : "months"}`} left="1" right="24" />
        </div>
        {fresh && imp?.hours && data.hours === imp.hours && <p className="mt-3 text-sm text-ink-muted">Hours started from your assistant&apos;s answer. Move it if it is off.</p>}
      </StepFrame>
    );
  }

  if (step === 4) {
    return (
      <StepFrame {...frame} index={4} title="What could you lose without losing sleep?"
        hint="Not a budget to spend. A limit to protect."
        why="This is affordable loss, from effectuation: experienced founders often decide what they can afford to lose before they forecast anything. ARO checks every direction against it."
        onNext={() => setStep(5)}>
        <div className="rounded-2xl border border-sand-line bg-paper px-5 py-7 text-center">
          <p className="font-display text-[2.6rem] leading-none text-clay-700 tabular-nums">{formatINR(LOSS_STEPS[data.lossIdx])}</p>
          <input type="range" min={0} max={LOSS_STEPS.length - 1} value={data.lossIdx} onChange={(e) => set({ lossIdx: Number(e.target.value) })}
            aria-label="Money you could lose without losing sleep" className="mt-6 h-2 w-full cursor-pointer appearance-none rounded-full bg-sand-deep" />
          <div className="mt-1 flex justify-between text-xs text-ink-muted"><span>Nothing</span><span>₹5 lakh</span></div>
        </div>
      </StepFrame>
    );
  }

  if (step === 5) {
    return (
      <StepFrame {...frame} index={5} title="How do you like to work?" hint="Pick a side, or the middle if it depends." onNext={() => setStep(6)}>
        <div className="space-y-5">
          {STYLE.map((st) => (
            <div key={st.key}>
              <p className="mb-2 text-sm font-medium text-ink-soft">{st.q}</p>
              <div className="grid grid-cols-[1fr_auto_1fr] gap-2" role="radiogroup" aria-label={st.q}>
                {[{ v: 15, label: st.left }, { v: 50, label: "Depends" }, { v: 85, label: st.right }].map((o) => {
                  const on = data.prefs[st.key] === o.v;
                  return (
                    <button key={o.v} type="button" role="radio" aria-checked={on} onClick={() => set((d) => ({ prefs: { ...d.prefs, [st.key]: o.v } }))}
                      className={cn("rounded-2xl border px-3 py-3 text-[15px] transition-colors", o.v === 50 ? "px-4 text-ink-muted" : "", on ? "border-sage-700 bg-sage-100 text-ink" : "border-sand-line bg-paper hover:border-sand-edge")}>
                      {o.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </StepFrame>
    );
  }

  const left = AIM_TOTAL - aimsUsed;
  return (
    <StepFrame {...frame} index={6} title="What must this give you?"
      hint={left === 0 ? "All eight diyas placed." : `Place ${left} more ${left === 1 ? "diya" : "diyas"} across the four aims.`}
      why="Indian thought names four aims of a life: Dharma, Artha, Kama and Moksha. Each way forward leans toward some more than others, and ARO shows which fits what you asked for."
      onNext={finish} nextDisabled={left !== 0} nextLabel="Finish">
      <ul className="space-y-2.5">
        {AIMS.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-sand-line bg-paper px-4 py-3.5">
            <div className="min-w-[9rem] flex-1">
              <p className="flex items-baseline gap-2"><span className="font-display text-xl">{a.name}</span><span className="deva text-clay-600" aria-hidden>{a.deva}</span></p>
              <p className="text-sm text-ink-muted">{a.gloss}</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" aria-label={`Remove a diya from ${a.name}`} disabled={data.aims[a.id] === 0}
                onClick={() => set((d) => ({ aims: { ...d.aims, [a.id]: d.aims[a.id] - 1 } }))}
                className="grid h-9 w-9 place-items-center rounded-full border border-sand-edge text-ink-soft hover:bg-sand disabled:opacity-30"><Minus size={15} /></button>
              <div className="flex min-w-[7.5rem] items-center gap-0.5" aria-label={`${data.aims[a.id]} diyas`}>
                {Array.from({ length: data.aims[a.id] }).map((_, i) => <Diya key={i} size={22} />)}
                {data.aims[a.id] === 0 && <span className="text-sm text-ink-muted">none</span>}
              </div>
              <button type="button" aria-label={`Add a diya to ${a.name}`} disabled={aimsUsed >= AIM_TOTAL}
                onClick={() => set((d) => ({ aims: { ...d.aims, [a.id]: d.aims[a.id] + 1 } }))}
                className="grid h-9 w-9 place-items-center rounded-full border border-sand-edge text-ink-soft hover:bg-sand disabled:opacity-30"><Plus size={15} /></button>
            </div>
          </li>
        ))}
      </ul>
    </StepFrame>
  );
}
