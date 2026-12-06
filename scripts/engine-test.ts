// Run with: npm test
// Exercises the rule engines on the sample founder, an empty state and some edge cases.

import assert from "node:assert/strict";
import { emptyState, sampleState } from "../src/lib/sample";
import { applyState } from "../src/lib/engine/breakdown";
import { demonstratedSkills, observe, observationsFor } from "../src/lib/engine/evidence";
import { computeFit, skillStatus } from "../src/lib/engine/fit";
import { closestFit, generateDirections } from "../src/lib/engine/directions";
import { generateRoadmap } from "../src/lib/engine/roadmap";
import { journeyProgress, unknowns } from "../src/lib/engine/journey";
import { briefMarkdown } from "../src/lib/engine/exporters";
import { rulesProvider, suggestedPrompts } from "../src/lib/engine/companion";
import { bridgePrompt, detectLinkKind, normaliseUrl, parseBridgeReply, suggestFromText, suggestedRating, assistantUrl } from "../src/lib/engine/context";
import { nudgeFor } from "../src/lib/engine/nudges";
import { takeFurther } from "../src/lib/engine/prompts";
import { defaultSummary } from "../src/lib/engine/breakdown";
import { BAZAAR, KNOT, LOOM } from "../src/lib/data/scenarios";
import { DRIVES, SKILLS } from "../src/lib/data/content";
import type { AroState } from "../src/lib/types";

let n = 0;
const t = (name: string, fn: () => void | Promise<void>) => {
  const run = async () => {
    try { await fn(); n++; console.log(`  ok  ${name}`); }
    catch (e) { console.error(`  FAIL ${name}\n`, e); process.exitCode = 1; }
  };
  return run();
};

function derive(s: AroState) {
  const { obs, demo } = observationsFor(s);
  const breakdown = applyState(s.idea, s.breakdown);
  const fit = computeFit(s.profile, demo, breakdown);
  const directions = generateDirections({ idea: s.idea, profile: s.profile, demo, breakdown });
  return { obs, demo, breakdown, fit, directions, progress: journeyProgress(s), unknowns: unknowns(s) };
}

