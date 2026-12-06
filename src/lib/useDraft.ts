"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAro } from "./store";
import type { ExperienceId } from "./types";

/**
 * Local state for an experience that survives leaving the page.
 * Every change is written to the saved draft, and the draft is cleared when the experience is saved.
 */
export function useDraft<T extends object>(id: ExperienceId, init: () => T) {
  const { state, saveDraft } = useAro();
  const [saved] = useState(() => state.drafts[id]);
  const [data, setData] = useState<T>(() => ({ ...init(), ...((saved?.data ?? {}) as Partial<T>) }));
  const [step, setStepRaw] = useState<number>(saved?.step ?? 0);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    saveDraft(id, step, data as Record<string, unknown>);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, step]);

  const set = useCallback((p: Partial<T> | ((d: T) => Partial<T>)) => {
    setData((d) => ({ ...d, ...(typeof p === "function" ? p(d) : p) }));
  }, []);

  const setStep = useCallback((n: number) => {
    setStepRaw(n);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return { data, set, step, setStep };
}

export interface ExperienceProps<R> {
  onComplete: (r: R) => void;
  /** Leave the activity from its first step (back to the intro). */
  onExit: () => void;
  /** Total steps shown in the progress bar, including the closing reflection. */
  total: number;
  kicker: string;
}
