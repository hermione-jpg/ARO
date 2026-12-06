import type { BreakdownState, Idea, IdeaComponent, Scope, Size, SkillId } from "../types";
import { ASSUMPTIONS } from "./assumptions";

// Rule-based idea decomposition. It reads keywords in the founder's own words,
// picks building blocks from a library, and lets the founder change all of it.
// It is not an AI model, and the UI says so.

type Mod = Omit<IdeaComponent, "id"> & { id: string };

const S = (id: SkillId, weight: 1 | 2 | 3) => ({ id, weight });

const ALWAYS: Mod[] = [
  {
    id: "validate", name: "Talk to people who live the problem", kind: "non-technical", tier: "core",
    description: "Fifteen real conversations before you build anything large.",
    skills: [S("research", 3), S("domain", 2)], dependsOn: [], size: "S",
    resources: ["Fifteen people willing to talk", "A notebook or voice recorder"],
  },
  {
    id: "core", name: "The core moment", kind: "technical", tier: "core",
    description: "The one thing your idea exists to do, in its smallest working form.",
    skills: [S("product", 3), S("nocode", 2), S("design", 1), S("frontend", 1)], dependsOn: ["validate"], size: "M",
    resources: ["A no-code tool or a developer's time", "A clear sentence describing the moment"],
    note: "Do it by hand first. A person behind the screen is a valid first version.",
  },
  {
    id: "first-use", name: "First-use flow", kind: "technical", tier: "core",
    description: "Language choice, simple sign-in and a welcome that explains what happens next.",
    skills: [S("design", 2), S("nocode", 1), S("frontend", 1)], dependsOn: ["core"], size: "S",
    resources: ["Screens or a chat script", "Translations checked by a native speaker"],
  },
  {
    id: "feedback", name: "A way to learn from users", kind: "non-technical", tier: "core",
    description: "A one-tap question and a weekly call with a few users.",
    skills: [S("research", 2), S("growth", 1)], dependsOn: ["core"], size: "S",
    resources: ["A short question", "A recurring slot for user calls"],
  },
  {
    id: "pilot", name: "A small pilot with real users", kind: "non-technical", tier: "core",
    description: "Ten to twenty people use it for two to four weeks, with you close by.",
    skills: [S("ops", 3), S("sales", 2), S("domain", 2)], dependsOn: ["core", "first-use"], size: "M",
    resources: ["A local contact who vouches for you", "Travel and small costs", "A place where users already gather"],
  },
  {
    id: "data", name: "Accounts and data storage", kind: "technical", tier: "extend",
    description: "Keeping users, history and results safe and available.",
    skills: [S("backend", 3), S("legal", 1)], dependsOn: ["core"], size: "M",
    resources: ["A cloud account", "A basic privacy note"],
  },
  {
    id: "admin", name: "An admin view", kind: "technical", tier: "extend",
    description: "A simple screen for you or a partner to see activity and fix problems.",
    skills: [S("backend", 2), S("nocode", 2), S("frontend", 1)], dependsOn: ["data"], size: "M",
    resources: ["A dashboard tool or a developer's time"],
  },
  {
    id: "reach", name: "A way to reach more users", kind: "non-technical", tier: "extend",
    description: "One channel you can repeat: WhatsApp groups, field visits, a partner network.",
    skills: [S("growth", 3), S("story", 2)], dependsOn: ["pilot"], size: "M",
    resources: ["One repeatable channel", "A short pitch in the local language"],
  },
  {
    id: "money", name: "How it earns or gets funded", kind: "non-technical", tier: "extend",
    description: "Who pays, how much and when. It can be a grant, a fee or a partner.",
    skills: [S("finance", 2), S("sales", 2)], dependsOn: ["pilot"], size: "S",
    resources: ["Three people who might pay", "A simple price test"],
  },
  {
    id: "register", name: "Registration and basic compliance", kind: "non-technical", tier: "extend",
    description: "A legal home for the work, plus the permissions your users' data needs.",
    skills: [S("legal", 3), S("finance", 1)], dependsOn: [], size: "S",
    resources: ["A CA or lawyer for one conversation", "Registration fees"],
  },
  {
    id: "partner", name: "A first partner or helper", kind: "non-technical", tier: "extend",
    description: "Someone who owns the part you cannot or do not want to do.",
    skills: [S("lead", 3), S("story", 2)], dependsOn: [], size: "S",
    resources: ["A clear half-page on what you offer them"],
  },
  {
    id: "mobile", name: "A full app that works offline", kind: "technical", tier: "later",
    description: "A native or installable app that keeps working on weak networks.",
    skills: [S("frontend", 3), S("backend", 2), S("design", 2)], dependsOn: ["data"], size: "L",
    resources: ["A developer or small team", "Test phones across price ranges"],
  },
  {
    id: "reports", name: "Dashboards and reporting", kind: "technical", tier: "later",
    description: "Numbers for funders, partners or officials.",
    skills: [S("backend", 2), S("analysis", 2)], dependsOn: ["data"], size: "M",
    resources: ["Clean data from the pilot"],
  },
];

