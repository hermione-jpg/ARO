import type { AroState, DriveId, ExperienceId } from "../types";
import type { Derived } from "../store";
import { AIMS, DRIVES, EXPERIENCE_BY_ID, skillLabel } from "../data/content";
import { driveSignals } from "./evidence";
import { closestFit } from "./directions";
import { ASSUMPTION_LINES } from "./assumptions";
import { joinList } from "../utils";

// Saathi, the companion. In this prototype it answers from fixed rules and the founder's saved data.
// To use a language model later, implement CompanionProvider and pass the same context.

export interface CompanionContext {
  path: string;
  state: AroState;
  derived: Derived;
}

export interface CompanionProvider {
  name: string;
  kind: "rules" | "llm";
  answer(question: string, ctx: CompanionContext): Promise<string>;
}

export type Stage = "journey" | "start" | ExperienceId | "profile" | "idea" | "directions" | "roadmap" | "about";

export function stageOf(path: string): Stage {
  if (path === "/") return "journey";
  const m = path.match(/^\/experiences\/(\w+)/);
  if (m) return m[1] as ExperienceId;
  const seg = path.split("/")[1];
  if (["start", "profile", "idea", "directions", "roadmap", "about"].includes(seg)) return seg as Stage;
  return "journey";
}

export const STAGE_NAME: Record<Stage, string> = {
  journey: "My Journey", start: "Your idea", hands: "Open your hands", bazaar: "A week in the bazaar",
  knot: "Untie the knot", loom: "Weave the first journey", petals: "Eight petals",
  profile: "My Profile", idea: "My Idea", directions: "Explore Directions", roadmap: "My Roadmap", about: "How ARO works",
};

export function suggestedPrompts(ctx: CompanionContext): string[] {
  const s = stageOf(ctx.path);
  const done = ctx.derived.progress.done;
  switch (s) {
    case "journey": return ["What does ARO do with my answers?", "How does connecting ChatGPT work?", "What is still unknown about me?"];
    case "start": return ["Why do you ask about my idea first?", "How does connecting ChatGPT work?", "What is a Sankalp?"];
    case "hands": return ["What is affordable loss?", "Why are skills self-reported?", "What are the four aims?"];
    case "bazaar": return done.bazaar ? ["Why did you read my week this way?", "What does a glimpse mean?"] : ["What is this measuring?", "Is there a right answer?"];
    case "knot": return done.knot ? ["Why did you read my sorting this way?", "Could my reading be valid?"] : ["What is this measuring?", "Is there a right answer?"];
    case "loom": return done.loom ? ["Why did you read my flow this way?", "What does scoping mean?"] : ["What is this measuring?", "Why only six threads?"];
    case "petals": return ["What is Octalysis?", "Is this a personality test?", "What do the petals show?"];
    case "profile": return ["Why is my profile split up like this?", "What does a glimpse mean?", "What is still unknown about me?"];
    case "idea": return ["How was my idea broken down?", "Is this using AI?", "Why does scope matter?"];
    case "directions": return ["Why is one direction closest?", "What do the four aims do here?", "How are these numbers worked out?"];
    case "roadmap": return ["Why this roadmap?", "What is a Sakshi?", "What should I do first?"];
    default: return ["Is this using AI?", "What is Octalysis?"];
  }
}

const has = (q: string, ...words: (string | RegExp)[]) => words.some((w) => (typeof w === "string" ? q.includes(w) : w.test(q)));

function expSummary(id: ExperienceId, ctx: CompanionContext): string {
  const obs = ctx.derived.obs.filter((o) => o.experience === id);
  if (id === "hands") {
    const p = ctx.state.profile;
    return ctx.state.experiences.hands
      ? `You placed ${Object.values(p.ratings).filter((r) => r === "strong").length} skills as ones you can do, ${Object.values(p.ratings).filter((r) => r === "learning").length} as ones you want to learn, and gave ${p.hours} hours a week. Those are your words. ARO has not tested them.`
      : "You have not opened your hands yet. It is the base for everything else.";
  }
  if (!ctx.state.experiences[id]) return `You have not done "${EXPERIENCE_BY_ID[id].title}" yet. It looks at: ${EXPERIENCE_BY_ID[id].evaluates.toLowerCase()}`;
  if (!obs.length) return "Nothing stood out there, which is also an answer.";
  return `Here is what I noted: ${obs.map((o) => o.text).join(" ")} These come from fixed rules that look at your choices. They are observations, not a verdict, and you can dismiss any that do not sound like you on My Profile.`;
}

