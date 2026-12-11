"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { HINT_RULES, type ComplaintRow, type HintRule } from "@/features/department/hints";

const DISMISSED_KEY = "dept_portal_dismissed_hints";
const ENABLED_KEY = "dept_portal_hints_enabled";

type ActiveHint = { rule: HintRule; trackingId: string } | null;

type HintContextValue = {
  activeHint: ActiveHint;
  dismissedIds: string[];
  hintsEnabled: boolean;
  triggerHint: (trigger: HintRule["trigger"], row: ComplaintRow) => void;
  dismissHint: (permanent?: boolean) => void;
  toggleHints: () => void;
};

const HintContext = createContext<HintContextValue | null>(null);

export function HintProvider({ children }: { children: ReactNode }) {
  const [activeHint, setActiveHint] = useState<ActiveHint>(null);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [hintsEnabled, setHintsEnabled] = useState(false);
  const [preferencesReady, setPreferencesReady] = useState(false);

  useEffect(() => {
    try {
      const savedDismissed = window.localStorage.getItem(DISMISSED_KEY);
      if (savedDismissed) {
        const parsed: unknown = JSON.parse(savedDismissed);
        if (Array.isArray(parsed) && parsed.every((id): id is string => typeof id === "string")) {
          setDismissedIds(parsed);
        }
      }

      const savedEnabled = window.localStorage.getItem(ENABLED_KEY);
      if (savedEnabled === "true" || savedEnabled === "false") {
        setHintsEnabled(savedEnabled === "true");
      }
    } catch (error) {
      console.error("[HintProvider] Couldn't read saved hint preferences:", error);
    } finally {
      setPreferencesReady(true);
    }
  }, []);

  const triggerHint = useCallback((trigger: HintRule["trigger"], row: ComplaintRow) => {
    if (!preferencesReady || !hintsEnabled) return;
    const rule = HINT_RULES.find(
      (candidate) =>
        candidate.trigger === trigger &&
        !dismissedIds.includes(candidate.id) &&
        candidate.condition(row),
    );
    setActiveHint(rule ? { rule, trackingId: row.trackingId } : null);
  }, [dismissedIds, hintsEnabled, preferencesReady]);

  const dismissHint = useCallback((permanent = false) => {
    if (permanent && activeHint && !dismissedIds.includes(activeHint.rule.id)) {
      const nextDismissed = [...dismissedIds, activeHint.rule.id];
      setDismissedIds(nextDismissed);
      try {
        window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(nextDismissed));
      } catch (error) {
        console.error("[HintProvider] Couldn't save dismissed hint:", error);
      }
    }
    setActiveHint(null);
  }, [activeHint, dismissedIds]);

  const toggleHints = useCallback(() => {
    const nextEnabled = !hintsEnabled;
    setHintsEnabled(nextEnabled);
    try {
      window.localStorage.setItem(ENABLED_KEY, String(nextEnabled));
    } catch (error) {
      console.error("[HintProvider] Couldn't save hint preference:", error);
    }
    if (nextEnabled) {
      setDismissedIds([]);
      try {
        window.localStorage.setItem(DISMISSED_KEY, JSON.stringify([]));
      } catch (error) {
        console.error("[HintProvider] Couldn't reset dismissed hints:", error);
      }
    } else {
      setActiveHint(null);
    }
  }, [hintsEnabled]);

  const value = useMemo(
    () => ({ activeHint, dismissedIds, hintsEnabled, triggerHint, dismissHint, toggleHints }),
    [activeHint, dismissedIds, hintsEnabled, triggerHint, dismissHint, toggleHints],
  );

  return <HintContext.Provider value={value}>{children}</HintContext.Provider>;
}

export function useHints(): HintContextValue {
  const context = useContext(HintContext);
  if (!context) throw new Error("useHints must be used inside <HintProvider>");
  return context;
}
