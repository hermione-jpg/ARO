import type { AroState, ExperienceId } from "../types";
import type { Derived } from "../store";
import { EXPERIENCE_BY_ID } from "../data/content";
import { ASSUMPTIONS } from "./assumptions";
import { hasContext } from "./context";
import { EXPERIENCE_ORDER } from "./journey";

// One gentle nudge at a time, chosen by fixed rules. Each has a stable id so a dismissal sticks.
// Nudges never appear inside an experience, so they never interrupt a task.

export interface Nudge {
  id: string;
  text: string;
  action?: { label: string; href: string };
}

export interface NudgeInput {
  state: AroState;
  derived: Derived;
  path: string;
  lastActive?: string;
  now?: Date;
}

const HOUR = 3600_000;

export function nudgeFor({ state, derived, path, lastActive, now = new Date() }: NudgeInput): Nudge | null {
  if (path.startsWith("/experiences") || path === "/start" || state.sample) return null;
  const p = derived.progress;
  const seen = new Set(state.nudgesDismissed);
  const ok = (n: Nudge | null) => (n && !seen.has(n.id) ? n : null);
  const candidates: (Nudge | null)[] = [];

  if (!state.idea.confirmed) return null;

  // Welcome back after a day and a half away.
  if (lastActive) {
    const gap = now.getTime() - new Date(lastActive).getTime();
    if (gap > 36 * HOUR) {
      candidates.push({
        id: `back:${lastActive.slice(0, 10)}`,
        text: `Welcome back. Your place is saved. Next up: ${p.next.label.toLowerCase()}.`,
        action: { label: "Pick up here", href: p.next.href },
      });
    }
  }

  // A half-finished experience.
  const draftId = EXPERIENCE_ORDER.find((id) => state.drafts[id] && !state.experiences[id]) as ExperienceId | undefined;
  if (draftId) {
    candidates.push({
      id: `draft:${draftId}:${state.drafts[draftId]!.at.slice(0, 16)}`,
      text: `You left "${EXPERIENCE_BY_ID[draftId].title}" partway through. It is saved where you stopped.`,
      action: { label: "Continue", href: `/experiences/${draftId}` },
    });
  }

  // Context: offered once, early, and only before it would save the founder questions.
  if (!hasContext(state) && !state.experiences.hands && path === "/") {
    candidates.push({
      id: "context",
      text: "Already use ChatGPT or Claude? Bring a summary of yourself and skip some questions.",
      action: { label: "Bring my context", href: "/start?step=context" },
    });
  }

  // The problem line, which makes the breakdown sharper, once there is momentum.
  if (!state.idea.problem.trim() && p.doneCount >= 1) {
    candidates.push({
      id: "problem",
      text: "One line is missing: what goes wrong today for the people you picture? It sharpens your idea breakdown.",
      action: { label: "Add it", href: "/start?step=problem" },
    });
  }

  if (p.doneCount >= 3 && !p.raaste && path === "/") {
    candidates.push({
      id: "directions-open",
      text: "Directions are open. It is an early read, and it gets sharper with each experience you finish.",
      action: { label: "Have a look", href: "/directions" },
    });
  }

  if (path.startsWith("/idea")) {
    const runwayWeeks = Math.round(state.profile.runwayMonths * ASSUMPTIONS.weeksPerMonth);
    if (derived.fit.weeks > runwayWeeks && state.breakdown.scope !== "seed") {
      candidates.push({
        id: `scope-long:${state.breakdown.scope}:${state.profile.hours}`,
        text: `At ${state.profile.hours} hours a week this scope takes about ${derived.fit.weeks} weeks, longer than your ${state.profile.runwayMonths}-month runway. Seed is the smallest honest version.`,
      });
    }
  }

  if (path.startsWith("/roadmap") && state.roadmap && !state.roadmap.witness.name.trim()) {
    candidates.push({
      id: "sakshi",
      text: "Name a Sakshi at the bottom of this page: one person who will ask how it went.",
    });
  }

  if (state.roadmap && !Object.values(state.context.links).some(Boolean)) {
    candidates.push({
      id: "links-brief",
      text: "Add your LinkedIn or portfolio and it goes into your decision brief.",
      action: { label: "Add links", href: "/profile#context" },
    });
  }

  for (const c of candidates) {
    const n = ok(c);
    if (n) return n;
  }
  return null;
}
