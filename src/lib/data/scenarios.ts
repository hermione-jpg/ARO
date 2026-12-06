// Prototype scenario content for the five experiences.
// Clearly labelled in the UI as prototype data. Swap for authored or generated cases later.

export interface Priority {
  id: string;
  label: string;
  hint: string;
}

export const BAZAAR = {
  total: 10,
  cap: 4,
  intro:
    "Your first pilot is in two weeks, in a town you do not know well. This week you have ten diyas. Each is a half-day of focus. Put at most four on any one thing.",
  priorities: [
    { id: "build", label: "Build the core feature", hint: "The thing the pilot depends on." },
    { id: "talk", label: "Talk to people who might use it", hint: "Visits, calls, listening." },
    { id: "polish", label: "Make it look good", hint: "Logo, colours, screens." },
    { id: "paper", label: "Registration and paperwork", hint: "GST, agreements, permissions." },
    { id: "learn", label: "Learn a skill you lack", hint: "A course, a tutorial, a mentor." },
    { id: "help", label: "Find a helper or partner", hint: "Someone to share the load." },
    { id: "rest", label: "Keep a reserve", hint: "Rest, buffer, a day for surprises." },
  ] as Priority[],
  twists: [
    {
      id: "rain",
      text: "Heavy rain cuts the roads for three days. You lose three diyas.",
      lose: 3,
    },
    {
      id: "officer",
      text: "A district officer offers a meeting, tomorrow only. It will take two diyas out of your week, and it might open a door.",
      lose: 2,
      add: { id: "officer", label: "Take the officer's meeting", hint: "Tomorrow only." } as Priority,
    },
    {
      id: "laptop",
      text: "Your laptop dies. Getting it fixed or borrowing one takes two diyas.",
      lose: 2,
      add: { id: "laptop", label: "Fix or borrow a laptop", hint: "You cannot build without it." } as Priority,
    },
    {
      id: "helper",
      text: "The one person who promised to help drops out. You lose two diyas to finding someone else, and the plan has a hole in it.",
      lose: 2,
    },
  ],
};

export type BucketId = "people" | "shop" | "money" | "noise";

export interface KnotCard {
  id: string;
  text: string;
  expected: BucketId;
  accept: BucketId[];
  relevant: boolean;
}

export const KNOT = {
  title: "The second order never comes",
  intro:
    "Kirana Connect lets people in a Tier-2 town order from neighbourhood grocery shops on their phone. Six months in, 62% of installs place a first order. Only 9% of those place a second. The founder asks you what is going on.",
  buckets: [
    { id: "people" as BucketId, label: "Customers and language", hint: "Who they are and how they speak." },
    { id: "shop" as BucketId, label: "Shopkeepers", hint: "How shops actually work." },
    { id: "money" as BucketId, label: "Money and timing", hint: "How and when people pay." },
    { id: "noise" as BucketId, label: "Set aside", hint: "Probably not the cause." },
  ],
  cards: [
    { id: "k1", text: "62% of installs place a first order. Only 9% of those place a second.", expected: "people", accept: ["people", "shop", "money"], relevant: true },
    { id: "k2", text: "Delivery takes about two days, the same as the shop's own scooter boy.", expected: "noise", accept: ["noise", "shop"], relevant: false },
    { id: "k3", text: "Shopkeepers confirm orders on WhatsApp, then forget to update the app.", expected: "shop", accept: ["shop"], relevant: true },
    { id: "k4", text: "Seven in ten users read Marathi or Hindi. The onboarding tour is in English.", expected: "people", accept: ["people"], relevant: true },
    { id: "k5", text: "A rival app ran 10% off for one week in March.", expected: "noise", accept: ["noise", "money"], relevant: false },
    { id: "k6", text: "App store rating: 4.3 stars.", expected: "noise", accept: ["noise"], relevant: false },
    { id: "k7", text: "Users who phoned support once reordered three times more often.", expected: "people", accept: ["people", "shop"], relevant: true },
    { id: "k8", text: "55% choose cash on delivery. The app cannot mark it as paid, so shops keep a notebook.", expected: "money", accept: ["money", "shop"], relevant: true },
    { id: "k9", text: "The logo and colours were redesigned last month.", expected: "noise", accept: ["noise"], relevant: false },
    { id: "k10", text: "In the old WhatsApp group, most reorders came in the first week of the month.", expected: "money", accept: ["money", "people"], relevant: true },
    { id: "k11", text: "Only 18% of users allowed notifications.", expected: "people", accept: ["people"], relevant: true },
    { id: "k12", text: "Two shopkeepers stopped opening the dashboard after the last update.", expected: "shop", accept: ["shop"], relevant: true },
  ] as KnotCard[],
  cores: [
    { id: "surface", text: "The app looks dated and feels slow.", deep: false },
    { id: "price", text: "Rivals are winning on discounts.", deep: false },
    { id: "delivery", text: "Delivery is too slow.", deep: false },
    {
      id: "habit",
      text: "People and shops already order by phone and WhatsApp, in their own language, and the app does not fit how they speak, pay or follow up.",
      deep: true,
    },
  ],
  /** Relationships the sample case was built around. A different reading can still be valid. */
  validLinks: [
    ["k3", "k12"], ["k4", "k11"], ["k3", "k8"], ["k4", "k7"], ["k8", "k10"], ["k7", "k3"],
  ] as [string, string][],
  maxEvidence: 3,
  maxLinks: 5,
};

export interface LoomBlock {
  id: string;
  label: string;
  hint: string;
  cost: 1 | 2;
  heavy?: boolean;
}

export const LOOM = {
  budget: 6,
  cutTo: 5,
  intro:
    "You have six threads. Weave what a brand-new user does the first time they meet your idea. Add steps, drag to reorder, and keep to the budget.",
  blocks: [
    { id: "welcome", label: "A short welcome", hint: "One line on what this does for them.", cost: 1 },
    { id: "language", label: "Choose a language", hint: "Before anything else is shown.", cost: 1 },
    { id: "signin", label: "Sign in with phone OTP", hint: "Needed if you must know who they are.", cost: 1 },
    { id: "need", label: "Say what they need", hint: "Type, tap or speak.", cost: 1 },
    { id: "core", label: "The core moment", hint: "The thing your idea exists to do.", cost: 2 },
    { id: "result", label: "See the result", hint: "A clear confirmation or answer.", cost: 1 },
    { id: "pay", label: "Pay inside the product", hint: "Payments, refunds and receipts.", cost: 2, heavy: true },
    { id: "profile", label: "Build a full profile", hint: "Photo, address, preferences.", cost: 2, heavy: true },
    { id: "invite", label: "Invite someone", hint: "Share it with another person.", cost: 1 },
    { id: "feedback", label: "One-tap: did this help?", hint: "How you learn.", cost: 1 },
    { id: "remind", label: "A reminder to return", hint: "A message that brings them back.", cost: 1 },
    { id: "approve", label: "Wait for admin approval", hint: "Someone checks them first.", cost: 2, heavy: true },
  ] as LoomBlock[],
};
