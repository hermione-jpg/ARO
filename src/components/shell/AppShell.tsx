"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Compass, Lock, Map, MessageCircleHeart, RotateCcw, Signpost, Sprout, UserRound, X } from "lucide-react";
import { Wordmark, Mandala } from "@/components/brand/Marks";
import { Saathi } from "@/components/companion/Saathi";
import { NudgeBar } from "@/components/companion/Nudge";
import { journeyStages, type StageId } from "@/lib/engine/journey";
import { Button } from "@/components/ui/ui";
import { useAro } from "@/lib/store";
import { cn } from "@/lib/utils";

const NAV: { href: string; label: string; deva: string; icon: typeof Compass; stage?: StageId }[] = [
  { href: "/", label: "My Journey", deva: "यात्रा", icon: Compass },
  { href: "/profile", label: "My Profile", deva: "आईना", icon: UserRound, stage: "self" },
  { href: "/idea", label: "My Idea", deva: "बीज", icon: Sprout, stage: "shape" },
  { href: "/directions", label: "Explore Directions", deva: "रास्ते", icon: Signpost, stage: "choose" },
  { href: "/roadmap", label: "My Roadmap", deva: "नक्शा", icon: Map, stage: "plan" },
];

const isActive = (path: string, href: string) => (href === "/" ? path === "/" || path.startsWith("/experiences") || path === "/start" : path.startsWith(href));

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { state, derived, reset, storageError, clearStorageError } = useAro();
  const [chat, setChat] = useState(false);
  const p = derived.progress;
  const { stages } = journeyStages(state);
  const locked = (stage?: StageId) => {
    const st = stage ? stages.find((x) => x.id === stage) : undefined;
    return st && !st.open && !st.done ? `Opens ${st.lockedBecause}` : undefined;
  };

  const startOver = () => {
    if (window.confirm("Start over? This clears everything saved in this browser.")) {
      reset();
      router.push("/start");
    }
  };

  return (
    <div className="relative z-10 lg:grid lg:grid-cols-[17.5rem_1fr]">
      {/* Desktop rail */}
      <aside className="no-print sticky top-0 hidden h-dvh flex-col border-r border-sand-line/70 px-7 py-8 lg:flex">
        <Link href="/" aria-label="ARO, home"><Wordmark size={34} /></Link>
        <nav aria-label="Main" className="mt-10 flex flex-col gap-1">
          {NAV.map((n) => {
            const active = isActive(path, n.href);
            const Icon = n.icon;
            const why = locked(n.stage);
            return (
              <Link
                key={n.href} href={n.href} aria-current={active ? "page" : undefined} title={why}
                className={cn(
                  "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors",
                  active ? "bg-paper text-ink shadow-soft" : why ? "text-ink-muted/80 hover:bg-paper/40" : "text-ink-soft hover:bg-paper/60 hover:text-ink",
                )}
              >
                <span className={cn("absolute -left-[29px] top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full transition-colors", active ? "bg-clay-500" : "bg-transparent")} />
                <Icon size={18} strokeWidth={1.7} className={active ? "text-clay-600" : "text-ink-muted group-hover:text-ink-soft"} aria-hidden />
                <span className="text-[15px]">{n.label}</span>
                {why ? <Lock size={12} className="ml-auto text-ink-muted/70" aria-label={why} /> : <span className="deva ml-auto text-[15px] text-ink-muted" aria-hidden>{n.deva}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto">
          <Link href="/" className="block" aria-label="Your mandala. Go to My Journey.">
            <Mandala
              seed={state.idea.name + state.idea.pitch}
              sankalp={p.sankalp} experiences={p.done} beej={p.beej} raaste={p.raaste} naksha={p.naksha}
              className="mx-auto h-32 w-32" animate={false}
            />
          </Link>
          <div className="mt-5 flex flex-col items-start gap-1 text-sm">
            <Link href="/about" className="text-ink-soft underline-offset-4 hover:text-ink hover:underline">How ARO works</Link>
            <button type="button" onClick={startOver} className="inline-flex items-center gap-1.5 text-ink-muted underline-offset-4 hover:text-ink hover:underline">
              <RotateCcw size={13} aria-hidden /> Start over
            </button>
            <span className="mt-2 text-xs text-ink-muted">Saved in this browser only</span>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Mobile top bar */}
        <div className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-sand-line/70 bg-sand/90 px-5 py-3 backdrop-blur lg:hidden">
          <Link href="/" aria-label="ARO, home"><Wordmark size={26} /></Link>
          <button
            type="button" onClick={() => setChat(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-sage-600/40 bg-paper px-3.5 py-1.5 text-sm text-sage-800"
          >
            <MessageCircleHeart size={16} aria-hidden /> Saathi
          </button>
        </div>

        <main className="mx-auto w-full max-w-[62rem] px-5 pb-32 pt-8 sm:px-8 lg:px-12 lg:pb-32 lg:pt-12">
          {state.sample && (
            <div className="no-print mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sage-300 bg-sage-100/70 px-4 py-3 text-[15px] text-sage-800">
              <span>You are looking at a sample founder, Meera. All of it is sample data, so you can see how every screen fills in.</span>
              <Button size="sm" variant="sage" onClick={() => { reset(); router.push("/start"); }}>Start my own</Button>
            </div>
          )}
          {storageError && (
            <div role="alert" className="no-print mb-8 flex items-start justify-between gap-3 rounded-2xl border border-clay-300 bg-clay-100/70 px-4 py-3 text-[15px] text-clay-800">
              <span>{storageError}</span>
              <button type="button" onClick={clearStorageError} aria-label="Dismiss"><X size={16} /></button>
            </div>
          )}
          <NudgeBar />
          {children}
        </main>
      </div>

      {/* Mobile tab bar */}
      <nav aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-sand-line/70 bg-sand/95 px-1 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur lg:hidden">
        {NAV.map((n) => {
          const active = isActive(path, n.href);
          const Icon = n.icon;
          return (
            <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} title={locked(n.stage)} className={cn("flex flex-col items-center gap-0.5 rounded-lg py-1.5", locked(n.stage) && !active && "opacity-50")}>
              <Icon size={20} strokeWidth={1.7} className={active ? "text-clay-600" : "text-ink-muted"} aria-hidden />
              <span className={cn("text-[10.5px] leading-tight", active ? "font-medium text-ink" : "text-ink-muted")}>{n.label.replace("Explore ", "").replace("My ", "")}</span>
            </Link>
          );
        })}
      </nav>

      {/* Desktop companion button */}
      {!chat && (
        <button
          type="button" onClick={() => setChat(true)} aria-label="Ask Saathi"
          className="no-print group fixed bottom-5 right-5 z-30 hidden h-12 items-center gap-2 overflow-hidden rounded-full border border-sage-600/40 bg-paper pl-3.5 pr-3.5 text-[15px] text-sage-800 shadow-lift transition-all hover:bg-sage-100 hover:pr-4 lg:inline-flex"
        >
          <MessageCircleHeart size={19} aria-hidden className="shrink-0" />
          <span className="max-w-0 whitespace-nowrap opacity-0 transition-all duration-300 group-hover:max-w-[6rem] group-hover:opacity-100 group-focus-visible:max-w-[6rem] group-focus-visible:opacity-100">Ask Saathi</span>
        </button>
      )}
      <Saathi open={chat} onClose={() => setChat(false)} />
    </div>
  );
}