export const rulesProvider: CompanionProvider = {
  name: "Rules",
  kind: "rules",
  async answer(raw, ctx) {
    const q = raw.toLowerCase();
    const { derived, state } = ctx;
    const stage = stageOf(ctx.path);

    if (has(q, "chatgpt", "claude", "linkedin", "instagram", "twitter", "portfolio", "connect", "my links", "bring my context")) {
      return "ARO does not log in to ChatGPT, Claude or any social account, and it never opens your links itself. On the context step it writes a prompt for you. Your own assistant answers it from what it already knows about you, and from your links if it can browse them. You paste the answer back, and ARO turns it into suggestions that you confirm one by one in Open your hands. Your links stay in this browser and go into your decision brief. You can add or remove any of it on My Profile.";
    }
    if (/\bai\b|\bllm\b|language model|machine learning|mock|fake|real analysis/.test(q)) {
      return "No. I am a guide that answers from fixed rules and what you have saved here. The observations, breakdown, fit and directions all come from readable rules and placeholder numbers, not a model. The structure is ready for a language model later, and when that happens this note will change.";
    }
    if (has(q, "do with my answers", "what does aro do", "where is my data", "saved")) {
      return "Everything you enter is saved in this browser on this device and nowhere else. There is no account and nothing is sent to a server. ARO uses it to build your profile, your idea breakdown and your directions, and you can reset it any time from the side of the screen.";
    }
    if (has(q, "why do you ask", "why idea first", "idea first")) {
      return "Everything else is measured against your idea. Your skills only matter in relation to what the idea needs, so ARO asks for it first, in your own words, and keeps it editable.";
    }
    if (has(q, "octalysis", "eight drives", "core drive")) {
      return "Octalysis is a framework by Yu-kai Chou for designing what motivates people. It names eight drives: meaning, progress, making, ownership, belonging, scarcity, surprise and avoiding loss. ARO uses it in two ways. It shapes how the experiences feel, and in Eight Petals it works as a mirror for what draws you. It is a design framework, not a validated test, so treat the reading as a prompt for reflection.";
    }
    if (has(q, "personality", "type", "label")) {
      return "No. ARO does not give personality types. It notes what you did in a few small moments and where you are still unknown. One afternoon is not enough to say who you are.";
    }
    if (has(q, "glimpse", "seen clearly", "strength", "evidence level")) {
      return "A glimpse is one moment in one activity. Seen clearly means the same signal showed up in more than one place, or held steady inside an activity. Neither is proof. A skill you place yourself is shown as self-reported until something here has seen it.";
    }
    if (has(q, "affordable loss", "effectuation", "bird")) {
      return "Affordable loss comes from effectuation, a way experienced founders often work: decide first what you can lose without losing sleep, then do what fits inside it, rather than predicting the return. ARO uses your number to check each direction.";
    }
    if (has(q, "aim", "dharma", "artha", "kama", "moksha", "purushartha")) {
      const w = state.profile.aims;
      return `The four aims come from Indian thought: ${AIMS.map((a) => `${a.name} (${a.gloss.toLowerCase()})`).join(", ")}. You gave them ${AIMS.map((a) => `${w[a.id]}`).join(", ")} diyas in that order. Each direction leans differently, and ARO shows how well it matches what you asked this venture to give you.`;
    }
    if (has(q, "sankalp")) {
      return "A Sankalp is a resolve, said clearly before you begin. Here it is one line: what you are building and for whom. It sits at the centre of your mandala and at the top of your roadmap, so you can come back to it when things get noisy.";
    }
    if (has(q, "sakshi", "witness")) {
      return "A Sakshi is a witness. Pick one person who will ask how it is going on a date you choose. People follow through more when someone is watching, and it is a gentler push than a deadline you set alone.";
    }
    if (has(q, "unknown", "don't know", "dont know", "missing")) {
      return derived.unknowns.length ? `Here is what ARO still cannot tell: ${derived.unknowns.join(" ")}` : "Nothing major is open right now.";
    }
    if (has(q, "assumption", "number", "estimate", "worked out", "computed", "how are")) {
      return `The estimates rest on placeholders, not data. ${ASSUMPTION_LINES.join(" ")} Change the founder inputs and everything recalculates.`;
    }
    if (has(q, "could my reading", "reading be valid", "my reading valid")) {
      return "Yes, it could. The sample case has one designed reading, and ARO can only compare you against that one. Where you read it differently, ARO reports what matched and what did not, and does not call you wrong. Real problems rarely have a single correct reading, which is why the writing-your-own option is there.";
    }
    if (has(q, "bazaar", "week") && has(q, "why", "read", "mean", "noted", "see")) return expSummary("bazaar", ctx);
    if (has(q, "knot", "sort", "card") && has(q, "why", "read", "mean", "noted", "see", "valid")) {
      return expSummary("knot", ctx) + " The sample case has one designed reading. A different reading can hold too, and that is why I only report what matched, not whether you were right.";
    }
    if (has(q, "loom", "flow", "thread") && has(q, "why", "read", "mean", "noted", "see")) return expSummary("loom", ctx);
    if (has(q, "scoping")) return "Scoping is choosing what to leave out so something real ships. In the Loom it shows up as which heavy steps you held back, and what you cut when a thread snapped.";
    if (has(q, "petal", "lotus", "drive")) {
      if (!state.experiences.petals) return "Petals show what draws you toward the work. Open each one, light five flames, then step away from two. The lotus opens once you finish.";
      const sig = driveSignals(state.experiences.petals).filter((s) => s.toward > 0).sort((a, b) => b.toward - a.toward);
      const nm = (id: DriveId) => DRIVES.find((d) => d.id === id)!.name;
      return `You moved toward ${joinList(sig.map((s) => nm(s.id).toLowerCase()))}. Longer petals mean more flames. A dotted edge with a dark dot means you stepped away. It is one reading from one afternoon.`;
    }
    if (has(q, "profile", "split", "demonstrated", "self-reported", "why is my")) {
      return "The profile keeps four things apart on purpose: what you were seen doing, what you said about yourself, what you want to grow into, and what is still unknown. Mixing them would make guesses look like facts.";
    }
    if (has(q, "direction", "closest", "why this", "why is one", "which")) {
      const key = closestFit(derived.directions);
      const d = derived.directions.find((x) => x.key === key)!;
      return `Right now "${d.title}" is the closest fit. ${d.why.join(" ")} That is an early read from rules and your saved numbers. Change your hours, runway or affordable loss on this page and it may flip.`;
    }
    if (has(q, "gap", "support", "can do", "can learn", "skill")) {
      const f = derived.fit;
      return `For the scope you chose: you can do ${joinList(f.canDo.slice(0, 4).map((x) => skillLabel(x.skill).toLowerCase())) || "none of the needed skills yet"}; within reach are ${joinList(f.canLearn.slice(0, 4).map((x) => skillLabel(x.skill).toLowerCase())) || "none"}; you need support with ${joinList(f.needsSupport.slice(0, 4).map((x) => skillLabel(x.skill).toLowerCase())) || "nothing flagged"}.`;
    }
    if (has(q, "scope", "break", "component", "idea")) {
      const b = derived.breakdown;
      return `ARO read your words and found ${b.archetypes.length ? joinList(b.archetypes.map((a) => a.toLowerCase())) : "a general product"} in them. It picked ${b.active.length} building blocks from a fixed library, about ${b.hours} focused hours. It is a starting structure, not a prediction. Switch blocks on or off, or add your own.`;
    }
    if (has(q, "roadmap", "milestone", "first", "next", "do first", "why this roadmap")) {
      if (state.roadmap) {
        const a = state.roadmap.actions.find((x) => !x.done);
        return a ? `Start here: ${a.text}` : "All your immediate actions are done. Update the milestones with what you learned.";
      }
      return `Your next step is: ${derived.progress.next.label}. ${derived.progress.next.line}`;
    }
    if (has(q, "right answer", "correct", "wrong", "measuring", "measure", "looking for")) {
      const e = stage in EXPERIENCE_BY_ID ? EXPERIENCE_BY_ID[stage as ExperienceId] : null;
      return e
        ? `There is no right answer. This one looks at: ${e.evaluates.toLowerCase()} ${e.lens}`
        : "There are no right answers in the experiences. They show how you work, and what is left unknown.";
    }
    if (has(q, "why only", "six threads", "ten", "limit")) {
      return "The limits are on purpose. When everything is allowed, nothing shows what you value. A small budget makes you choose, and the choice is what ARO notices.";
    }
    if (/^(hi|hello|namaste|help)\b/.test(q)) {
      return `I am Saathi. I can explain what you see on ${STAGE_NAME[stage]}, why a direction fits, or what is still unknown. Try one of the suggestions below.`;
    }
    return `I am not sure what you mean, and I only know the rules ARO runs on and what you have saved. On ${STAGE_NAME[stage]} I can explain how things were read, what the terms mean, and what is still unknown. Try one of the suggestions below.`;
  },
};
