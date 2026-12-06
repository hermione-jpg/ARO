"use client";

import { useState, type ReactNode } from "react";
import {
  Briefcase, Check, ChevronDown, Copy, ExternalLink, Github, Globe, Instagram, Linkedin, Link2, MessageSquareText, PenLine, Twitter, X,
} from "lucide-react";
import { Button, InlineError } from "@/components/ui/ui";
import { useAro } from "@/lib/store";
import { ASSISTANTS, LINK_KINDS, assistantUrl, bridgePrompt, detectLinkKind, normaliseUrl, parseBridgeReply } from "@/lib/engine/context";
import { skillLabel } from "@/lib/data/content";
import type { AssistantId, LinkKind } from "@/lib/types";
import { cn, joinList } from "@/lib/utils";

const LINK_ICON: Record<LinkKind, typeof Globe> = {
  linkedin: Linkedin, x: Twitter, instagram: Instagram, github: Github, portfolio: Briefcase, website: Globe,
};

type Panel = "assistant" | "links" | "bio";

/** The optional "help ARO know you" panel. Used on the start flow and on My Profile. */
export function ContextPanel({ initial }: { initial?: Panel }) {
  const { state } = useAro();
  const c = state.context;
  const [open, setOpen] = useState<Panel | null>(initial ?? null);
  const linkCount = Object.values(c.links).filter(Boolean).length;
  const toggle = (p: Panel) => setOpen((o) => (o === p ? null : p));

  return (
    <div className="space-y-3">
      <Tile
        icon={<MessageSquareText size={20} strokeWidth={1.7} aria-hidden />} open={open === "assistant"} onToggle={() => toggle("assistant")}
        title="Bring a summary from ChatGPT or Claude"
        line="Your assistant already knows you. One prompt, one paste."
        status={c.imported ? `Added from ${c.imported.source === "claude" ? "Claude" : c.imported.source === "chatgpt" ? "ChatGPT" : "your assistant"}` : undefined}
      >
        <AssistantBridge />
      </Tile>
      <Tile
        icon={<Link2 size={20} strokeWidth={1.7} aria-hidden />} open={open === "links"} onToggle={() => toggle("links")}
        title="Add your links"
        line="LinkedIn, X, Instagram, GitHub, a portfolio or website."
        status={linkCount ? `${linkCount} added` : undefined}
      >
        <Links />
      </Tile>
      <Tile
        icon={<PenLine size={20} strokeWidth={1.7} aria-hidden />} open={open === "bio"} onToggle={() => toggle("bio")}
        title="A few lines about you"
        line="Or paste your LinkedIn About section."
        status={c.bio.trim() ? "Added" : undefined}
      >
        <Bio />
      </Tile>
      <p className="px-1 text-[13px] leading-snug text-ink-muted">
        All optional. ARO never logs in to these services or opens your links. What you add stays in this browser.
      </p>
    </div>
  );
}

