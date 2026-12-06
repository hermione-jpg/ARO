import type { AimId, DriveId, ExperienceId, RasaId, Skill, SkillId } from "../types";

export const SKILLS: Skill[] = [
  { id: "prioritise", label: "Prioritising and trade-offs", category: "Think", observable: true, blurb: "Deciding what gets time when everything wants it." },
  { id: "adapt", label: "Adapting when plans break", category: "Think", observable: true, blurb: "Re-planning calmly after a surprise." },
  { id: "analysis", label: "Breaking a problem down", category: "Think", observable: true, blurb: "Separating signal from noise and finding the real problem." },
  { id: "systems", label: "Seeing how parts connect", category: "Think", observable: true, blurb: "Spotting how one factor pushes on another." },
  { id: "product", label: "Product thinking", category: "Think", observable: true, blurb: "Shaping what a first user actually experiences." },
  { id: "scoping", label: "Scoping a first version", category: "Think", observable: true, blurb: "Choosing what to leave out so something ships." },
  { id: "design", label: "Design (UX and visual)", category: "Build", observable: false, blurb: "Making screens clear and usable." },
  { id: "nocode", label: "No-code and prototyping", category: "Build", observable: false, blurb: "Building working tools with Airtable, Glide, Zapier and similar." },
  { id: "frontend", label: "Web or app front-end", category: "Build", observable: false, blurb: "Building what people see and tap." },
  { id: "backend", label: "Backend and data", category: "Build", observable: false, blurb: "Databases, APIs and keeping things running." },
  { id: "ml", label: "AI and machine learning", category: "Build", observable: false, blurb: "Using or training models, including speech and language." },
  { id: "research", label: "User research", category: "Reach", observable: false, blurb: "Talking to people and learning what is true." },
  { id: "sales", label: "Selling and partnerships", category: "Reach", observable: false, blurb: "Getting a yes from customers, partners or officials." },
  { id: "growth", label: "Distribution and growth", category: "Reach", observable: false, blurb: "Getting the product into more hands." },
  { id: "story", label: "Storytelling", category: "Reach", observable: false, blurb: "Explaining the idea so others care." },
  { id: "ops", label: "Operations and field work", category: "Run", observable: false, blurb: "Making things happen on the ground." },
  { id: "finance", label: "Money and fundraising", category: "Run", observable: false, blurb: "Budgets, pricing, grants, investors." },
  { id: "legal", label: "Legal and compliance", category: "Run", observable: false, blurb: "Registration, contracts, data rules." },
  { id: "domain", label: "Knowing the domain", category: "Run", observable: false, blurb: "Lived or professional knowledge of the problem area." },
  { id: "lead", label: "Leading and collaborating", category: "Run", observable: false, blurb: "Working with others toward one outcome." },
];

export const SKILL_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s])) as Record<SkillId, Skill>;
export const skillLabel = (id: SkillId) => SKILL_BY_ID[id]?.label ?? id;

/** Skills shown in the sorting activity (the full list is too long to hold in your head). */
export const SORT_SKILLS: SkillId[] = [
  "design", "nocode", "frontend", "backend", "ml", "research", "sales", "growth",
  "story", "ops", "finance", "legal", "domain", "lead",
];

export const RATING_ZONES = [
  { id: "strong", label: "I can do this", hint: "I have done it and would trust myself." },
  { id: "working", label: "With effort", hint: "I can manage, slowly or with help." },
  { id: "learning", label: "Want to learn", hint: "I would enjoy getting good at this." },
  { id: "notyet", label: "Not for me, for now", hint: "I would rather have someone else do it." },
] as const;

export const INTERESTS = [
  "Farming and food", "Learning and schools", "Health and care", "Government and public services",
  "Money and credit", "Language and voice", "Climate and energy", "Small shops and trade",
  "Craft and culture", "Work and livelihoods", "Travel and mobility", "Media and stories",
];

export const NETWORK = [
  "A developer or builder", "A designer", "Someone in government or a public body",
  "People from my target community", "A domain expert", "A mentor who has built something",
  "Potential first customers", "Funders or grant makers", "A lawyer or CA", "A ready volunteer or helper",
];

