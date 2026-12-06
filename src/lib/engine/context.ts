import type { AroState, AssistantId, ImportedProfile, LinkKind, SkillId } from "../types";
import { INTERESTS, NETWORK, SKILLS, SORT_SKILLS, skillLabel } from "../data/content";

// Context the founder chooses to bring: links, a short bio, and an answer pasted back
// from their own ChatGPT or Claude. ARO never logs in anywhere and never fetches these pages.
// It writes a prompt, the founder runs it in their assistant, and pastes the reply back.

export const LINK_KINDS: { id: LinkKind; label: string; placeholder: string; host?: RegExp }[] = [
  { id: "linkedin", label: "LinkedIn", placeholder: "linkedin.com/in/yourname", host: /(^|\.)linkedin\.com$/ },
  { id: "x", label: "X (Twitter)", placeholder: "x.com/yourname", host: /(^|\.)(x|twitter)\.com$/ },
  { id: "instagram", label: "Instagram", placeholder: "instagram.com/yourname", host: /(^|\.)instagram\.com$/ },
  { id: "github", label: "GitHub", placeholder: "github.com/yourname", host: /(^|\.)github\.com$/ },
  { id: "portfolio", label: "Portfolio", placeholder: "behance.net/you, notion page, drive folder" },
  { id: "website", label: "Website", placeholder: "yourproject.in" },
];

export const ASSISTANTS: { id: Exclude<AssistantId, "other">; name: string }[] = [
  { id: "chatgpt", name: "ChatGPT" },
  { id: "claude", name: "Claude" },
];

