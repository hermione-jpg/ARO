import type { AimId, Direction, DirectionKey, Idea, ProfileState, SkillId } from "../types";
import { skillLabel } from "../data/content";
import type { Demonstrated } from "./evidence";
import { subset, type Breakdown } from "./breakdown";
import { ASSUMPTIONS } from "./assumptions";
import { skillStatus } from "./fit";
import { clamp, formatINR, joinList } from "../utils";

// Three ways to take the SAME idea forward. Everything here is rules plus the
// placeholder numbers in assumptions.ts. Nothing is predicted by a model.

const AIM_AFFINITY: Record<DirectionKey, Record<AimId, number>> = {
  solo: { dharma: 1, artha: 1, kama: 2, moksha: 3 },
  learn: { dharma: 2, artha: 1, kama: 3, moksha: 2 },
  pair: { dharma: 3, artha: 2, kama: 1, moksha: 1 },
};

const SKILL_WORTH = { seen: 1, claimed: 0.9, learn: 0.55, support: 0 } as const;

export interface DirectionContext {
  idea: Idea;
  profile: ProfileState;
  demo: Partial<Record<SkillId, Demonstrated>>;
  breakdown: Breakdown;
}

function names(ids: SkillId[]) {
  return ids.map((i) => skillLabel(i).toLowerCase());
}

