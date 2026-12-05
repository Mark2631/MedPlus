"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DEMO_STATE, type DemoState } from "@/lib/demo-data";

const STORAGE_KEY = "medplus.frontend-demo.v1";
const SYNC_EVENT = "medplus:demo-state";

function isDemoState(value: unknown): value is DemoState {
  if (!value || typeof value !== "object") return false;
  const state = value as Partial<DemoState>;
  return Array.isArray(state.patients)
    && Array.isArray(state.appointments)
    && Array.isArray(state.encounters)
    && Array.isArray(state.medications)
    && Array.isArray(state.doseLogs)
    && Array.isArray(state.threads)
    && Array.isArray(state.followUps)
    && Array.isArray(state.careInstructions)
    && Array.isArray(state.staff)
    && Array.isArray(state.departments);
}

function readStoredState(): DemoState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEMO_STATE;
    const parsed: unknown = JSON.parse(raw);
    return isDemoState(parsed) ? parsed : DEMO_STATE;
  } catch {
    return DEMO_STATE;
  }
}

export function useDemoStore() {
  const [state, setState] = useState<DemoState>(DEMO_STATE);
  const stateRef = useRef<DemoState>(DEMO_STATE);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = readStoredState();
    stateRef.current = stored;
    setState(stored);
    setReady(true);

    const syncFromEvent = (event: Event) => {
      const custom = event as CustomEvent<DemoState>;
      if (isDemoState(custom.detail)) {
        stateRef.current = custom.detail;
        setState(custom.detail);
      }
    };
    const syncFromStorage = () => {
      const storedState = readStoredState();
      stateRef.current = storedState;
      setState(storedState);
    };

    window.addEventListener(SYNC_EVENT, syncFromEvent);
    window.addEventListener("storage", syncFromStorage);
    return () => {
      window.removeEventListener(SYNC_EVENT, syncFromEvent);
      window.removeEventListener("storage", syncFromStorage);
    };
  }, []);

  const update = useCallback((updater: (current: DemoState) => DemoState) => {
    const next = updater(stateRef.current);
    stateRef.current = next;
    setState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: next }));
    } catch {
      // The UI remains usable for this session if browser storage is unavailable.
    }
  }, []);

  const reset = useCallback(() => {
    stateRef.current = DEMO_STATE;
    setState(DEMO_STATE);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: DEMO_STATE }));
    } catch {
      // Reset still applies to the current tab.
    }
  }, []);

  return { state, update, reset, ready };
}

export function makeDemoId(prefix: string) {
  const randomPart = typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${randomPart}`;
}