export const PROGRESS_STEPS = [
  { id: "thought", label: "Just a thought", line: "It lives in my head." },
  { id: "talked", label: "I have talked about it", line: "A few people know." },
  { id: "sketched", label: "I have sketched it", line: "Notes, drawings or a rough plan." },
  { id: "prototype", label: "I have made something", line: "A rough demo or a pilot." },
  { id: "users", label: "People are using it", line: "Real users, even a handful." },
] as const;

// ---- Octalysis (Yu-kai Chou). Used as a reflective lens, not a test. ----

export interface Drive {
  id: DriveId;
  n: number;
  name: string;
  short: string;
  hat: "white" | "black" | "mixed";
  /** The moment shown inside the Eight Petals experience. */
  moment: string;
  /** What moving toward it might say, in plain words. */
  towardLine: string;
  /** How ARO itself uses this drive. */
  aroUses: string;
}

export const DRIVES: Drive[] = [
  {
    id: "meaning", n: 1, name: "Epic Meaning and Calling", short: "Meaning", hat: "white",
    moment: "A health worker in a district you have never visited tells you her patients now get follow-ups because of what you built. You realise this is bigger than your company.",
    towardLine: "being part of something larger than yourself",
    aroUses: "Your Sankalp, a one-line resolve, sits at the centre of your mandala and heads your roadmap.",
  },
  {
    id: "accomplish", n: 2, name: "Development and Accomplishment", short: "Progress", hat: "white",
    moment: "After weeks of fumbling, the first version runs from start to finish. You scroll back through every problem you got past to reach it.",
    towardLine: "visible progress and getting better at hard things",
    aroUses: "Each experience you finish adds a petal to your mandala.",
  },
  {
    id: "creativity", n: 3, name: "Empowerment of Creativity and Feedback", short: "Making", hat: "white",
    moment: "At midnight you try an odd idea, change one thing and watch the result change at once. You keep going to see what else works.",
    towardLine: "experimenting and seeing the effect of your choices",
    aroUses: "Every activity is a small thing to arrange, weave or untangle, with a visible result.",
  },
  {
    id: "ownership", n: 4, name: "Ownership and Possession", short: "Ownership", hat: "mixed",
    moment: "The name, the choices and the craft are all yours. Nobody tells you this is not how it is done here.",
    towardLine: "building something that is yours and carries your decisions",
    aroUses: "Your mandala is generated from your own words. Nobody else gets the same one.",
  },
  {
    id: "social", n: 5, name: "Social Influence and Relatedness", short: "Belonging", hat: "mixed",
    moment: "A small circle of friends and mentors meets every week. You would miss them if you stopped. Your family tells the neighbours what you are making.",
    towardLine: "building with and for people who matter to you",
    aroUses: "Your roadmap asks for a Sakshi, a witness who will check in on you.",
  },
  {
    id: "scarcity", n: 6, name: "Scarcity and Impatience", short: "Scarcity", hat: "black",
    moment: "Only thirty places exist in the pilot, and they close on Friday. Everyone is racing. You get in.",
    towardLine: "the pull of limited chances and racing the clock",
    aroUses: "Diyas are limited on purpose, so every choice costs something.",
  },
  {
    id: "curiosity", n: 7, name: "Unpredictability and Curiosity", short: "Surprise", hat: "black",
    moment: "Every user call surprises you. You never know what you will learn next from the field, and that is what keeps you going.",
    towardLine: "not knowing what comes next and finding out",
    aroUses: "Twists arrive mid-activity and each experience ends with a sealed reveal.",
  },
  {
    id: "loss", n: 8, name: "Loss and Avoidance", short: "Avoiding loss", hat: "black",
    moment: "If you do not ship this quarter, the window with the district officer closes and someone else gets the contract.",
    towardLine: "protecting what you have and not letting a window close",
    aroUses: "Affordable loss: you set what you can lose without losing sleep, and directions are checked against it.",
  },
];

export const DRIVE_BY_ID = Object.fromEntries(DRIVES.map((d) => [d.id, d])) as Record<DriveId, Drive>;