export function generateDirections(ctx: DirectionContext): Direction[] {
  const { idea, profile, demo, breakdown } = ctx;
  const all = breakdown.all;
  const coreIds = all.filter((c) => c.tier === "core").map((c) => c.id);
  const extendIds = all.filter((c) => c.tier !== "later").map((c) => c.id);
  const customOn = all.filter((c) => c.custom && breakdown.isOn(c.id)).map((c) => c.id);

  const statusOf = (s: SkillId) => skillStatus(s, profile, demo).status;
  const strengths = Object.entries(demo)
    .filter(([, d]) => d)
    .map(([id]) => id as SkillId);

  const build = (key: DirectionKey): Direction => {
    const ids = key === "solo" ? [...coreIds, ...customOn] : key === "learn" ? [...extendIds, ...customOn] : [...new Set([...breakdown.active.map((c) => c.id), ...extendIds])];
    const sub = subset(breakdown, idea, ids);
    const needed = sub.skills;
    const total = needed.reduce((a, s) => a + s.need, 0) || 1;

    const independent = needed.filter((s) => ["seen", "claimed"].includes(statusOf(s.id))).map((s) => s.id);
    const learnable = needed.filter((s) => statusOf(s.id) === "learn").map((s) => s.id);
    const gaps = needed.filter((s) => statusOf(s.id) === "support").map((s) => s.id);

    const learn = key === "learn" ? [...learnable, ...gaps.filter((g) => profile.ratings[g] !== "notyet").slice(0, 2)] : key === "solo" ? learnable.slice(0, 2) : [];
    const outsource = key === "solo" ? gaps.filter((g) => !learn.includes(g)) : key === "learn" ? gaps.filter((g) => !learn.includes(g)) : gaps.concat(learnable.slice(0, 1));

    // Coverage: how much of the skill demand is covered by what you hold.
    let covered = 0;
    for (const s of needed) {
      const st = statusOf(s.id);
      let w: number = SKILL_WORTH[st];
      if (key === "pair" && st === "support") w = 0.85;
      if (key === "learn" && (st === "learn" || (st === "support" && learn.includes(s.id)))) w = Math.max(w, 0.7);
      covered += w * s.need;
    }
    const coverage = Math.round((covered / total) * 100);

    // Hours, with learning overhead or partner share.
    let hours = sub.hours;
    if (key === "learn") hours += learn.length * ASSUMPTIONS.learnHoursPerSkill;
    let partnerHours = 0;
    if (key === "pair") {
      const gapSet = new Set([...gaps, ...learnable.slice(0, 1)]);
      for (const c of sub.active) {
        const lead = [...c.skills].sort((a, b) => b.weight - a.weight)[0]?.id;
        if (lead && gapSet.has(lead)) partnerHours += ASSUMPTIONS.sizeHours[c.size] * ASSUMPTIONS.partnerShare;
      }
    }
    const myHours = Math.round(hours - partnerHours);
    const weeks = Math.max(4, Math.ceil(myHours / Math.max(1, profile.hours * ASSUMPTIONS.focusFactor)));
    const runwayWeeks = Math.max(1, Math.round(profile.runwayMonths * ASSUMPTIONS.weeksPerMonth));
    const r = weeks / runwayWeeks;
    const time = Math.round(r <= 0.5 ? 92 : r <= 1 ? 92 - (r - 0.5) * 100 : clamp(42 - (r - 1) * 40, 5, 42));

    // Cash.
    const paidHours = key === "pair" ? partnerHours * 0.35 : outsource.reduce((a, s) => a + (needed.find((n) => n.id === s)?.need ?? 0) * 12, 0);
    const cash = Math.round(ASSUMPTIONS.baseCashINR + paidHours * ASSUMPTIONS.hourlyRateINR);
    const al = profile.affordableLoss;
    const money = al <= 0 ? 5 : Math.round(cash <= al ? 100 - (cash / al) * 45 : clamp(40 - ((cash - al) / al) * 40, 5, 40));

    // Learning you asked for.
    const wanted = learn.filter((s) => profile.ratings[s] === "learning" || profile.ratings[s] === "working").length;
    const learning = key === "learn" ? (learn.length ? Math.round((wanted / learn.length) * 100) : 60) : key === "solo" ? 70 : 60;

    const aims = AIM_AFFINITY[key];
    const weights = profile.aims;
    const wTotal = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
    const aimFit = Math.round((Object.entries(aims).reduce((a, [k, v]) => a + (weights[k as AimId] ?? 0) * v, 0) / (wTotal * 3)) * 100);

    const fit = Math.round(coverage * 0.4 + time * 0.25 + money * 0.2 + learning * 0.15);
    const complexity = clamp(Math.round(hours / 130) + (needed.length > 9 ? 1 : 0), 1, 5) as 1 | 2 | 3 | 4 | 5;

    const strongNames = names(strengths.slice(0, 2));
    const why: string[] = [];
    const meta: Record<DirectionKey, Pick<Direction, "title" | "line">> = {
      solo: { title: "Build a narrow prototype yourself", line: "Do the smallest real version alone, by hand where you can, and learn from ten users." },
      learn: { title: "Learn as you build, in stages", line: "Take on the skills this idea needs one at a time, and grow the product as you grow." },
      pair: { title: "Build it with a complementary partner", line: "Find someone who owns the part you do not, and take the whole idea further, sooner." },
    };

    if (key === "solo") {
      why.push(strongNames.length ? `The activities showed ${joinList(strongNames)}, which matter most when you are on your own with limited time.` : "It needs the fewest outside hands, so you can start this week.");
      why.push(`It keeps the work to ${sub.active.length} pieces, about ${sub.hours} focused hours.`);
      if (profile.affordableLoss < 30000) why.push(`Your affordable loss is ${formatINR(al)}, and this path keeps cash out the door low.`);
    }
    if (key === "learn") {
      const wantNames = names(learn.filter((s) => profile.ratings[s] === "learning" || profile.ratings[s] === "working").slice(0, 2));
      why.push(wantNames.length ? `You said you want to learn ${joinList(wantNames)}, and this idea asks for exactly that.` : "It spreads the learning across the build, so nothing has to be mastered before you begin.");
      why.push(`You have about ${runwayWeeks} weeks of runway. This path takes roughly ${weeks}.`);
      why.push("The moves you make along the way build skills you keep after this idea.");
    }
    if (key === "pair") {
      why.push(gaps.length ? `The biggest gaps, ${joinList(names(gaps.slice(0, 2)))}, are the ones a partner can own.` : "A partner would speed things up, even though you have most of the skills covered.");
      const net = profile.network.filter((n) => /developer|builder|designer|expert|mentor/i.test(n));
      why.push(net.length ? `You already know ${joinList(net.slice(0, 2).map((n) => n.toLowerCase()))}, which is a place to start looking.` : "You have not named anyone yet who could be a partner, so the first job is finding them.");
      why.push("It reaches the full idea soonest, and the work is shared.");
    }

    const tradeoffs: Record<DirectionKey, string[]> = {
      solo: [
        "You carry every task, so one stuck gap can stall the whole pilot.",
        "The first version is small and partly manual. Some users will want more.",
        "You give up speed on the parts that need technical depth.",
      ],
      learn: [
        "It is slower. Learning time comes before shipping time.",
        "You risk spending months on skills before testing the idea with users.",
        "Quality in the early build may be uneven.",
      ],
      pair: [
        "You share ownership, decisions and, later, equity or income.",
        "Finding the right person takes time, and the wrong one costs more.",
        "You depend on someone else's pace and commitment.",
      ],
    };
    const partnerGaps = gaps.concat(learnable.slice(0, 1));
    const partnerProfile = key === "pair"
      ? partnerGaps.length
        ? `Someone strong in ${joinList(names(partnerGaps.slice(0, 3)))}, who can give about ${Math.max(4, Math.round(profile.hours * 0.7))} hours a week.`
        : "Someone who shares your belief in the problem and has time to give."
      : undefined;

    const budgetNote =
      key === "pair"
        ? `About ${formatINR(cash)} out of pocket, mostly pilot costs. A partner may ask for equity or a small fee.`
        : `About ${formatINR(cash)} out of pocket${outsource.length ? ", including paid help for the gaps" : ""}. This is a rough estimate.`;

    return {
      key, ...meta[key],
      build: sub.active.map((c) => c.name),
      componentIds: ids,
      why, independent, learn, outsource,
      partnerProfile,
      hours: myHours, weeks, complexity, budgetNote,
      tradeoffs: tradeoffs[key],
      meters: [
        { label: "Fit with what you hold", value: coverage, note: `${independent.length} of ${needed.length} skills are covered by you.` },
        { label: "Time", value: time, note: `About ${weeks} weeks at ${profile.hours} hours a week.` },
        { label: "Money at risk", value: money, note: `${formatINR(cash)} against ${formatINR(al)} you can afford to lose.` },
        { label: "Learning you asked for", value: learning, note: learn.length ? `${learn.length} ${learn.length === 1 ? "skill" : "skills"} to pick up.` : "Little new learning needed." },
      ],
      aims, aimFit, fit,
    };
  };

  const dirs = (["solo", "learn", "pair"] as DirectionKey[]).map(build);
  return dirs;
}

export function closestFit(dirs: Direction[]): DirectionKey {
  return [...dirs].sort((a, b) => b.fit * 0.75 + b.aimFit * 0.25 - (a.fit * 0.75 + a.aimFit * 0.25))[0].key;
}
