// Structured data for ARO. Everything the founder sees is derived from these shapes.

export type SkillId =
  | "prioritise" | "adapt" | "analysis" | "systems" | "product" | "scoping"
  | "design" | "nocode" | "frontend" | "backend" | "ml"
  | "research" | "sales" | "growth" | "ops" | "finance" | "legal" | "story" | "domain" | "lead";

export type SkillCategory = "Think" | "Build" | "Reach" | "Run";

export interface Skill {
  id: SkillId;
  label: string;
  category: SkillCategory;
  /** Can an ARO experience show this skill? If not, it stays self-reported. */
  observable: boolean;
  blurb: string;
}

export type SelfRating = "strong" | "working" | "learning" | "notyet";
export type Size = "S" | "M" | "L";

export type DriveId =
  | "meaning" | "accomplish" | "creativity" | "ownership"
  | "social" | "scarcity" | "curiosity" | "loss";
export type AimId = "dharma" | "artha" | "kama" | "moksha";
export type RasaId = "veera" | "adbhuta" | "shanta" | "hasya" | "karuna" | "bhayanaka";
export type ExperienceId = "hands" | "bazaar" | "knot" | "loom" | "petals";

export type Progress = "thought" | "talked" | "sketched" | "prototype" | "users";

export interface Idea {
  name: string;
  pitch: string;
  problem: string;
  users: string;
  progress: Progress;
  summary: string;
  summaryEdited: boolean;
  sankalp: string;
  confirmed: boolean;
}

export interface Reflection {
  rasa?: RasaId;
  note?: string;
}

export interface HandsResult {
  ratings: Partial<Record<SkillId, SelfRating>>;
  network: string[];
  interests: string[];
  hours: number;
  runwayMonths: number;
  affordableLoss: number;
  prefs: { pace: number; company: number; structure: number };
  aims: Record<AimId, number>;
  reflection: Reflection;
}

export interface BazaarResult {
  first: Record<string, number>;
  twistId: string;
  second: Record<string, number>;
  reflection: Reflection;
}

export interface KnotResult {
  placement: Record<string, string>;
  coreId: string;
  coreCustom?: string;
  evidence: string[];
  links: [string, string][];
  reflection: Reflection;
}

export interface LoomResult {
  flow: string[];
  trimmed: string[];
  removed?: string;
  success: string;
  reflection: Reflection;
}

export interface PetalsResult {
  toward: Record<DriveId, number>;
  away: DriveId[];
  reflection: Reflection;
}

export interface Experiences {
  hands?: HandsResult;
  bazaar?: BazaarResult;
  knot?: KnotResult;
  loom?: LoomResult;
  petals?: PetalsResult;
}

export interface ProfileState {
  ratings: Partial<Record<SkillId, SelfRating>>;
  network: string[];
  interests: string[];
  hours: number;
  runwayMonths: number;
  affordableLoss: number;
  prefs: { pace: number; company: number; structure: number };
  aims: Record<AimId, number>;
  /** Observations the founder said do not sound like them. */
  dismissed: string[];
  /** Founder's own notes on their profile. */
  notes: string;
}

export interface IdeaComponent {
  id: string;
  name: string;
  description: string;
  kind: "technical" | "non-technical";
  tier: "core" | "extend" | "later";
  skills: { id: SkillId; weight: 1 | 2 | 3 }[];
  dependsOn: string[];
  resources: string[];
  size: Size;
  custom?: boolean;
  note?: string;
}

export type Scope = "seed" | "sapling" | "tree" | "custom";

export interface BreakdownState {
  scope: Scope;
  toggles: Record<string, boolean>;
  sizes: Record<string, Size>;
  custom: IdeaComponent[];
  confirmed: boolean;
}

export type DirectionKey = "solo" | "learn" | "pair";

export interface RoadmapItem {
  id: string;
  text: string;
  done: boolean;
}

export interface Milestone {
  id: string;
  title: string;
  window: string;
  detail: string;
  done: boolean;
}

export interface Assumption {
  id: string;
  text: string;
  test: string;
  status: "untested" | "testing" | "holds" | "fails";
}

export interface Roadmap {
  direction: DirectionKey;
  why: string;
  milestones: Milestone[];
  actions: RoadmapItem[];
  assumptions: Assumption[];
  skillsToDevelop: string[];
  support: string[];
  witness: { name: string; date: string };
  generatedAt: string;
  edited: boolean;
}

export interface CompanionMessage {
  id: string;
  from: "you" | "saathi";
  text: string;
}

// ---- Context the founder chooses to bring (all optional) ----

export type LinkKind = "linkedin" | "x" | "instagram" | "github" | "portfolio" | "website";
export type AssistantId = "chatgpt" | "claude" | "other";

/** What ARO could read from an answer the founder pasted back from their own assistant. */
export interface ImportedProfile {
  strong: SkillId[];
  working: SkillId[];
  learning: SkillId[];
  notyet: SkillId[];
  interests: string[];
  network: string[];
  hours?: number;
  about?: string;
  unsure?: string;
}

export interface FounderContext {
  links: Partial<Record<LinkKind, string>>;
  bio: string;
  imported?: { source: AssistantId; raw: string; parsed: ImportedProfile; at: string };
  /** The founder said "not now" to bringing context. */
  skipped: boolean;
}

/** A half-finished experience, so leaving does not lose the work. */
export interface Draft {
  step: number;
  data: Record<string, unknown>;
  at: string;
}

export interface AroState {
  version: 1;
  sample: boolean;
  idea: Idea;
  profile: ProfileState;
  context: FounderContext;
  drafts: Partial<Record<ExperienceId, Draft>>;
  nudgesDismissed: string[];
  experiences: Experiences;
  breakdown: BreakdownState;
  chosenDirection?: DirectionKey;
  roadmap?: Roadmap;
  companion: CompanionMessage[];
  updatedAt: string;
}

// ---- Derived shapes (never stored) ----

export interface Observation {
  id: string;
  experience: ExperienceId;
  skill?: SkillId;
  /** 1 = glimpse (one moment), 2 = seen (consistent across the activity). */
  strength: 1 | 2;
  text: string;
}

export type FitStatus = "seen" | "claimed" | "learn" | "support";

export interface SkillFit {
  skill: SkillId;
  status: FitStatus;
  need: number;
  reason: string;
}

export interface Direction {
  key: DirectionKey;
  title: string;
  line: string;
  build: string[];
  componentIds: string[];
  why: string[];
  independent: SkillId[];
  learn: SkillId[];
  outsource: SkillId[];
  partnerProfile?: string;
  hours: number;
  weeks: number;
  complexity: 1 | 2 | 3 | 4 | 5;
  budgetNote: string;
  tradeoffs: string[];
  meters: { label: string; value: number; note: string }[];
  aims: Record<AimId, number>;
  aimFit: number;
  fit: number;
}
