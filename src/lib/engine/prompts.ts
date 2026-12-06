import type { AroState } from "../types";
import type { Derived } from "../store";
import { DRIVES, skillLabel } from "../data/content";
import { closestFit } from "./directions";
import { driveSignals } from "./evidence";
import { formatINR, joinList } from "../utils";

// Ready-made prompts the founder can take to their own ChatGPT or Claude at the right moment.
// Each one carries only what the founder entered here, and asks the assistant not to invent facts.

export type PromptStage = "idea" | "profile" | "directions" | "roadmap";

export interface TakeFurther {
  id: string;
  title: string;
  line: string;
  prompt: string;
}

const HONESTY = [
  "Rules for your answer:",
  "- Do not invent statistics, market sizes, names or quotes. If a number would help, tell me how I could find it.",
  "- Mark anything that is your guess as a guess.",
  "- Be direct. Challenge me where my thinking looks weak.",
].join("\n");

function ideaBlock(s: AroState): string {
  const i = s.idea;
  return [
    `My idea${i.name ? ` (${i.name})` : ""}: ${i.pitch.trim() || "not written yet"}`,
    i.users.trim() && `Who it is for: ${i.users.trim()}`,
    i.problem.trim() && `The problem: ${i.problem.trim()}`,
    `How far along I am: ${i.progress}`,
  ].filter(Boolean).join("\n");
}

const lc = (ids: string[]) => joinList(ids.map((x) => skillLabel(x as never).toLowerCase()));

export function takeFurther(stage: PromptStage, s: AroState, d: Derived): TakeFurther[] {
  const out: TakeFurther[] = [];
  const idea = ideaBlock(s);

  if (stage === "idea") {
    out.push({
      id: "challenge",
      title: "Challenge my idea",
      line: "Find the riskiest assumptions and how to test them cheaply.",
      prompt: [
        "I am a first-time founder in India. Act as a sharp, kind mentor who has seen many early ideas fail.",
        "", idea, "",
        "1. List the five assumptions this idea most depends on, riskiest first.",
        "2. For each, give one test I could run this week for under Rs 2,000.",
        "3. Tell me what evidence would make me stop or change direction.",
        "", HONESTY,
      ].join("\n"),
    });
    out.push({
      id: "interview",
      title: "Write my first user conversations",
      line: "Questions to ask the people you picture, without leading them.",
      prompt: [
        "Help me prepare for my first conversations with the people my idea is for.",
        "", idea, "",
        "Write 8 open questions about their past behaviour, not about my idea. Avoid questions that invite a polite yes.",
        "Then write a 3-line opening I can say in simple Hindi and in English, and tell me how to find 5 people to talk to this week.",
        "", HONESTY,
      ].join("\n"),
    });
  }

  if (stage === "profile") {
    const strong = Object.entries(s.profile.ratings).filter(([, v]) => v === "strong").map(([k]) => k);
    const learning = Object.entries(s.profile.ratings).filter(([, v]) => v === "learning").map(([k]) => k);
    const seen = Object.keys(d.demo);
    const pull = s.experiences.petals ? driveSignals(s.experiences.petals).filter((x) => x.toward > 0).map((x) => DRIVES.find((y) => y.id === x.id)!.short.toLowerCase()) : [];
    out.push({
      id: "blindspots",
      title: "What am I not seeing about myself?",
      line: "Blind spots, and a cheap way to test each claim you made.",
      prompt: [
        "I am a first-time founder. Here is how I described myself in a reflection tool. Nothing here has been tested by anyone else.",
        "", idea, "",
        `Skills I say I can do: ${lc(strong) || "none listed"}.`,
        `Skills I want to learn: ${lc(learning) || "none listed"}.`,
        seen.length ? `Skills a few small activities hinted at: ${lc(seen)}.` : "",
        pull.length ? `What seems to motivate me: ${joinList(pull)}.` : "",
        `Time: ${s.profile.hours} hours a week for ${s.profile.runwayMonths} months. I can afford to lose ${formatINR(s.profile.affordableLoss)}.`,
        "",
        "1. Where might I be overrating or underrating myself for this idea?",
        "2. For each skill I claim, suggest one small real-world task that would show whether it holds.",
        "3. Which single gap is most likely to stall me in the first three months?",
        "", HONESTY,
      ].filter((x) => x !== "").join("\n"),
    });
  }

  if (stage === "directions" && d.directions.length) {
    const key = s.chosenDirection ?? closestFit(d.directions);
    const dir = d.directions.find((x) => x.key === key)!;
    out.push({
      id: "pressure",
      title: "Pressure-test this direction",
      line: `Ask your assistant to argue against "${dir.title}".`,
      prompt: [
        "I am deciding how to take my idea forward. Argue against my choice before I commit.",
        "", idea, "",
        `Direction I am leaning toward: ${dir.title}. ${dir.line}`,
        `What I would build first: ${joinList(dir.build)}.`,
        `Skills I can cover: ${lc(dir.independent) || "few"}. To learn: ${lc(dir.learn) || "none"}. To get help with: ${lc(dir.outsource) || "none"}.`,
        `My limits: ${s.profile.hours} hours a week, ${s.profile.runwayMonths} months, ${formatINR(s.profile.affordableLoss)} I can afford to lose.`,
        "",
        "1. Give me the three strongest reasons this direction could fail for someone in my position.",
        "2. What would have to be true in 6 weeks for me to know it is working?",
        "3. Name one cheaper or faster way to learn the same thing.",
        "", HONESTY,
      ].join("\n"),
    });
  }

  if (stage === "roadmap" && s.roadmap) {
    const r = s.roadmap;
    const open = r.actions.filter((a) => !a.done).map((a) => `- ${a.text}`);
    const risky = r.assumptions.filter((a) => a.status !== "holds").slice(0, 3).map((a) => `- ${a.text}`);
    out.push({
      id: "week",
      title: "Plan my first week",
      line: `Turn your next actions into a plan for ${s.profile.hours} hours.`,
      prompt: [
        `Help me plan the next 7 days. I have about ${s.profile.hours} hours this week.`,
        "", idea, "",
        "My next actions:", ...(open.length ? open : ["- none listed"]),
        "", "Assumptions I have not tested yet:", ...(risky.length ? risky : ["- none listed"]),
        "",
        "Make a day-by-day plan that fits my hours. Put the riskiest assumption test first. Keep each task under 2 hours and say what done looks like.",
        "", HONESTY,
      ].join("\n"),
    });
    out.push({
      id: "sakshi-note",
      title: "Write a note to my Sakshi",
      line: "A short message asking someone to hold you to it.",
      prompt: [
        `Write a short, warm WhatsApp message (under 80 words) to ${r.witness.name.trim() || "a friend"}, asking them to check in with me${r.witness.date ? ` on ${r.witness.date}` : " in a few weeks"} about this plan.`,
        "", `What I am building: ${s.idea.sankalp || s.idea.pitch}`,
        `First milestone: ${r.milestones[0]?.title ?? "my first milestone"}.`,
        "Keep it in plain words, no hype. Give me one version in English and one in Hindi.",
      ].join("\n"),
    });
  }

  return out;
}
