"use client";
import { initialState } from "@/data/seed";
import type { AppState } from "@/domain/types";
import {
loadWorkspace,
saveWorkspace,
} from "@/infrastructure/workspace-storage";
import { useEffect,useLayoutEffect,useRef,useState } from "react";

/** One persistence boundary for the whole app. No feature writes localStorage. */
export function useWorkspaceState(notify: (message: string) => void) {
  const [state, setState] = useState<AppState>(initialState);
  const [ready, setReady] = useState(false);
  const stateRef = useRef(state);
  useLayoutEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    try {
      const saved = loadWorkspace();
      if (saved) setState(saved);
    } catch {
      notify(
        "Your saved session could not be restored. A fresh workspace is ready.",
      );
    }
    setReady(true);
  }, [notify]);

  useEffect(() => {
    if (!ready) return;
    try {
      saveWorkspace(state);
    } catch {
      notify(
        "Browser storage is full. This session will not persist after a refresh.",
      );
    }
  }, [state, ready, notify]);

  return { state, setState, stateRef, ready };
}
