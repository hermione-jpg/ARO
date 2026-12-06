"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircleHeart, X } from "lucide-react";
import { useAro } from "@/lib/store";
import { nudgeFor } from "@/lib/engine/nudges";

/** One quiet nudge at the top of a page. Rule-based, dismissible, never inside an activity. */
export function NudgeBar() {
  const path = usePathname();
  const { state, derived, ready, lastActive, dismissNudge } = useAro();
  if (!ready) return null;
  const n = nudgeFor({ state, derived, path, lastActive });
  if (!n) return null;
  return (
    <div role="status" className="no-print animate-settle mb-8 flex items-start gap-3 rounded-2xl border border-sage-300/80 bg-paper px-4 py-3 shadow-soft">
      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sage-100 text-sage-800" aria-hidden>
        <MessageCircleHeart size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] leading-snug text-ink">{n.text}</p>
        {n.action && (
          <Link href={n.action.href} onClick={() => dismissNudge(n.id)} className="mt-1 inline-block text-[15px] font-medium text-clay-700 underline-offset-4 hover:underline">
            {n.action.label}
          </Link>
        )}
      </div>
      <button type="button" onClick={() => dismissNudge(n.id)} aria-label="Dismiss" className="rounded-full p-1.5 text-ink-muted hover:bg-sand hover:text-ink">
        <X size={16} />
      </button>
    </div>
  );
}
