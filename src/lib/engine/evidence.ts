import type {
  AroState, BazaarResult, DriveId, Experiences, KnotResult, LoomResult, Observation, PetalsResult, SkillId,
} from "../types";
import { BAZAAR, KNOT, LOOM } from "../data/scenarios";
import { DRIVES } from "../data/content";
import { joinList, sum } from "../utils";

// Turns what someone did inside an experience into plain observations.
// Rules are fixed and readable. Each observation says what happened,
// and only some are tied to a skill. No personality labels.

const get = (r: Record<string, number>, k: string) => r[k] ?? 0;

export function observeBazaar(b: BazaarResult): Observation[] {
  const out: Observation[] = [];
  const f = b.first, s = b.second;
  const twist = BAZAAR.twists.find((t) => t.id === b.twistId);
  const labelOf = (id: string) =>
    [...BAZAAR.priorities, ...(twist && "add" in twist && twist.add ? [twist.add] : [])].find((p) => p.id === id)?.label ?? id;
  const total2 = sum(Object.values(s));
  const tb1 = get(f, "talk") + get(f, "build");
  const tb2 = get(s, "talk") + get(s, "build");
  const used = Object.values(f).filter((v) => v > 0).length;

  if (tb1 >= 6) {
    const held = total2 > 0 && tb2 / total2 >= 0.5;
    out.push({
      id: "bazaar:focus", experience: "bazaar", skill: "prioritise", strength: held ? 2 : 1,
      text: `Put ${tb1} of ${BAZAAR.total} diyas on building and talking to users${held ? ", and kept that focus after the surprise" : ""}.`,
    });
  } else if (get(f, "polish") >= 3) {
    out.push({
      id: "bazaar:polish", experience: "bazaar", strength: 1,
      text: `Put ${get(f, "polish")} diyas on how it looks before the pilot.`,
    });
  } else {
    out.push({
      id: "bazaar:spread", experience: "bazaar", strength: 1,
      text: `Spread the week across ${used} of ${BAZAAR.priorities.length} things, with no more than ${Math.max(...Object.values(f))} on any one.`,
    });
  }

  if (get(f, "rest") >= 1) {
    out.push({
      id: "bazaar:reserve", experience: "bazaar", strength: 1,
      text: `Kept ${get(f, "rest")} ${get(f, "rest") === 1 ? "diya" : "diyas"} in reserve before knowing a surprise was coming.`,
    });
  }

  if (twist) {
    const keys = new Set([...Object.keys(f), ...Object.keys(s)]);
    let shifted = 0;
    const cuts: { id: string; by: number }[] = [];
    for (const k of keys) {
      const d = get(f, k) - get(s, k);
      if (d > 0) { shifted += d; cuts.push({ id: k, by: d }); }
    }
    cuts.sort((a, b) => b.by - a.by);
    const core = cuts.filter((c) => c.id === "talk" || c.id === "build").reduce((a, c) => a + c.by, 0);
    const other = shifted - core;
    if (shifted > 0) {
      const trimmed = cuts.filter((c) => c.id !== "talk" && c.id !== "build").slice(0, 2).map((c) => labelOf(c.id).toLowerCase());
      out.push({
        id: "bazaar:adapt", experience: "bazaar", skill: "adapt", strength: other >= core ? 2 : 1,
        text:
          other >= core
            ? `After the surprise, moved ${shifted} ${shifted === 1 ? "diya" : "diyas"}, mostly by trimming ${joinList(trimmed) || "lower-stakes things"}, and kept building and user time.`
            : `After the surprise, moved ${shifted} ${shifted === 1 ? "diya" : "diyas"}, mostly out of building and user time.`,
      });
    }
    if ("add" in twist && twist.add) {
      const took = get(s, twist.add.id);
      out.push({
        id: "bazaar:new", experience: "bazaar", strength: 1,
        text: took > 0
          ? `Gave ${took} ${took === 1 ? "diya" : "diyas"} to "${twist.add.label.toLowerCase()}" when it appeared.`
          : `Let "${twist.add.label.toLowerCase()}" go when it appeared.`,
      });
    }
  }
  return out;
}

