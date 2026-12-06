import type { AroState, Direction } from "../types";
import type { Derived } from "../store";
import { skillLabel } from "../data/content";
import { prettyDate } from "../dates";
import { LINK_KINDS } from "./context";

export function strengthsFor(state: AroState, derived: Derived): string[] {
  const needed = new Set(derived.breakdown.skills.map((s) => s.id));
  const out: string[] = [];
  for (const [id, d] of Object.entries(derived.demo)) {
    if (!d) continue;
    out.push(`${skillLabel(id as never)}. Seen in an activity: ${d.evidence[0].text}`);
  }
  for (const f of derived.fit.canDo) {
    if (f.status === "claimed" && needed.has(f.skill)) out.push(`${skillLabel(f.skill)}. Self-reported, not yet tested.`);
  }
  return out;
}

export function briefMarkdown(state: AroState, derived: Derived, dir: Direction): string {
  const r = state.roadmap!;
  const lines: string[] = [];
  lines.push(`# Decision brief: ${state.idea.name || "My idea"}`);
  if (state.idea.sankalp) lines.push("", `*${state.idea.sankalp}*`);
  lines.push("", "## Selected direction", dir.title, "", dir.line);
  lines.push("", "## Why it makes sense", r.why);
  lines.push("", "## Strengths relevant to the idea", ...(strengthsFor(state, derived).map((s) => `- ${s}`) || []));
  lines.push("", "## Skills to develop", ...(r.skillsToDevelop.length ? r.skillsToDevelop.map((s) => `- ${s}`) : ["- None flagged"]));
  lines.push("", "## Support required", ...(r.support.length ? r.support.map((s) => `- ${s}`) : ["- None flagged"]));
  lines.push("", "## Assumptions to validate", ...r.assumptions.map((a) => `- [${a.status}] ${a.text} Test: ${a.test}`));
  lines.push("", "## Key milestones", ...r.milestones.map((m) => `- [${m.done ? "x" : " "}] ${m.window}: ${m.title}. ${m.detail}`));
  lines.push("", "## Immediate next actions", ...r.actions.map((a) => `- [${a.done ? "x" : " "}] ${a.text}`));
  if (r.witness.name) lines.push("", "## Sakshi (witness)", `${r.witness.name}, checking in on ${prettyDate(r.witness.date)}.`);
  const links = LINK_KINDS.filter((k) => state.context?.links?.[k.id]).map((k) => `- ${k.label}: ${state.context.links[k.id]}`);
  if (links.length) lines.push("", "## About the founder", ...links);
  lines.push("", "---", "Made with ARO. Observations and estimates come from fixed prototype rules and placeholder numbers, not an AI model.");
  return lines.join("\n");
}
