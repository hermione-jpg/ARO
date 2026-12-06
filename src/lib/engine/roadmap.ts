import type { Assumption, Direction, Idea, Milestone, ProfileState, Roadmap, RoadmapItem } from "../types";
import { skillLabel } from "../data/content";
import { clamp, joinList, uid } from "../utils";
import { addDays, toISODate } from "../dates";

// Builds a first roadmap from the chosen direction. Rule-based and fully editable.

interface Beat { title: string; detail: string; from: number; to: number }

function beats(dir: Direction, idea: Idea): Beat[] {
  const name = idea.name.trim() || "the idea";
  if (dir.key === "solo") {
    return [
      { title: "Listen before you build", detail: "Fifteen conversations with people who live the problem. Write down what they did the last time it happened.", from: 0, to: 0.18 },
      { title: "Make the core moment work, by hand if needed", detail: `A rough, partly manual version of ${name} that one person can use start to finish.`, from: 0.18, to: 0.45 },
      { title: "Ten real users", detail: "Put it in front of ten people. Watch, listen, and keep a simple log of where they stall.", from: 0.45, to: 0.8 },
      { title: "Keep, change or stop", detail: "Read the log with your Sakshi. Decide the next step on evidence, not on mood.", from: 0.8, to: 1 },
    ];
  }
  if (dir.key === "learn") {
    const first = dir.learn[0] ? skillLabel(dir.learn[0]).toLowerCase() : "the first skill you need";
    return [
      { title: "Listen before you build", detail: "Fifteen conversations with people who live the problem.", from: 0, to: 0.12 },
      { title: `Learn ${first} by building the core moment`, detail: "Learn only what the next step needs. Make something real every week.", from: 0.12, to: 0.4 },
      { title: "A working prototype", detail: `The smallest version of ${name} that someone outside your circle can use.`, from: 0.4, to: 0.65 },
      { title: "A small pilot", detail: "Ten to twenty users for two to four weeks, with you close by.", from: 0.65, to: 0.88 },
      { title: "Review and choose the next skill", detail: "What did users need that you could not yet do? That sets the next learning block.", from: 0.88, to: 1 },
    ];
  }
  return [
    { title: "Listen before you build", detail: "Fifteen conversations with people who live the problem.", from: 0, to: 0.12 },
    { title: "Find and test a partner", detail: "Meet three people. Do one small, paid or unpaid, week-long task together before deciding.", from: 0.12, to: 0.3 },
    { title: "Agree how you will work", detail: "Roles, time, decisions and what happens if it ends. Put it in writing.", from: 0.3, to: 0.4 },
    { title: "Build the core moment together", detail: `A working version of ${name} with clear owners for each part.`, from: 0.4, to: 0.7 },
    { title: "Pilot and review", detail: "Ten to twenty users. Review the pilot and the partnership at the same time.", from: 0.7, to: 1 },
  ];
}

const windowLabel = (a: number, b: number) => (a === b ? `Week ${a}` : `Weeks ${a} to ${b}`);

export function generateRoadmap(dir: Direction, idea: Idea, profile: ProfileState, existingWitness?: Roadmap["witness"]): Roadmap {
  const total = clamp(dir.weeks, 8, 40);
  const bs = beats(dir, idea);
  const milestones: Milestone[] = bs.map((b) => {
    const from = Math.max(1, Math.round(b.from * total) + 1);
    const to = Math.max(from, Math.round(b.to * total));
    return { id: uid("ms"), title: b.title, window: windowLabel(from, to), detail: b.detail, done: false };
  });

  const user = idea.users.trim() || "the people you are building for";
  const problem = idea.problem.trim() || "the problem";
  const assumptions: Assumption[] = [
    {
      id: uid("as"), status: "untested",
      text: `${user.charAt(0).toUpperCase() + user.slice(1)} already try to deal with this in some way today: ${problem.charAt(0).toLowerCase() + problem.slice(1)}`,
      test: "Ask fifteen of them what they did the last time it happened. Count how many did something.",
    },
    {
      id: uid("as"), status: "untested",
      text: "They would switch from what they do now if your first version were available.",
      test: "Show a rough version to ten people and ask for a small commitment, such as a time slot or a first use.",
    },
    {
      id: uid("as"), status: "untested",
      text: `You can reach your first ten users through ${profile.network.length ? profile.network[0].toLowerCase() : "someone you trust in that community"}.`,
      test: "Ask for three introductions this week and count how many turn into conversations.",
    },
  ];
  if (dir.outsource.length || dir.key === "pair") {
    assumptions.push({
      id: uid("as"), status: "untested",
      text: `The gaps in ${joinList(dir.outsource.slice(0, 2).map((s) => skillLabel(s).toLowerCase())) || "your skills"} can be covered without breaking your budget.`,
      test: "Get two quotes or two conversations with possible partners before you commit to anything.",
    });
  }
  assumptions.push({
    id: uid("as"), status: "untested",
    text: `You can give ${profile.hours} hours a week for ${Math.max(2, Math.round(dir.weeks / 4.3))} months.`,
    test: "Block the hours in your calendar for the next two weeks and see how many you actually keep.",
  });

  const actions: RoadmapItem[] = [
    { id: uid("ac"), done: false, text: "Write your Sankalp on a card and put it where you work." },
    { id: uid("ac"), done: false, text: "List fifteen people who live the problem. Message five of them today." },
    { id: uid("ac"), done: false, text: "Book two thirty-minute conversations before the week is out." },
  ];
  if (dir.key === "solo") actions.push({ id: uid("ac"), done: false, text: "Spend two hours rough-building the core moment in one no-code tool. Keep it ugly." });
  if (dir.key === "learn") actions.push({ id: uid("ac"), done: false, text: `Block three hours a week for ${dir.learn[0] ? skillLabel(dir.learn[0]).toLowerCase() : "your first skill"}, starting with one tutorial.` });
  if (dir.key === "pair") actions.push({ id: uid("ac"), done: false, text: "Write half a page on what you offer a partner and send it to three people." });
  actions.push({ id: uid("ac"), done: false, text: "Ask one person to be your Sakshi, someone who will check in on you." });

  const why =
    dir.key === "solo"
      ? "You can start now with what you hold, keep money at risk low, and learn from real users before you spend more."
      : dir.key === "learn"
        ? "You want to grow into this, and your runway gives you room to learn while you make real things."
        : "The idea asks for skills that are faster to borrow than to build, and a partner takes the whole idea further, sooner.";

  const w = existingWitness ?? { name: "", date: toISODate(addDays(new Date(), 14)) };
  return {
    direction: dir.key,
    why,
    milestones,
    actions,
    assumptions,
    skillsToDevelop: dir.learn.map((s) => skillLabel(s)),
    support: dir.key === "pair" ? [dir.partnerProfile ?? "A complementary partner"] : dir.outsource.map((s) => `Help with ${skillLabel(s).toLowerCase()}`),
    witness: w,
    generatedAt: new Date().toISOString(),
    edited: false,
  };
}