// ---- Purusharthas: four aims, used to say what this venture must give you ----

export const AIMS: { id: AimId; name: string; deva: string; gloss: string; ask: string }[] = [
  { id: "dharma", name: "Dharma", deva: "धर्म", gloss: "Purpose and contribution", ask: "Doing right by the people this serves" },
  { id: "artha", name: "Artha", deva: "अर्थ", gloss: "Livelihood and security", ask: "Earning, stability, a base to stand on" },
  { id: "kama", name: "Kama", deva: "काम", gloss: "Craft and delight", ask: "Enjoying the making of it" },
  { id: "moksha", name: "Moksha", deva: "मोक्ष", gloss: "Freedom and autonomy", ask: "Control over your time and choices" },
];

// ---- Rasas, shortened to six, for after-the-fact reflection ----

export const RASAS: { id: RasaId; label: string; deva: string; line: string }[] = [
  { id: "veera", label: "Courage", deva: "वीर", line: "I felt up for it" },
  { id: "adbhuta", label: "Wonder", deva: "अद्भुत", line: "I wanted to see more" },
  { id: "shanta", label: "Calm", deva: "शांत", line: "Things felt clear" },
  { id: "hasya", label: "Lightness", deva: "हास्य", line: "It was fun" },
  { id: "karuna", label: "Care", deva: "करुण", line: "I thought of the people" },
  { id: "bhayanaka", label: "Unease", deva: "भय", line: "Something felt off" },
];

// ---- Experiences ----

export interface ExperienceMeta {
  id: ExperienceId;
  title: string;
  deva: string;
  minutes: number;
  line: string;
  lens: string;
  reflect: string;
  evaluates: string;
  /** Short steps inside the activity, not counting the closing reflection. */
  steps: number;
}

export const EXPERIENCES: ExperienceMeta[] = [
  {
    id: "hands", title: "Open your hands", deva: "खुले हाथ", minutes: 6,
    line: "What you know, who you know, and what you can put in.",
    lens: "Effectuation: start from the means you already hold, and decide what you can afford to lose.",
    reflect: "Which one made you hesitate?",
    evaluates: "Self-reported skills, interests, working preferences, time and resources.",
    steps: 7,
  },
  {
    id: "bazaar", title: "A week in the bazaar", deva: "बाज़ार का हफ़्ता", minutes: 5,
    line: "Ten lamps, seven demands, and a surprise on Wednesday.",
    lens: "Scarcity and trade-offs. What you protect when the week shrinks says more than what you plan.",
    reflect: "What did you protect when the week got smaller?",
    evaluates: "Prioritising, trade-offs and adapting to change.",
    steps: 3,
  },
  {
    id: "knot", title: "Untie the knot", deva: "गाँठ खोलो", minutes: 6,
    line: "Twelve clues, one stubborn problem. Find what is really going on.",
    lens: "Problem decomposition and systems thinking, on a case that is deliberately messy.",
    reflect: "Which card were you least sure about?",
    evaluates: "Breaking a problem down, finding the core, seeing connections.",
    steps: 5,
  },
  {
    id: "loom", title: "Weave the first journey", deva: "ताना-बाना", minutes: 5,
    line: "Weave a new user's first few minutes. Then a thread snaps.",
    lens: "Practical execution: scope, sequence and what you cut when the budget shrinks.",
    reflect: "What did your cut cost the user?",
    evaluates: "Product thinking, scoping and practical execution.",
    steps: 3,
  },
  {
    id: "petals", title: "Eight petals", deva: "अष्टदल", minutes: 4,
    line: "Open each petal, light five flames, then step away from two.",
    lens: "Octalysis, a framework for what moves people, used here as a mirror and not a test.",
    reflect: "Which moment surprised you?",
    evaluates: "What draws you toward the work and what you would avoid.",
    steps: 3,
  },
];

export const EXPERIENCE_BY_ID = Object.fromEntries(EXPERIENCES.map((e) => [e.id, e])) as Record<ExperienceId, ExperienceMeta>;