export function observeKnot(k: KnotResult): Observation[] {
  const out: Observation[] = [];
  const cards = KNOT.cards;
  const hits = cards.filter((c) => k.placement[c.id] && c.accept.includes(k.placement[c.id] as never)).length;
  const noiseCards = cards.filter((c) => !c.relevant);
  const noiseAside = noiseCards.filter((c) => k.placement[c.id] === "noise").length;
  const usefulAside = cards.filter((c) => c.relevant && k.placement[c.id] === "noise").length;
  const acc = hits / cards.length;
  out.push({
    id: "knot:sort", experience: "knot", skill: acc >= 0.6 ? "analysis" : undefined,
    strength: acc >= 0.8 && usefulAside === 0 ? 2 : 1,
    text: `Placed ${hits} of ${cards.length} cards where the case file expected them. Set aside ${noiseAside} of ${noiseCards.length} distractors${usefulAside ? ` and ${usefulAside} useful ${usefulAside === 1 ? "card" : "cards"}` : ""}.`,
  });

  const core = KNOT.cores.find((c) => c.id === k.coreId);
  const relevantEvidence = k.evidence.filter((id) => cards.find((c) => c.id === id)?.relevant).length;
  if (k.coreCustom && k.coreCustom.trim()) {
    out.push({
      id: "knot:core", experience: "knot", skill: "analysis", strength: 1,
      text: `Wrote your own framing of the core problem: "${k.coreCustom.trim().slice(0, 140)}".`,
    });
  } else if (core?.deep) {
    out.push({
      id: "knot:core", experience: "knot", skill: "analysis", strength: relevantEvidence >= 2 ? 2 : 1,
      text: `Named a core problem that spans customers, shops and payment, and backed it with ${relevantEvidence} relevant ${relevantEvidence === 1 ? "card" : "cards"}.`,
    });
  } else if (core) {
    out.push({
      id: "knot:core", experience: "knot", strength: 1,
      text: `Named "${core.text.replace(/\.$/, "").toLowerCase()}" as the core. The case file treats that as a symptom or a distraction, though a different reading may hold.`,
    });
  }

  const valid = new Set(KNOT.validLinks.map(([a, b]) => [a, b].sort().join("|")));
  const noiseIds = new Set(noiseCards.map((c) => c.id));
  let good = 0, spurious = 0;
  for (const [a, b] of k.links) {
    if (valid.has([a, b].sort().join("|"))) good++;
    if (noiseIds.has(a) || noiseIds.has(b)) spurious++;
  }
  if (k.links.length > 0) {
    out.push({
      id: "knot:links", experience: "knot", skill: good >= 1 ? "systems" : undefined,
      strength: good >= 2 && spurious === 0 ? 2 : 1,
      text: `Connected ${k.links.length} ${k.links.length === 1 ? "pair" : "pairs"} of factors. ${good} matched relationships the case was built around${spurious ? `, and ${spurious} linked a distractor` : ""}.`,
    });
  }
  return out;
}

