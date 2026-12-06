"use client";

import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode,
} from "react";
import type { AroState, Direction, ExperienceId, Experiences, HandsResult } from "./types";
import { emptyState, sampleState } from "./sample";
import { applyState, type Breakdown } from "./engine/breakdown";
import { observationsFor, type Demonstrated } from "./engine/evidence";
import { computeFit, type FitResult } from "./engine/fit";
import { generateDirections } from "./engine/directions";
import { journeyProgress, unknowns, type Progress } from "./engine/journey";
import type { Observation, SkillId } from "./types";

const KEY = "aro.v1";

export interface Derived {
  obs: Observation[];
  demo: Partial<Record<SkillId, Demonstrated>>;
  breakdown: Breakdown;
  fit: FitResult;
  directions: Direction[];
  progress: Progress;
  unknowns: string[];
}

interface Ctx {
  state: AroState;
  ready: boolean;
  storageError: string | null;
  derived: Derived;
  update: (fn: (s: AroState) => AroState) => void;
  /** When this browser last saved progress before this visit. Used for "welcome back". */
  lastActive?: string;
  saveDraft: (id: ExperienceId, step: number, data: Record<string, unknown>) => void;
  clearDraft: (id: ExperienceId) => void;
  dismissNudge: (id: string) => void;
  saveExperience: <K extends ExperienceId>(id: K, result: NonNullable<Experiences[K]>) => void;
  loadSample: () => void;
  reset: () => void;
  clearStorageError: () => void;
}

const AroContext = createContext<Ctx | null>(null);

function merge(raw: unknown): AroState {
  const base = emptyState();
  if (!raw || typeof raw !== "object") throw new Error("Saved data is not an object.");
  const r = raw as Partial<AroState>;
  if (r.version !== 1) throw new Error("Saved data is from a different version.");
  return {
    ...base,
    ...r,
    idea: { ...base.idea, ...r.idea },
    profile: {
      ...base.profile, ...r.profile,
      prefs: { ...base.profile.prefs, ...r.profile?.prefs },
      aims: { ...base.profile.aims, ...r.profile?.aims },
    },
    context: { ...base.context, ...r.context, links: { ...r.context?.links } },
    drafts: { ...r.drafts },
    nudgesDismissed: r.nudgesDismissed ?? [],
    experiences: { ...r.experiences },
    breakdown: { ...base.breakdown, ...r.breakdown, custom: r.breakdown?.custom ?? [] },
    companion: r.companion ?? [],
  } as AroState;
}

function derive(state: AroState): Derived {
  const { obs, demo } = observationsFor(state);
  const breakdown = applyState(state.idea, state.breakdown);
  const fit = computeFit(state.profile, demo, breakdown);
  const directions = generateDirections({ idea: state.idea, profile: state.profile, demo, breakdown });
  return { obs, demo, breakdown, fit, directions, progress: journeyProgress(state), unknowns: unknowns(state) };
}

export function AroProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AroState>(() => emptyState());
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [lastActive, setLastActive] = useState<string | undefined>();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        try {
          const loaded = merge(JSON.parse(raw));
          setLastActive(loaded.updatedAt);
          setState(loaded);
        } catch (e) {
          try { window.localStorage.setItem(`${KEY}.backup`, raw); } catch {}
          setStorageError("Your saved progress could not be read, so ARO started fresh. The old data was kept as a backup in this browser.");
        }
      }
    } catch {
      setStorageError("This browser is blocking saved progress. You can keep going, but nothing will be remembered when you close the tab.");
    }
    setReady(true);
  }, []);

  const latest = useRef(state);
  latest.current = state;

  const flush = useCallback(() => {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(latest.current));
    } catch {
      setStorageError((e) => e ?? "ARO could not save your progress in this browser.");
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, 120);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [state, ready, flush]);

  // Save straight away if the tab is hidden or closed before the short delay ends.
  useEffect(() => {
    if (!ready) return;
    const onHide = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => { window.removeEventListener("pagehide", flush); document.removeEventListener("visibilitychange", onHide); };
  }, [ready, flush]);

  const update = useCallback((fn: (s: AroState) => AroState) => {
    setState((s) => ({ ...fn(s), updatedAt: new Date().toISOString() }));
  }, []);

  const saveExperience = useCallback(
    <K extends ExperienceId>(id: K, result: NonNullable<Experiences[K]>) => {
      update((s) => {
        const drafts = { ...s.drafts };
        delete drafts[id];
        const next: AroState = { ...s, drafts, experiences: { ...s.experiences, [id]: result } };
        if (id === "hands") {
          const h = result as HandsResult;
          next.profile = {
            ...s.profile,
            ratings: h.ratings, network: h.network, interests: h.interests, hours: h.hours,
            runwayMonths: h.runwayMonths, affordableLoss: h.affordableLoss, prefs: h.prefs, aims: h.aims,
          };
        }
        return next;
      });
    },
    [update],
  );

  const saveDraft = useCallback((id: ExperienceId, step: number, data: Record<string, unknown>) => {
    update((s) => ({ ...s, drafts: { ...s.drafts, [id]: { step, data, at: new Date().toISOString() } } }));
  }, [update]);
  const clearDraft = useCallback((id: ExperienceId) => {
    update((s) => { const d = { ...s.drafts }; delete d[id]; return { ...s, drafts: d }; });
  }, [update]);
  const dismissNudge = useCallback((id: string) => {
    update((s) => (s.nudgesDismissed.includes(id) ? s : { ...s, nudgesDismissed: [...s.nudgesDismissed, id].slice(-60) }));
  }, [update]);

  const loadSample = useCallback(() => setState(sampleState()), []);
  const reset = useCallback(() => setState(emptyState()), []);
  const clearStorageError = useCallback(() => setStorageError(null), []);

  const derived = useMemo(() => derive(state), [state]);

  const value = useMemo<Ctx>(
    () => ({ state, ready, storageError, derived, update, lastActive, saveDraft, clearDraft, dismissNudge, saveExperience, loadSample, reset, clearStorageError }),
    [state, ready, storageError, derived, update, lastActive, saveDraft, clearDraft, dismissNudge, saveExperience, loadSample, reset, clearStorageError],
  );

  return <AroContext.Provider value={value}>{children}</AroContext.Provider>;
}

export function useAro() {
  const c = useContext(AroContext);
  if (!c) throw new Error("useAro must be used inside AroProvider");
  return c;
}