/** Accepts "linkedin.com/in/x" or a full URL. Returns a clean https URL, or null if it is not a link. */
export function normaliseUrl(input: string): string | null {
  const t = input.trim();
  if (!t) return null;
  const withScheme = /^https?:\/\//i.test(t) ? t : `https://${t.replace(/^\/+/, "")}`;
  try {
    const u = new URL(withScheme);
    if (!u.hostname.includes(".") || /\s/.test(t)) return null;
    return u.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

/** Which kind of link this looks like, so a pasted URL can land in the right slot. */
export function detectLinkKind(url: string): LinkKind | null {
  const n = normaliseUrl(url);
  if (!n) return null;
  const host = new URL(n).hostname.replace(/^www\./, "");
  for (const k of LINK_KINDS) if (k.host && k.host.test(host)) return k.id;
  if (/behance|dribbble|notion\.site|medium\.com|substack|drive\.google/.test(host)) return "portfolio";
  return null;
}

/** Opens the founder's assistant with the prompt already typed in. Copying is always offered too. */
export function assistantUrl(id: Exclude<AssistantId, "other">, prompt: string): string {
  const q = encodeURIComponent(prompt);
  return id === "chatgpt" ? `https://chatgpt.com/?q=${q}` : `https://claude.ai/new?q=${q}`;
}

const SKILL_NAMES = SORT_SKILLS.map((id) => skillLabel(id));

export function bridgePrompt(state: AroState): string {
  const links = Object.values(state.context.links).filter(Boolean) as string[];
  const idea = state.idea.pitch.trim();
  const lines = [
    "I am using ARO, a tool that helps first-time founders see what they can realistically build. Please describe me so I can skip some of its questions.",
    "",
    "Use only what you already know about me from our past conversations and your memory" + (links.length ? ", plus these public pages of mine if you can open them:" : "."),
    ...links.map((l) => `- ${l}`),
    ...(idea ? ["", `For context, my idea is: "${idea}"`] : []),
    "",
    "Rules:",
    "- Do not guess or flatter. If you do not know something, write unknown.",
    "- Keep what you know apart from what you are inferring. Put inferences and doubts under UNSURE.",
    `- For skills, use only these names: ${SKILL_NAMES.join("; ")}.`,
    `- For interests, use only: ${INTERESTS.join("; ")}.`,
    `- For people I can call, use only: ${NETWORK.join("; ")}.`,
    "",
    "Reply with exactly this block and nothing else:",
    "",
    "ARO-PROFILE",
    "CAN_DO: skills I have clearly done before",
    "WITH_EFFORT: skills I can manage slowly or with help",
    "WANT_TO_LEARN: skills I have said I want to get better at",
    "RATHER_HAND_OFF: skills I avoid or have said I dislike",
    "INTERESTS:",
    "PEOPLE_I_CAN_CALL:",
    "HOURS_PER_WEEK: a number, or unknown",
    "ABOUT_ME: two plain sentences",
    "UNSURE:",
    "END",
  ];
  return lines.join("\n");
}

// ---- Reading text into skills and interests ----

const SKILL_WORDS: Partial<Record<SkillId, RegExp>> = {
  design: /\b(ux|ui|design(er|ing)?|figma|visual)\b/i,
  nocode: /\b(no-?code|low-?code|airtable|glide|zapier|bubble|notion|prototyp\w*)\b/i,
  frontend: /\b(front-?end|react|next\.?js|flutter|android|ios|mobile app|web dev\w*|javascript|typescript)\b/i,
  backend: /\b(back-?end|apis?|databases?|sql|postgres|node\.?js|django|python|devops|cloud)\b/i,
  ml: /\b(ai|ml|machine learning|nlp|speech|asr|tts|llms?|data scien\w*|deep learning)\b/i,
  research: /\b(user research|interviews?|ethnograph\w*|surveys?|field research|usability)\b/i,
  sales: /\b(sales|selling|business development|partnerships?|account manag\w*|b2b)\b/i,
  growth: /\b(growth|marketing|seo|community|distribution|go-to-market|gtm)\b/i,
  story: /\b(writ\w+|content|storytell\w*|journalis\w*|communications?|copy\w*)\b/i,
  ops: /\b(operations|ops|field work|logistics|program manag\w*|project manag\w*|supply chain)\b/i,
  finance: /\b(finance|accounting|chartered accountant|fundrais\w*|investment|banking|budget\w*)\b/i,
  legal: /\b(legal|law|lawyer|compliance|contracts?|policy)\b/i,
  lead: /\b(led|lead\w*|manag(er|ed) a team|head of|co-?founder|founder|team lead)\b/i,
};

const INTEREST_WORDS: Record<string, RegExp> = {
  "Farming and food": /\b(farm\w*|agri\w*|krishi|crops?|food|kisan)\b/i,
  "Learning and schools": /\b(educat\w*|schools?|teach\w*|edtech|learning|students?)\b/i,
  "Health and care": /\b(health\w*|clinic\w*|care|medical|hospital\w*|asha)\b/i,
  "Government and public services": /\b(government|public (sector|service)|civic|govtech|district|panchayat)\b/i,
  "Money and credit": /\b(fintech|credit|loans?|payments?|upi|banking|khata|ledger)\b/i,
  "Language and voice": /\b(voice|language|speech|translat\w*|vernacular|marathi|hindi|kannada|tamil|bhashini)\b/i,
  "Climate and energy": /\b(climate|energy|solar|sustainab\w*|carbon|water)\b/i,
  "Small shops and trade": /\b(kirana|retail|shops?|msme|trade|merchants?|d2c)\b/i,
  "Craft and culture": /\b(craft\w*|artisans?|culture|handloom|heritage|art)\b/i,
  "Work and livelihoods": /\b(livelihoods?|jobs|employment|skilling|gig work\w*)\b/i,
  "Travel and mobility": /\b(mobility|transport\w*|travel|logistics)\b/i,
  "Media and stories": /\b(media|films?|podcast\w*|stories|journalis\w*|creator\w*)\b/i,
};

/** Skills and interests a piece of free text mentions. A mention is a hint, never a rating. */
export function suggestFromText(text: string): { skills: SkillId[]; interests: string[] } {
  const t = text || "";
  const skills = (Object.entries(SKILL_WORDS) as [SkillId, RegExp][]).filter(([, re]) => re.test(t)).map(([id]) => id);
  const interests = Object.entries(INTEREST_WORDS).filter(([, re]) => re.test(t)).map(([k]) => k);
  return { skills, interests };
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

function matchSkill(token: string): SkillId | null {
  const n = norm(token);
  if (!n || n === "unknown" || n === "none") return null;
  const exact = SKILLS.find((s) => norm(s.label) === n);
  if (exact) return exact.id;
  const partial = n.length >= 4 ? SKILLS.find((s) => norm(s.label).includes(n) || n.includes(norm(s.label))) : undefined;
  if (partial) return partial.id;
  for (const [id, re] of Object.entries(SKILL_WORDS) as [SkillId, RegExp][]) if (re.test(token)) return id;
  if (/domain|subject|lived/.test(n)) return "domain";
  return null;
}

function matchFrom(list: string[], token: string, words?: Record<string, RegExp>): string | null {
  const n = norm(token);
  if (!n || n === "unknown" || n === "none") return null;
  const hit = list.find((x) => norm(x) === n) ?? list.find((x) => norm(x).includes(n) || n.includes(norm(x)));
  if (hit) return hit;
  if (words) for (const [k, re] of Object.entries(words)) if (re.test(token)) return k;
  return null;
}

const KEYS = ["CAN_DO", "WITH_EFFORT", "WANT_TO_LEARN", "RATHER_HAND_OFF", "INTERESTS", "PEOPLE_I_CAN_CALL", "HOURS_PER_WEEK", "ABOUT_ME", "UNSURE"] as const;
type Key = (typeof KEYS)[number];

function fields(text: string): Partial<Record<Key, string>> {
  const out: Partial<Record<Key, string>> = {};
  let current: Key | null = null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/^[\s>*`#-]+/, "").replace(/[*`]+/g, "");
    const m = line.match(/^([A-Z_ ]{4,24})\s*[:\-–]\s*(.*)$/);
    const key = m ? (m[1].trim().replace(/ /g, "_") as Key) : null;
    if (key && (KEYS as readonly string[]).includes(key)) {
      current = key;
      out[key] = m![2].trim();
    } else if (/^END\b/.test(line.trim())) {
      current = null;
    } else if (current && line.trim()) {
      const prose = current === "ABOUT_ME" || current === "UNSURE";
      out[current] = [out[current], line.trim()].filter(Boolean).join(prose ? " " : "; ");
    }
  }
  return out;
}

const split = (v?: string) => (v ?? "").split(/[,;\n]/).map((x) => x.trim().replace(/\.$/, "")).filter(Boolean);

export interface ParseResult {
  ok: boolean;
  parsed: ImportedProfile;
  /** How many fields were understood, so the screen can say so plainly. */
  understood: number;
}

/** Reads the ARO-PROFILE block, forgiving of markdown, bullets and small changes in wording. */
export function parseBridgeReply(text: string): ParseResult {
  const f = fields(text);
  const used = new Set<SkillId>();
  const skillsOf = (v?: string) => {
    const out: SkillId[] = [];
    for (const tok of split(v)) {
      const id = matchSkill(tok);
      if (id && !used.has(id) && SORT_SKILLS.includes(id)) { used.add(id); out.push(id); }
    }
    return out;
  };
  const strong = skillsOf(f.CAN_DO);
  const working = skillsOf(f.WITH_EFFORT);
  const learning = skillsOf(f.WANT_TO_LEARN);
  const notyet = skillsOf(f.RATHER_HAND_OFF);
  const uniq = (xs: (string | null)[]) => [...new Set(xs.filter(Boolean) as string[])];
  const interests = uniq(split(f.INTERESTS).map((t) => matchFrom(INTERESTS, t, INTEREST_WORDS))).slice(0, 5);
  const network = uniq(split(f.PEOPLE_I_CAN_CALL).map((t) => matchFrom(NETWORK, t)));
  const h = Number((f.HOURS_PER_WEEK ?? "").match(/\d+/)?.[0]);
  const hours = Number.isFinite(h) && h >= 1 && h <= 80 ? Math.min(40, Math.max(2, h)) : undefined;
  const clean = (v?: string) => (v && !/^unknown\.?$/i.test(v.trim()) ? v.trim() : undefined);
  const parsed: ImportedProfile = { strong, working, learning, notyet, interests, network, hours, about: clean(f.ABOUT_ME), unsure: clean(f.UNSURE) };
  const understood = [strong.length + working.length + learning.length + notyet.length > 0, interests.length > 0, network.length > 0, hours !== undefined, !!parsed.about].filter(Boolean).length;
  return { ok: understood > 0, parsed, understood };
}

/** The rating ARO will suggest for a skill, and where the suggestion came from. */
export function suggestedRating(state: AroState, id: SkillId): { rating?: "strong" | "working" | "learning" | "notyet"; from?: string; mentioned?: boolean } {
  const imp = state.context.imported;
  const from = imp ? (imp.source === "claude" ? "Claude" : imp.source === "chatgpt" ? "ChatGPT" : "your assistant") : undefined;
  if (imp) {
    const p = imp.parsed;
    if (p.strong.includes(id)) return { rating: "strong", from };
    if (p.working.includes(id)) return { rating: "working", from };
    if (p.learning.includes(id)) return { rating: "learning", from };
    if (p.notyet.includes(id)) return { rating: "notyet", from };
  }
  const mentioned = suggestFromText(`${state.context.bio} ${imp?.parsed.about ?? ""}`).skills.includes(id);
  return { mentioned };
}

export function hasContext(state: AroState): boolean {
  return !!state.context.imported || !!state.context.bio.trim() || Object.values(state.context.links).some(Boolean);
}