function Tile({ icon, title, line, status, open, onToggle, children }: { icon: ReactNode; title: string; line: string; status?: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <div className={cn("rounded-2xl border bg-paper transition-shadow", open ? "border-sage-600/50 shadow-soft" : "border-sand-line")}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-4 px-4 py-4 text-left sm:px-5">
        <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full", status ? "bg-sage-700 text-paper" : "bg-sand text-ink-soft")}>
          {status ? <Check size={18} aria-hidden /> : icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-medium leading-snug">{title}</span>
          <span className="block text-sm text-ink-muted">{status ?? line}</span>
        </span>
        <ChevronDown size={18} className={cn("shrink-0 text-ink-muted transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && <div className="animate-settle border-t border-sand-line/70 px-4 pb-5 pt-4 sm:px-5">{children}</div>}
    </div>
  );
}

function AssistantBridge() {
  const { state, update } = useAro();
  const [copied, setCopied] = useState(false);
  const [reply, setReply] = useState("");
  const [source, setSource] = useState<AssistantId>("chatgpt");
  const [err, setErr] = useState("");
  const [showPrompt, setShowPrompt] = useState(false);
  const prompt = bridgePrompt(state);
  const imported = state.context.imported;

  const copy = async () => {
    try { await navigator.clipboard.writeText(prompt); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { setShowPrompt(true); }
  };

  const read = () => {
    const r = parseBridgeReply(reply);
    if (!r.ok) { setErr("ARO could not find the profile block in that. Paste the whole answer, starting from ARO-PROFILE."); return; }
    setErr("");
    update((s) => ({ ...s, context: { ...s.context, imported: { source, raw: reply.slice(0, 6000), parsed: r.parsed, at: new Date().toISOString() } } }));
    setReply("");
  };

  if (imported) {
    const p = imported.parsed;
    const skills = [...p.strong, ...p.working, ...p.learning, ...p.notyet].length;
    return (
      <div className="space-y-3 text-[15px]">
        <p className="text-ink-soft">
          ARO read {skills ? `${skills} skills` : "no skills"}{p.interests.length ? `, ${p.interests.length} interests` : ""}{p.hours ? ` and about ${p.hours} hours a week` : ""}.
          {" "}They show up as suggestions in Open your hands, and you confirm each one.
        </p>
        {p.strong.length > 0 && <p className="text-ink-soft"><span className="font-medium text-ink">It says you can do:</span> {joinList(p.strong.map((x) => skillLabel(x).toLowerCase()))}.</p>}
        {p.about && <p className="rounded-xl bg-sand/60 px-4 py-3 font-display text-[16px] leading-snug">{p.about}</p>}
        {p.unsure && <p className="text-sm text-ink-muted">It was unsure about: {p.unsure}</p>}
        <Button variant="quiet" onClick={() => update((s) => ({ ...s, context: { ...s.context, imported: undefined } }))}>Remove this summary</Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <ol className="space-y-4 text-[15px]">
        <li>
          <p className="font-medium">1. Open your assistant with the prompt ready</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {ASSISTANTS.map((a) => (
              <a key={a.id} href={assistantUrl(a.id, prompt)} target="_blank" rel="noopener noreferrer" onClick={() => setSource(a.id)}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-medium text-paper transition-colors hover:bg-ink-soft">
                Open in {a.name} <ExternalLink size={14} aria-hidden />
              </a>
            ))}
            <Button size="sm" variant="outline" onClick={copy}><Copy size={14} aria-hidden /> {copied ? "Copied" : "Copy prompt"}</Button>
          </div>
          <button type="button" onClick={() => setShowPrompt((v) => !v)} className="mt-2 text-sm text-ink-muted underline underline-offset-4 hover:text-ink">
            {showPrompt ? "Hide the prompt" : "See what it asks"}
          </button>
          {showPrompt && <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap rounded-xl bg-sand/60 p-3 text-[12.5px] leading-relaxed text-ink-soft">{prompt}</pre>}
        </li>
        <li>
          <label htmlFor="bridge-reply" className="font-medium">2. Paste its answer here</label>
          <textarea id="bridge-reply" rows={4} className="field mt-2 text-[14px]" placeholder="ARO-PROFILE&#10;CAN_DO: …" value={reply} onChange={(e) => setReply(e.target.value)} />
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Button size="sm" onClick={read} disabled={reply.trim().length < 10}>Read it</Button>
            <span className="text-sm text-ink-muted">From</span>
            {(["chatgpt", "claude", "other"] as AssistantId[]).map((id) => (
              <button key={id} type="button" onClick={() => setSource(id)} aria-pressed={source === id}
                className={cn("rounded-full border px-3 py-1 text-[13px]", source === id ? "border-sage-700 bg-sage-700 text-paper" : "border-sand-line text-ink-soft hover:border-sand-edge")}>
                {id === "chatgpt" ? "ChatGPT" : id === "claude" ? "Claude" : "Other"}
              </button>
            ))}
          </div>
        </li>
      </ol>
      {err && <InlineError>{err}</InlineError>}
      <p className="text-[13px] leading-snug text-ink-muted">
        The prompt asks your assistant to say "unknown" instead of guessing. Whatever it says is a suggestion: nothing is used until you confirm it.
      </p>
    </div>
  );
}

function Links() {
  const { state, update } = useAro();
  const links = state.context.links;
  const [text, setText] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const setLink = (kind: LinkKind, url: string | undefined) =>
    update((s) => ({ ...s, context: { ...s.context, links: { ...s.context.links, [kind]: url } } }));

  const add = () => {
    const url = normaliseUrl(text);
    if (!url) { setErr("That does not look like a link. Try something like linkedin.com/in/yourname."); return; }
    setErr("");
    const kind = detectLinkKind(url);
    if (kind) { setLink(kind, url); setText(""); }
    else setPending(url);
  };

  const added = LINK_KINDS.filter((k) => links[k.id]);

  return (
    <div className="space-y-4">
      <form onSubmit={(e) => { e.preventDefault(); add(); }} className="flex gap-2">
        <input type="text" inputMode="url" autoComplete="url" className="field !py-2.5" aria-label="Paste a link" placeholder="Paste any link: LinkedIn, X, Instagram, portfolio…" value={text} onChange={(e) => { setText(e.target.value); setPending(null); }} />
        <Button type="submit" size="sm" disabled={!text.trim()}>Add</Button>
      </form>
      {pending && (
        <div className="flex flex-wrap items-center gap-2 text-[15px]">
          <span className="text-ink-soft">Is this your</span>
          {(["portfolio", "website"] as LinkKind[]).map((k) => (
            <Button key={k} size="sm" variant="outline" onClick={() => { setLink(k, pending); setPending(null); setText(""); }}>{k}</Button>
          ))}
        </div>
      )}
      {err && <InlineError>{err}</InlineError>}
      {added.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {added.map((k) => {
            const Icon = LINK_ICON[k.id];
            return (
              <li key={k.id} className="inline-flex max-w-full items-center gap-2 rounded-full border border-sand-line bg-sand/50 py-1 pl-3 pr-1 text-sm">
                <Icon size={14} aria-hidden className="shrink-0 text-ink-soft" />
                <span className="truncate">{links[k.id]!.replace(/^https?:\/\/(www\.)?/, "")}</span>
                <button type="button" aria-label={`Remove ${k.label}`} onClick={() => setLink(k.id, undefined)} className="grid h-6 w-6 shrink-0 place-items-center rounded-full hover:bg-sand-deep"><X size={13} /></button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-ink-muted">They go into the prompt for your assistant and into your decision brief.</p>
      )}
    </div>
  );
}

function Bio() {
  const { state, update } = useAro();
  return (
    <div>
      <textarea rows={4} className="field text-[15px]" aria-label="A few lines about you" placeholder="What you have done, what you are good at, what you are curious about…"
        value={state.context.bio} onChange={(e) => update((s) => ({ ...s, context: { ...s.context, bio: e.target.value } }))} />
      <p className="mt-2 text-[13px] text-ink-muted">ARO only looks for words that hint at skills and interests, and shows them as hints. It never rates you from this.</p>
    </div>
  );
}
