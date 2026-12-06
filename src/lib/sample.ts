import type { AroState } from "./types";

export const DEFAULT_PROFILE: AroState["profile"] = {
  ratings: {},
  network: [],
  interests: [],
  hours: 6,
  runwayMonths: 4,
  affordableLoss: 25000,
  prefs: { pace: 50, company: 50, structure: 50 },
  aims: { dharma: 2, artha: 2, kama: 2, moksha: 2 },
  dismissed: [],
  notes: "",
};

export function emptyState(): AroState {
  return {
    version: 1,
    sample: false,
    idea: {
      name: "", pitch: "", problem: "", users: "", progress: "thought",
      summary: "", summaryEdited: false, sankalp: "", confirmed: false,
    },
    profile: { ...DEFAULT_PROFILE, prefs: { ...DEFAULT_PROFILE.prefs }, aims: { ...DEFAULT_PROFILE.aims } },
    context: { links: {}, bio: "", skipped: false },
    drafts: {},
    nudgesDismissed: [],
    experiences: {},
    breakdown: { scope: "sapling", toggles: {}, sizes: {}, custom: [], confirmed: false },
    companion: [],
    updatedAt: new Date().toISOString(),
  };
}

/** A sample founder, Meera, so every screen can be seen filled. Clearly labelled as sample data. */
export function sampleState(): AroState {
  const base = emptyState();
  const profile: AroState["profile"] = {
    ratings: {
      sales: "strong", ops: "strong", domain: "strong", research: "working", story: "working",
      growth: "working", finance: "working", lead: "working", design: "working",
      nocode: "learning", ml: "learning",
      frontend: "notyet", backend: "notyet", legal: "notyet",
    },
    network: ["People from my target community", "Potential first customers", "A mentor who has built something"],
    interests: ["Small shops and trade", "Language and voice", "Money and credit"],
    hours: 8,
    runwayMonths: 5,
    affordableLoss: 40000,
    prefs: { pace: 60, company: 40, structure: 55 },
    aims: { dharma: 3, artha: 2, kama: 1, moksha: 2 },
    dismissed: [],
    notes: "",
  };
  return {
    ...base,
    sample: true,
    idea: {
      name: "Bol Khata",
      pitch: "A voice-first ledger for kirana shopkeepers. They say a sale or a credit entry in Marathi, Hindi or Kannada and it is written down, with a gentle reminder when dues are late.",
      problem: "Small shopkeepers keep credit in notebooks, forget who owes what, and cannot type in English-first apps.",
      users: "Kirana shop owners in Tier-2 towns in Maharashtra and Karnataka, mostly over 40.",
      progress: "talked",
      summary: "",
      summaryEdited: false,
      sankalp: "I am building Bol Khata so a shopkeeper in Nanded can run her credit book by speaking Marathi.",
      confirmed: true,
    },
    profile,
    context: { links: {}, bio: "Ran my family's kirana in Nanded for six years before moving to Pune for a sales job.", skipped: true },
    experiences: {
      hands: {
        ratings: profile.ratings, network: profile.network, interests: profile.interests,
        hours: profile.hours, runwayMonths: profile.runwayMonths, affordableLoss: profile.affordableLoss,
        prefs: profile.prefs, aims: profile.aims,
        reflection: { rasa: "shanta", note: "I hesitated over backend. I know what it is, I just do not want to be the one doing it." },
      },
      bazaar: {
        first: { build: 3, talk: 3, polish: 0, paper: 1, learn: 1, help: 1, rest: 1 },
        twistId: "officer",
        second: { build: 2, talk: 2, officer: 2, paper: 0, learn: 0, help: 1, rest: 1, polish: 0 },
        reflection: { rasa: "veera", note: "I gave up learning first. Talking to shopkeepers felt non-negotiable." },
      },
      knot: {
        placement: {
          k1: "people", k2: "noise", k3: "shop", k4: "people", k5: "noise", k6: "noise",
          k7: "people", k8: "money", k9: "noise", k10: "money", k11: "people", k12: "shop",
        },
        coreId: "habit",
        evidence: ["k3", "k4", "k8"],
        links: [["k3", "k12"], ["k4", "k11"], ["k3", "k8"]],
        reflection: { rasa: "adbhuta", note: "Card 2 on delivery. I could not tell if two days was good or bad." },
      },
      loom: {
        flow: ["language", "need", "core", "result", "feedback"],
        trimmed: ["language", "need", "core", "result"],
        removed: "feedback",
        success: "A shopkeeper says one sale out loud and sees it written back correctly.",
        reflection: { rasa: "karuna", note: "Cutting feedback cost me the way to learn. I would do weekly calls to make up for it." },
      },
      petals: {
        toward: { meaning: 2, accomplish: 1, creativity: 0, ownership: 0, social: 1, scarcity: 0, curiosity: 1, loss: 0 },
        away: ["loss", "scarcity"],
        reflection: { rasa: "adbhuta", note: "The health worker moment got to me more than I expected." },
      },
    },
    breakdown: { scope: "sapling", toggles: {}, sizes: {}, custom: [], confirmed: true },
  };
}