(async () => {
  console.log("Scenario data");
  await t("every Knot link points at real cards", () => {
    const ids = new Set(KNOT.cards.map((c) => c.id));
    for (const [a, b] of KNOT.validLinks) { assert.ok(ids.has(a) && ids.has(b)); }
  });
  await t("every Knot card accepts its expected bucket", () => {
    for (const c of KNOT.cards) assert.ok(c.accept.includes(c.expected), c.id);
  });
  await t("Loom blocks fit the budget with the core moment", () => {
    assert.ok(LOOM.blocks.find((b) => b.id === "core"));
    assert.ok(LOOM.blocks.every((b) => b.cost === 1 || b.cost === 2));
  });
  await t("Bazaar twists never leave fewer than 5 diyas", () => {
    for (const w of BAZAAR.twists) assert.ok(BAZAAR.total - w.lose >= 5);
  });
  await t("eight drives, twenty skills", () => { assert.equal(DRIVES.length, 8); assert.equal(SKILLS.length, 20); });

  console.log("Sample founder");
  const s = sampleState();
  const d = derive(s);

  await t("observations come from all four observed experiences", () => {
    const from = new Set(d.obs.map((o) => o.experience));
    for (const e of ["bazaar", "knot", "loom", "petals"]) assert.ok(from.has(e as never), e);
  });
  await t("demonstrated skills are the observable ones, and nothing technical", () => {
    const got = Object.keys(d.demo).sort();
    assert.deepEqual(got, ["adapt", "analysis", "prioritise", "product", "scoping", "systems"]);
    assert.ok(!("backend" in d.demo) && !("sales" in d.demo));
  });
  await t("consistent signals reach 'seen clearly' (level 2)", () => {
    assert.equal(d.demo.prioritise?.level, 2);
    assert.equal(d.demo.analysis?.level, 2);
  });
  await t("dismissing an observation removes its skill signal", () => {
    const all = observe(s.experiences);
    const only = demonstratedSkills(all, all.filter((o) => o.skill === "systems").map((o) => o.id));
    assert.ok(!only.systems);
  });
  await t("self-reported skills are not promoted to seen", () => {
    assert.equal(skillStatus("sales", s.profile, d.demo).status, "claimed");
    assert.equal(skillStatus("backend", s.profile, d.demo).status, "support");
    assert.equal(skillStatus("nocode", s.profile, d.demo).status, "learn");
    assert.equal(skillStatus("product", s.profile, d.demo).status, "seen");
  });
  await t("breakdown reads the idea's own words", () => {
    assert.ok(d.breakdown.archetypes.includes("Voice and language"));
    assert.ok(d.breakdown.archetypes.includes("Money and credit"));
    assert.ok(d.breakdown.active.length >= 8);
    assert.ok(d.breakdown.hours > 0);
    assert.ok(d.breakdown.skills[0].need >= d.breakdown.skills[d.breakdown.skills.length - 1].need);
  });
  await t("scope changes the pieces and the hours", () => {
    const seed = applyState(s.idea, { ...s.breakdown, scope: "seed" });
    const tree = applyState(s.idea, { ...s.breakdown, scope: "tree" });
    assert.ok(seed.active.length < tree.active.length);
    assert.ok(seed.hours < tree.hours);
    assert.ok(seed.active.every((c) => c.tier === "core"));
  });
  await t("custom scope and custom components work", () => {
    const off = Object.fromEntries(applyState(s.idea, s.breakdown).all.map((c) => [c.id, false]));
    const b = applyState(s.idea, {
      scope: "custom", toggles: { ...off, validate: true, core: true, cx1: true }, sizes: { core: "L" },
      custom: [{ id: "cx1", custom: true, name: "Letter of support", description: "", kind: "non-technical", tier: "extend", skills: [{ id: "sales", weight: 2 }], dependsOn: [], resources: [], size: "S" }],
      confirmed: false,
    });
    assert.deepEqual(b.active.map((c) => c.id).sort(), ["core", "cx1", "validate"]);
    assert.equal(b.all.find((c) => c.id === "core")?.size, "L");
  });
  await t("fit splits skills into four honest groups", () => {
    const { canDo, canLearn, needsSupport, constraints } = d.fit;
    assert.ok(canDo.length > 0 && canLearn.length > 0 && needsSupport.length > 0);
    assert.equal(constraints.length, 3);
    const ids = [...canDo, ...canLearn, ...needsSupport].map((f) => f.skill);
    assert.equal(new Set(ids).size, ids.length, "no skill in two groups");
  });
  await t("three directions for the same idea, all numbers sane", () => {
    assert.equal(d.directions.length, 3);
    assert.deepEqual(d.directions.map((x) => x.key), ["solo", "learn", "pair"]);
    for (const x of d.directions) {
      assert.ok(Number.isFinite(x.fit) && x.fit >= 0 && x.fit <= 100, `${x.key} fit ${x.fit}`);
      assert.ok(Number.isFinite(x.aimFit) && x.aimFit >= 0 && x.aimFit <= 100);
      assert.ok(x.weeks >= 4 && Number.isFinite(x.hours));
      assert.ok(x.complexity >= 1 && x.complexity <= 5);
      for (const m of x.meters) assert.ok(m.value >= 0 && m.value <= 100, `${x.key} ${m.label}`);
      assert.ok(x.why.length >= 2 && x.tradeoffs.length >= 2 && x.build.length > 0);
    }
    assert.ok(d.directions[0].componentIds.length < d.directions[1].componentIds.length, "solo is the narrowest");
    assert.ok(["solo", "learn", "pair"].includes(closestFit(d.directions)));
  });
  await t("constraints change the directions", () => {
    const tight = { ...s, profile: { ...s.profile, hours: 3, runwayMonths: 2, affordableLoss: 5000 } };
    const dt = derive(tight);
    assert.ok(dt.directions[1].weeks > d.directions[1].weeks);
    assert.ok(dt.directions[1].meters[1].value <= d.directions[1].meters[1].value);
    assert.ok(dt.directions[1].meters[2].value <= d.directions[1].meters[2].value);
  });
  await t("four aims move aim fit", () => {
    const a = derive({ ...s, profile: { ...s.profile, aims: { dharma: 0, artha: 0, kama: 0, moksha: 8 } } }).directions;
    const b = derive({ ...s, profile: { ...s.profile, aims: { dharma: 8, artha: 0, kama: 0, moksha: 0 } } }).directions;
    assert.ok(a[0].aimFit > a[2].aimFit, "moksha favours solo over pair");
    assert.ok(b[2].aimFit > b[0].aimFit, "dharma favours pair over solo");
  });
  await t("roadmap is generated for each direction and is orderly", () => {
    for (const dir of d.directions) {
      const r = generateRoadmap(dir, s.idea, s.profile);
      assert.ok(r.milestones.length >= 4 && r.actions.length >= 4 && r.assumptions.length >= 4);
      const starts = r.milestones.map((m) => Number((m.window.match(/\d+/) ?? [0])[0]));
      assert.deepEqual([...starts].sort((a, b) => a - b), starts, `${dir.key} milestones ascending`);
      assert.ok(r.witness.date.match(/^\d{4}-\d{2}-\d{2}$/));
    }
  });
  await t("brief markdown includes every section", () => {
    const r = generateRoadmap(d.directions[0], s.idea, s.profile);
    const md = briefMarkdown({ ...s, roadmap: r, chosenDirection: "solo" }, d as never, d.directions[0]);
    for (const h of ["Selected direction", "Why it makes sense", "Strengths", "Skills to develop", "Support required", "Assumptions to validate", "Key milestones", "Immediate next actions"]) assert.ok(md.includes(h), h);
  });
  await t("journey is complete for the sample except decisions", () => {
    assert.equal(d.progress.doneCount, 5);
    assert.ok(d.progress.sankalp && d.progress.beej);
    assert.equal(d.progress.next.href, "/directions");
  });

  console.log("Empty and edge states");
  const e = emptyState();
  const de = derive(e);
  await t("empty state has no observations and points to /start", () => {
    assert.equal(de.obs.length, 0);
    assert.equal(de.progress.next.href, "/start");
    assert.ok(de.unknowns.length > 0);
  });
  await t("empty idea still breaks down without throwing", () => {
    assert.ok(de.breakdown.active.length > 0);
    assert.equal(de.directions.length, 3);
  });
  await t("zero affordable loss and 2 hours do not produce NaN or Infinity", () => {
    const x = derive({ ...s, profile: { ...s.profile, affordableLoss: 0, hours: 2, runwayMonths: 1 } });
    for (const dir of x.directions) {
      for (const m of dir.meters) assert.ok(Number.isFinite(m.value), `${dir.key} ${m.label}`);
      assert.ok(Number.isFinite(dir.fit));
    }
  });
  await t("a partial journey reads progress correctly", () => {
    const p = { ...s, experiences: { hands: s.experiences.hands, bazaar: s.experiences.bazaar }, breakdown: { ...s.breakdown, confirmed: false } };
    const pp = journeyProgress(p);
    assert.equal(pp.doneCount, 2);
    assert.equal(pp.next.href, "/experiences/knot");
  });
  await t("keyword reading adapts to a different idea", () => {
    const edu = { ...e, idea: { ...e.idea, name: "Padho", pitch: "A tutor app for students preparing for exams", problem: "Students in villages have no teacher", users: "Class 10 students in rural Bihar" } };
    const b = applyState(edu.idea, edu.breakdown);
    assert.ok(b.archetypes.includes("Learning"));
    assert.ok(b.archetypes.includes("Farming and rural reach"));
    assert.ok(!b.archetypes.includes("Voice and language"));
  });


  console.log("Context and nudges");
  await t("links are cleaned and recognised", () => {
    assert.equal(normaliseUrl("linkedin.com/in/meera"), "https://linkedin.com/in/meera");
    assert.equal(normaliseUrl("not a link"), null);
    assert.equal(normaliseUrl(""), null);
    assert.equal(detectLinkKind("https://www.linkedin.com/in/meera"), "linkedin");
    assert.equal(detectLinkKind("twitter.com/meera"), "x");
    assert.equal(detectLinkKind("x.com/meera"), "x");
    assert.equal(detectLinkKind("behance.net/meera"), "portfolio");
    assert.equal(detectLinkKind("bolkhata.in"), null);
  });
  await t("the bridge prompt carries links, idea and the reply format, and opens in both assistants", () => {
    const st = { ...s, context: { ...s.context, links: { linkedin: "https://linkedin.com/in/meera" } } };
    const pr = bridgePrompt(st);
    assert.ok(pr.includes("https://linkedin.com/in/meera"));
    assert.ok(pr.includes("Bol Khata") || pr.includes("voice-first"));
    assert.ok(pr.includes("ARO-PROFILE") && pr.includes("CAN_DO") && pr.includes("Do not guess"));
    assert.ok(assistantUrl("chatgpt", pr).startsWith("https://chatgpt.com/?q="));
    assert.ok(assistantUrl("claude", pr).startsWith("https://claude.ai/new?q="));
  });
  await t("a pasted reply is read even with markdown and loose wording", () => {
    const reply = [
      "Sure! Here you go:", "```", "**ARO-PROFILE**",
      "- **CAN_DO:** Selling and partnerships, Operations and field work; Knowing the domain",
      "- WITH_EFFORT: Storytelling, user research",
      "- WANT_TO_LEARN: AI and machine learning, no-code",
      "- RATHER_HAND_OFF: Backend and data, Legal and compliance",
      "- INTERESTS: Small shops and trade, Language and voice, Cricket",
      "- PEOPLE_I_CAN_CALL: Potential first customers",
      "- HOURS_PER_WEEK: about 10",
      "- ABOUT_ME: Ran a family shop for years.", "  Moved into sales in Pune.",
      "- UNSURE: unknown", "END", "```",
    ].join("\n");
    const r = parseBridgeReply(reply);
    assert.ok(r.ok);
    assert.deepEqual(r.parsed.strong, ["sales", "ops", "domain"]);
    assert.deepEqual(r.parsed.working, ["story", "research"]);
    assert.deepEqual(r.parsed.learning, ["ml", "nocode"]);
    assert.deepEqual(r.parsed.notyet, ["backend", "legal"]);
    assert.deepEqual(r.parsed.interests, ["Small shops and trade", "Language and voice"]);
    assert.deepEqual(r.parsed.network, ["Potential first customers"]);
    assert.equal(r.parsed.hours, 10);
    assert.equal(r.parsed.about, "Ran a family shop for years. Moved into sales in Pune.");
    assert.equal(r.parsed.unsure, undefined);
  });
  await t("a reply with nothing usable is reported as not understood", () => {
    const r = parseBridgeReply("I don't have any memory of you, sorry.");
    assert.equal(r.ok, false);
    assert.equal(r.understood, 0);
  });
  await t("free text only hints, and imported ratings become suggestions", () => {
    const hint = suggestFromText("Product designer, Figma, worked on a fintech app for kirana shops");
    assert.ok(hint.skills.includes("design"));
    assert.ok(hint.interests.includes("Small shops and trade") && hint.interests.includes("Money and credit"));
    const st = { ...e, context: { ...e.context, imported: { source: "claude" as const, raw: "", at: "", parsed: parseBridgeReply("CAN_DO: Design (UX and visual)").parsed } } };
    assert.deepEqual(suggestedRating(st, "design"), { rating: "strong", from: "Claude" });
    assert.equal(suggestedRating(st, "sales").rating, undefined);
  });
  await t("the summary leaves out what was not given", () => {
    const sum1 = defaultSummary({ ...e.idea, pitch: "A voice ledger", users: "", problem: "" });
    assert.equal(sum1, "A voice ledger.");
    assert.ok(!sum1.includes("undefined"));
  });
  await t("nudges: none before the idea, none inside experiences, resume a draft, dismissals stick", () => {
    assert.equal(nudgeFor({ state: e, derived: derive(e) as never, path: "/" }), null);
    const started = { ...e, idea: { ...e.idea, pitch: "A voice ledger for shops", confirmed: true } };
    const first = nudgeFor({ state: started, derived: derive(started) as never, path: "/" });
    assert.equal(first?.id, "context");
    const drafted = { ...started, drafts: { knot: { step: 1, data: {}, at: "2026-12-01T10:00:00.000Z" } } };
    assert.ok(nudgeFor({ state: drafted, derived: derive(drafted) as never, path: "/" })?.id.startsWith("draft:knot"));
    assert.equal(nudgeFor({ state: drafted, derived: derive(drafted) as never, path: "/experiences/knot" }), null);
    const id = nudgeFor({ state: drafted, derived: derive(drafted) as never, path: "/" })!.id;
    const dismissed = { ...drafted, nudgesDismissed: [id] };
    assert.notEqual(nudgeFor({ state: dismissed, derived: derive(dismissed) as never, path: "/" })?.id, id);
    const back = nudgeFor({ state: started, derived: derive(started) as never, path: "/profile", lastActive: "2026-11-01T00:00:00.000Z", now: new Date("2026-11-05T00:00:00.000Z") });
    assert.ok(back?.id.startsWith("back:"));
  });
  await t("take-it-further prompts carry the founder's words and the honesty rules", () => {
    const st = { ...s, chosenDirection: "solo" as const };
    st.roadmap = generateRoadmap(d.directions[0], st.idea, st.profile);
    const dd = derive(st);
    for (const stage of ["idea", "profile", "directions", "roadmap"] as const) {
      const ps = takeFurther(stage, st, dd as never);
      assert.ok(ps.length >= 1, stage);
      for (const p of ps) {
        if (p.id !== "sakshi-note") assert.ok(p.prompt.includes("Do not invent"), `${stage}/${p.id}`);
        assert.ok(p.prompt.includes("Bol Khata") || p.prompt.includes("voice-first"), `${stage}/${p.id}`);
      }
    }
  });

  console.log("Companion");
  const ctx = (path: string) => ({ path, state: s, derived: d as never });
  await t("every suggested prompt gets a real answer on every page", async () => {
    for (const path of ["/", "/start", "/experiences/hands", "/experiences/bazaar", "/experiences/knot", "/experiences/loom", "/experiences/petals", "/profile", "/idea", "/directions", "/roadmap"]) {
      for (const q of suggestedPrompts(ctx(path))) {
        const a = await rulesProvider.answer(q, ctx(path));
        assert.ok(a.length > 40, `${path}: "${q}" -> ${a}`);
        assert.ok(!a.startsWith("I am not sure"), `${path}: "${q}" fell through`);
      }
    }
  });
  await t("the companion says plainly that it is not an AI model", async () => {
    const a = await rulesProvider.answer("Is this using AI?", ctx("/"));
    assert.ok(a.startsWith("No."));
  });
  await t("unknown questions get a polite fallback", async () => {
    const a = await rulesProvider.answer("what is the weather", ctx("/"));
    assert.ok(a.startsWith("I am not sure"));
  });

  console.log(`\n${n} checks passed${process.exitCode ? ", with failures" : ""}.`);
})();
