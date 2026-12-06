import type { AroState, ExperienceId } from "../types";
import { EXPERIENCES } from "../data/content";
import { applyState } from "./breakdown";
import { observationsFor } from "./evidence";
import { skillStatus } from "./fit";
import { skillLabel } from "../data/content";

export const EXPERIENCE_ORDER: ExperienceId[] = ["hands", "bazaar", "knot", "loom", "petals"];

export interface Next {
  href: string;
  label: string;
  line: string;
}

export interface Progress {
  sankalp: boolean;
  done: Record<ExperienceId, boolean>;
  doneCount: number;
  beej: boolean;
  raaste: boolean;
  naksha: boolean;
  next: Next;
  /** 0 to 1 across the whole journey. */
  overall: number;
}

export function journeyProgress(s: AroState): Progress {
  const done = Object.fromEntries(EXPERIENCE_ORDER.map((id) => [id, !!s.experiences[id]])) as Record<ExperienceId, boolean>;
  const doneCount = EXPERIENCE_ORDER.filter((id) => done[id]).length;
  const sankalp = s.idea.confirmed;
  const beej = s.breakdown.confirmed;
  const raaste = !!s.chosenDirection;
  const naksha = !!s.roadmap;

  let next: Next;
  const undone = EXPERIENCE_ORDER.find((id) => !done[id]);
  if (!sankalp) next = { href: "/start", label: "Name your idea", line: "Start with the idea in your own words." };
  else if (undone) {
    const m = EXPERIENCES.find((e) => e.id === undone)!;
    next = { href: `/experiences/${undone}`, label: m.title, line: m.line };
  } else if (!beej) next = { href: "/idea", label: "Break down your idea", line: "See what it is made of and decide how big to start." };
  else if (!raaste) next = { href: "/directions", label: "Compare your directions", line: "Three ways to take the same idea forward." };
  else if (!naksha) next = { href: "/roadmap", label: "Make your roadmap", line: "Turn the direction you chose into steps." };
  else next = { href: "/roadmap", label: "Open your roadmap", line: "Update it as you learn." };

  const parts = [sankalp, ...EXPERIENCE_ORDER.map((i) => done[i]), beej, raaste, naksha];
  return { sankalp, done, doneCount, beej, raaste, naksha, next, overall: parts.filter(Boolean).length / parts.length };
}

export type StageId = "idea" | "self" | "shape" | "choose" | "plan";

export interface Stage {
  id: StageId;
  label: string;
  deva: string;
  href: string;
  done: boolean;
  /** Worth opening now. Locked stages stay visible but quiet. */
  open: boolean;
  /** Why it is not open yet, in a few words. */
  lockedBecause?: string;
  detail?: string;
}

/** The journey as five stages, so the home screen can show one at a time. */
export function journeyStages(s: AroState): { stages: Stage[]; current: StageId } {
  const p = journeyProgress(s);
  const hands = p.done.hands;
  const stages: Stage[] = [
    { id: "idea", label: "Your idea", deva: "संकल्प", href: "/start", done: p.sankalp, open: true },
    { id: "self", label: "Know yourself", deva: "आईना", href: p.next.href.startsWith("/experiences") ? p.next.href : "/experiences/hands", done: p.doneCount === 5, open: p.sankalp, lockedBecause: "after your idea", detail: `${p.doneCount} of 5` },
    { id: "shape", label: "Shape the idea", deva: "बीज", href: "/idea", done: p.beej, open: p.sankalp && hands, lockedBecause: "after Open your hands" },
    { id: "choose", label: "Choose a way", deva: "रास्ते", href: "/directions", done: p.raaste, open: p.sankalp && hands, lockedBecause: "after Open your hands" },
    { id: "plan", label: "Your roadmap", deva: "नक्शा", href: "/roadmap", done: p.naksha, open: p.raaste, lockedBecause: "after you choose a way" },
  ];
  const current = (stages.find((x) => !x.done) ?? stages[stages.length - 1]).id;
  return { stages, current };
}

/** What ARO still cannot tell. Shown in the profile so gaps are visible, not hidden. */
export function unknowns(s: AroState): string[] {
  const out: string[] = [];
  const p = journeyProgress(s);
  const askMap: Record<ExperienceId, string> = {
    hands: "Your skills, resources and working preferences are not placed yet.",
    bazaar: "How you prioritise and adapt under pressure has not been seen.",
    knot: "How you take a messy problem apart has not been seen.",
    loom: "How you shape and scope a first version has not been seen.",
    petals: "What draws you toward the work and what you would avoid is unread.",
  };
  for (const id of EXPERIENCE_ORDER) if (!p.done[id]) out.push(askMap[id]);

  const { demo } = observationsFor(s);
  const b = applyState(s.idea, s.breakdown);
  const unrated = b.skills.filter((k) => !s.profile.ratings[k.id] && !demo[k.id]).slice(0, 3).map((k) => skillLabel(k.id).toLowerCase());
  if (unrated.length) out.push(`You have not placed ${unrated.join(", ")}, and your idea leans on them.`);

  const claimedBuild = b.skills.filter((k) => skillStatus(k.id, s.profile, demo).status === "claimed" && !["prioritise", "adapt", "analysis", "systems", "product", "scoping"].includes(k.id));
  if (claimedBuild.length) out.push("Skills like design, building or selling are self-reported. No activity here can test them yet.");
  if (s.experiences.petals) out.push("The motivation reading is one afternoon. It will move with the day and the mood.");
  out.push("Nobody outside this app has tested the idea yet. That is the biggest unknown of all.");
  return out.slice(0, 6);
}