export function observeLoom(l: LoomResult): Observation[] {
  const out: Observation[] = [];
  const idx = l.flow.indexOf("core");
  const heavyLeft = LOOM.blocks.filter((b) => b.heavy && !l.flow.includes(b.id));
  if (idx >= 0) {
    out.push({
      id: "loom:core", experience: "loom", skill: "product", strength: idx <= 3 ? 2 : 1,
      text: `Reached the core moment after ${idx} ${idx === 1 ? "step" : "steps"}.`,
    });
  } else {
    out.push({ id: "loom:nocore", experience: "loom", strength: 1, text: "Left the core moment out of the first journey." });
  }
  if (heavyLeft.length >= 1) {
    out.push({
      id: "loom:scope", experience: "loom", skill: "scoping", strength: heavyLeft.length >= 2 ? 2 : 1,
      text: `Left ${joinList(heavyLeft.map((b) => b.label.toLowerCase()))} for later.`,
    });
  }
  const li = l.flow.indexOf("language");
  const first = Math.min(...["need", "core"].map((id) => (l.flow.indexOf(id) >= 0 ? l.flow.indexOf(id) : 99)));
  if (li >= 0 && li < first) {
    out.push({ id: "loom:lang", experience: "loom", strength: 1, text: "Offered a choice of language before the user is asked to do anything." });
  }
  if (l.flow.includes("feedback") || l.flow.includes("remind")) {
    out.push({ id: "loom:loop", experience: "loom", strength: 1, text: "Built in a way to learn from users or bring them back." });
  }
  if (l.removed) {
    const b = LOOM.blocks.find((x) => x.id === l.removed);
    if (b) {
      out.push({
        id: "loom:cut", experience: "loom", skill: b.id === "core" ? undefined : "scoping", strength: b.id === "core" ? 1 : 2,
        text: b.id === "core"
          ? "When a thread snapped, cut the core moment."
          : `When a thread snapped, cut "${b.label.toLowerCase()}" and kept the core moment.`,
      });
    }
  }
  if (l.success.trim().length >= 12) {
    out.push({
      id: "loom:success", experience: "loom", skill: idx >= 0 ? "product" : undefined, strength: 1,
      text: `Said a first user should leave with: "${l.success.trim().slice(0, 140)}".`,
    });
  }
  return out;
}

export interface DriveSignal {
  id: DriveId;
  toward: number;
  away: boolean;
}

export function driveSignals(p: PetalsResult): DriveSignal[] {
  return DRIVES.map((d) => ({ id: d.id, toward: p.toward[d.id] ?? 0, away: p.away.includes(d.id) }));
}

export function observePetals(p: PetalsResult): Observation[] {
  const sig = driveSignals(p);
  const toward = sig.filter((s) => s.toward > 0).sort((a, b) => b.toward - a.toward);
  const away = sig.filter((s) => s.away);
  const nameOf = (id: DriveId) => DRIVES.find((d) => d.id === id)!.short.toLowerCase();
  const out: Observation[] = [];
  if (toward.length) {
    out.push({
      id: "petals:toward", experience: "petals", strength: 1,
      text: `Put the most flames on ${joinList(toward.slice(0, 3).map((s) => nameOf(s.id)))}.`,
    });
  }
  if (away.length) {
    out.push({
      id: "petals:away", experience: "petals", strength: 1,
      text: `Stepped away from ${joinList(away.map((s) => nameOf(s.id)))}.`,
    });
  }
  return out;
}

export function observe(exp: Experiences): Observation[] {
  return [
    ...(exp.bazaar ? observeBazaar(exp.bazaar) : []),
    ...(exp.knot ? observeKnot(exp.knot) : []),
    ...(exp.loom ? observeLoom(exp.loom) : []),
    ...(exp.petals ? observePetals(exp.petals) : []),
  ];
}

export interface Demonstrated {
  level: 1 | 2;
  evidence: Observation[];
}

/** Skills with at least one observation. Level 2 needs a consistent signal or two experiences. */
export function demonstratedSkills(obs: Observation[], dismissed: string[] = []): Partial<Record<SkillId, Demonstrated>> {
  const out: Partial<Record<SkillId, Demonstrated>> = {};
  for (const o of obs) {
    if (!o.skill || dismissed.includes(o.id)) continue;
    const cur = out[o.skill] ?? { level: 1 as 1 | 2, evidence: [] };
    cur.evidence.push(o);
    const exps = new Set(cur.evidence.map((e) => e.experience));
    cur.level = cur.evidence.some((e) => e.strength === 2) || exps.size >= 2 ? 2 : 1;
    out[o.skill] = cur;
  }
  return out;
}

export const EVIDENCE_LABEL: Record<1 | 2, string> = { 1: "A glimpse", 2: "Seen clearly" };

export function observationsFor(state: AroState) {
  const obs = observe(state.experiences);
  const demo = demonstratedSkills(obs, state.profile.dismissed);
  return { obs, demo };
}
