import type { FitStatus, Idea, ProfileState, SkillFit, SkillId } from "../types";
import { skillLabel, SKILL_BY_ID } from "../data/content";
import type { Demonstrated } from "./evidence";
import type { Breakdown } from "./breakdown";
import { ASSUMPTIONS } from "./assumptions";
import { formatINR, joinList } from "../utils";

export function skillStatus(
  skill: SkillId,
  profile: Pick<ProfileState, "ratings">,
  demo: Partial<Record<SkillId, Demonstrated>>,
): { status: FitStatus; reason: string } {
  const rating = profile.ratings[skill];
  const d = demo[skill];
  if (d && rating !== "notyet") {
    return { status: "seen", reason: `Seen in an activity: ${d.evidence[0].text}` };
  }
  if (rating === "strong") return { status: "claimed", reason: "You said you can do this. Nothing here has tested it yet." };
  if (rating === "working") return { status: "learn", reason: "You can manage it with effort, so it is within reach." };
  if (rating === "learning") return { status: "learn", reason: "You said you want to learn this." };
  if (rating === "notyet") return { status: "support", reason: "You said this is not for you, for now." };
  if (d) return { status: "seen", reason: `Seen in an activity: ${d.evidence[0].text}` };
  return { status: "support", reason: "Not yet placed. Unknown counts as a gap until you say otherwise." };
}

export interface Constraint {
  id: string;
  label: string;
  detail: string;
  level: "ok" | "tight" | "short";
}

export interface FitResult {
  canDo: SkillFit[];
  canLearn: SkillFit[];
  needsSupport: SkillFit[];
  constraints: Constraint[];
  weeks: number;
}

export function computeFit(
  profile: ProfileState,
  demo: Partial<Record<SkillId, Demonstrated>>,
  b: Breakdown,
): FitResult {
  const fits: SkillFit[] = b.skills.map((s) => ({
    skill: s.id, need: s.need, ...skillStatus(s.id, profile, demo),
  }));
  const canDo = fits.filter((f) => f.status === "seen" || f.status === "claimed");
  const canLearn = fits.filter((f) => f.status === "learn");
  const needsSupport = fits.filter((f) => f.status === "support");

  const weeks = Math.ceil(b.hours / Math.max(1, profile.hours * ASSUMPTIONS.focusFactor));
  const runwayWeeks = Math.round(profile.runwayMonths * ASSUMPTIONS.weeksPerMonth);
  const ratio = runwayWeeks > 0 ? weeks / runwayWeeks : 9;

  const supportHours = needsSupport.reduce((a, f) => a + f.need * 12, 0);
  const cash = ASSUMPTIONS.baseCashINR + supportHours * ASSUMPTIONS.hourlyRateINR;

  const constraints: Constraint[] = [
    {
      id: "time", label: "Time",
      detail: `This scope is about ${b.hours} focused hours. At ${profile.hours} hours a week that is roughly ${weeks} weeks, against a runway of about ${runwayWeeks}.`,
      level: ratio <= 0.6 ? "ok" : ratio <= 1 ? "tight" : "short",
    },
    {
      id: "money", label: "Money",
      detail: `A rough out-of-pocket figure is ${formatINR(cash)} if you pay for the gaps. You said you can lose ${formatINR(profile.affordableLoss)}.`,
      level: cash <= profile.affordableLoss * 0.6 ? "ok" : cash <= profile.affordableLoss ? "tight" : "short",
    },
    {
      id: "access", label: "Access",
      detail: profile.network.length
        ? `You can reach ${joinList(profile.network.slice(0, 3).map((n) => n.toLowerCase()))}${profile.network.length > 3 ? " and more" : ""}.`
        : "You have not named anyone you can ask for help yet.",
      level: profile.network.length >= 3 ? "ok" : profile.network.length >= 1 ? "tight" : "short",
    },
  ];
  return { canDo, canLearn, needsSupport, constraints, weeks };
}

export const statusLabel: Record<FitStatus, string> = {
  seen: "Seen in an activity",
  claimed: "Self-reported",
  learn: "Within reach",
  support: "Needs support",
};

export const needWord = (n: number) => (n >= 6 ? "heavy" : n >= 3 ? "some" : "light");

export function skillNames(ids: SkillId[]) {
  return ids.map((i) => skillLabel(i).toLowerCase());
}

export function categoryOf(id: SkillId) {
  return SKILL_BY_ID[id].category;
}

export function ideaIsReady(idea: Idea) {
  return idea.pitch.trim().length > 3 && idea.problem.trim().length > 3;
}