const CONDITIONAL: { key: string; label: string; test: RegExp; mods: Mod[] }[] = [
  {
    key: "voice", label: "Voice and language", test: /voice|speech|speak|spoken|audio|bol(?:e|o)?\b|ivr|call|marathi|hindi|kannada|tamil|telugu|bengali|gujarati|odia|indic|bhashini|dialect|language/,
    mods: [
      {
        id: "voice", name: "Speech in local languages", kind: "technical", tier: "core",
        description: "People speak, the product understands and answers in their language.",
        skills: [S("ml", 3), S("backend", 2), S("domain", 2)], dependsOn: ["core"], size: "L",
        resources: ["An existing speech service, not a model of your own", "Audio samples from real speakers", "Someone who speaks the dialect"],
        note: "Start with existing speech services. Training your own model is a later question.",
      },
      {
        id: "langdata", name: "Testing with native speakers", kind: "non-technical", tier: "core",
        description: "Real speakers check what the product hears and says, in real conditions.",
        skills: [S("domain", 3), S("research", 2), S("ops", 2)], dependsOn: ["voice"], size: "M",
        resources: ["Ten or more native speakers", "A recording setup", "A simple way to log errors"],
      },
      {
        id: "channel", name: "A phone or WhatsApp channel", kind: "technical", tier: "extend",
        description: "Reaching people on the phones and channels they already use.",
        skills: [S("backend", 2), S("ops", 1)], dependsOn: ["voice"], size: "M",
        resources: ["A telephony or WhatsApp provider account"],
      },
    ],
  },
  {
    key: "market", label: "Marketplace", test: /marketplace|match|connect(?:s|ing)?\b|buyers?|sellers?|vendors?|supplier|shop|kirana|order|delivery|trade|mandi/,
    mods: [
      {
        id: "supply", name: "Bringing the first suppliers or shops on", kind: "non-technical", tier: "core",
        description: "Ten suppliers who agree to try it, face to face.",
        skills: [S("sales", 3), S("ops", 3)], dependsOn: ["validate"], size: "M",
        resources: ["A reason for them to say yes", "Visits to their place of work"],
      },
      {
        id: "match", name: "Matching and ordering", kind: "technical", tier: "core",
        description: "The simplest way for a request to find a supplier and be confirmed.",
        skills: [S("product", 2), S("nocode", 2), S("backend", 1)], dependsOn: ["core", "supply"], size: "M",
        resources: ["A spreadsheet or no-code database to begin with"],
      },
      {
        id: "payments", name: "Payments and settlement", kind: "technical", tier: "extend",
        description: "Collecting, splitting and recording money, including cash.",
        skills: [S("backend", 3), S("legal", 2), S("finance", 2)], dependsOn: ["match"], size: "L",
        resources: ["A payment partner", "Clear refund rules"],
      },
    ],
  },
  {
    key: "learn", label: "Learning", test: /learn|school|student|teacher|course|tutor|educat|exam|train(?:ing)?\b|skill|literacy/,
    mods: [
      {
        id: "content", name: "Learning content", kind: "non-technical", tier: "core",
        description: "A first set of lessons or activities that a real learner finishes.",
        skills: [S("domain", 3), S("story", 2), S("design", 1)], dependsOn: ["validate"], size: "L",
        resources: ["A subject expert", "Ten learners to test with"],
      },
      {
        id: "progress", name: "Tracking progress", kind: "technical", tier: "extend",
        description: "Showing learners and teachers what has been done.",
        skills: [S("backend", 2), S("design", 1)], dependsOn: ["content", "data"], size: "M",
        resources: ["A simple data model"],
      },
      {
        id: "teachers", name: "Bringing teachers or mentors along", kind: "non-technical", tier: "extend",
        description: "People who help learners stick with it.",
        skills: [S("sales", 2), S("ops", 2)], dependsOn: ["pilot"], size: "M",
        resources: ["Two schools or centres willing to try"],
      },
    ],
  },
  {
    key: "health", label: "Health and care", test: /health|patient|clinic|doctor|nurse|asha|anganwadi|medic|care\b|hospital/,
    mods: [
      {
        id: "clinical", name: "Clinical review and safety checks", kind: "non-technical", tier: "core",
        description: "A qualified person checks that nothing the product says can harm someone.",
        skills: [S("domain", 3), S("legal", 2)], dependsOn: ["core"], size: "M",
        resources: ["A doctor or public-health expert as reviewer"],
      },
      {
        id: "privacy", name: "Consent and health-data privacy", kind: "non-technical", tier: "core",
        description: "Clear consent and careful handling of anything personal.",
        skills: [S("legal", 3), S("backend", 1)], dependsOn: ["core"], size: "M",
        resources: ["Legal advice on health data", "A plain-language consent note"],
      },
    ],
  },
  {
    key: "agri", label: "Farming and rural reach", test: /farm|crop|agri|kisan|village|rural|fpo|soil|harvest|livestock/,
    mods: [
      {
        id: "field", name: "Field partners", kind: "non-technical", tier: "core",
        description: "Extension workers, FPOs or local groups who already have farmers' trust.",
        skills: [S("ops", 3), S("sales", 2), S("domain", 2)], dependsOn: ["validate"], size: "M",
        resources: ["Two or three local partner organisations"],
      },
      {
        id: "season", name: "Seasonal and local content", kind: "non-technical", tier: "extend",
        description: "Information that matches the crop calendar and the district.",
        skills: [S("domain", 3), S("story", 1)], dependsOn: ["field"], size: "M",
        resources: ["A local agronomy source"],
      },
    ],
  },
  {
    key: "fin", label: "Money and credit", test: /loan|credit|upi|bank|insur|savings|ledger|khata|lend|wallet|payment|fintech/,
    mods: [
      {
        id: "regs", name: "Financial rules and KYC", kind: "non-technical", tier: "extend",
        description: "What you may and may not do with other people's money.",
        skills: [S("legal", 3), S("finance", 3)], dependsOn: [], size: "L",
        resources: ["Specialist legal advice", "A regulated partner such as a bank or NBFC"],
        note: "Often the slowest part. A regulated partner can carry it for you at first.",
      },
    ],
  },
  {
    key: "gov", label: "Government and public use", test: /government|govt|panchayat|officer|scheme|public\b|citizen|district|collector|ministry|municipal|department/,
    mods: [
      {
        id: "govt", name: "Government approvals and procurement", kind: "non-technical", tier: "extend",
        description: "Letters of support, pilots with a department, and later a tender.",
        skills: [S("sales", 3), S("legal", 2), S("lead", 1)], dependsOn: ["pilot"], size: "L",
        resources: ["A contact inside the department", "Patience"],
        note: "Start with a letter of support or a small pilot, not a tender.",
      },
    ],
  },
  {
    key: "device", label: "Hardware", test: /device|sensor|hardware|iot|machine|kit|gadget|meter/,
    mods: [
      {
        id: "hardware", name: "A hardware prototype", kind: "technical", tier: "core",
        description: "One working unit that does the job in real conditions.",
        skills: [S("ops", 2), S("backend", 2), S("product", 1)], dependsOn: ["core"], size: "L",
        resources: ["Parts and a place to build", "An engineer or maker friend"],
      },
      {
        id: "supplychain", name: "Sourcing and supply chain", kind: "non-technical", tier: "extend",
        description: "Where the parts come from and what a batch costs.",
        skills: [S("ops", 3), S("finance", 2)], dependsOn: ["hardware"], size: "M",
        resources: ["Two or three supplier quotes"],
      },
    ],
  },
];

export function ideaText(idea: Idea) {
  return `${idea.name} ${idea.pitch} ${idea.problem} ${idea.users}`.toLowerCase();
}

export function detectArchetypes(idea: Idea): string[] {
  const t = ideaText(idea);
  return CONDITIONAL.filter((c) => c.test.test(t)).map((c) => c.label);
}

/** All candidate components for this idea, before the founder's scope choices. */
export function candidateComponents(idea: Idea): IdeaComponent[] {
  const t = ideaText(idea);
  const mods: Mod[] = ALWAYS.map((m) => ({ ...m }));
  for (const c of CONDITIONAL) if (c.test.test(t)) mods.push(...c.mods.map((m) => ({ ...m })));
  const name = idea.name.trim();
  return mods.map((m) => (m.id === "core" && name ? { ...m, name: `The core moment of ${name}` } : m));
}

export const tierOn = (tier: IdeaComponent["tier"], scope: Scope) =>
  scope === "seed" ? tier === "core" : scope === "sapling" ? tier !== "later" : scope === "tree" ? true : tier !== "later";

export interface Breakdown {
  archetypes: string[];
  all: IdeaComponent[];
  active: IdeaComponent[];
  isOn: (id: string) => boolean;
  technical: IdeaComponent[];
  nonTechnical: IdeaComponent[];
  skills: { id: SkillId; need: number }[];
  dependencies: { from: string; to: string }[];
  resources: string[];
  hours: number;
}

export function applyState(idea: Idea, st: BreakdownState): Breakdown {
  const cands = candidateComponents(idea);
  const all = [...cands, ...st.custom].map((c) => ({ ...c, size: st.sizes[c.id] ?? c.size }));
  const isOn = (id: string) => {
    const c = all.find((x) => x.id === id);
    if (!c) return false;
    if (c.custom) return st.toggles[id] ?? true;
    if (st.scope === "custom") return st.toggles[id] ?? tierOn(c.tier, "sapling");
    return tierOn(c.tier, st.scope);
  };
  const active = all.filter((c) => isOn(c.id));
  return summarise(idea, all, active, isOn);
}

export function summarise(idea: Idea, all: IdeaComponent[], active: IdeaComponent[], isOn: (id: string) => boolean): Breakdown {
  const need = new Map<SkillId, number>();
  for (const c of active) for (const s of c.skills) need.set(s.id, (need.get(s.id) ?? 0) + s.weight);
  const skills = [...need.entries()].map(([id, n]) => ({ id, need: n })).sort((a, b) => b.need - a.need);
  const byId = new Map(all.map((c) => [c.id, c]));
  const dependencies = active.flatMap((c) =>
    c.dependsOn.filter((d) => byId.has(d) && isOn(d)).map((d) => ({ from: byId.get(d)!.name, to: c.name })),
  );
  const resources = [...new Set(active.flatMap((c) => c.resources))];
  const hours = active.reduce((a, c) => a + ASSUMPTIONS.sizeHours[c.size], 0);
  return {
    archetypes: detectArchetypes(idea),
    all, active, isOn,
    technical: active.filter((c) => c.kind === "technical"),
    nonTechnical: active.filter((c) => c.kind === "non-technical"),
    skills, dependencies, resources, hours,
  };
}

/** A sub-breakdown for a chosen set of component ids (used by directions). */
export function subset(b: Breakdown, idea: Idea, ids: string[]): Breakdown {
  const set = new Set(ids);
  return summarise(idea, b.all, b.all.filter((c) => set.has(c.id)), (id) => set.has(id));
}

export function defaultSummary(idea: Idea): string {
  const who = idea.users.trim();
  const problem = idea.problem.trim();
  const pitch = idea.pitch.trim();
  const base = pitch ? pitch.replace(/\s+/g, " ") : "An idea you are still putting into words.";
  const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
  const end = (t: string) => (/[.!?]$/.test(t) ? t : `${t}.`);
  const parts = [end(base)];
  if (who) parts.push(end(`It is for ${lower(who)}`));
  if (problem) parts.push(end(`The problem it takes on: ${lower(problem)}`));
  return parts.join(" ");
}

export function sizeOptions(): Size[] {
  return ["S", "M", "L"];
}
