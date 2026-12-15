"use client";
import { AI_JOB_COST,AI_JOB_DELAY_MS,assistantPermission } from "@/domain/ai";
import type { AppState } from "@/domain/types";
import type { RefObject } from "react";
import { useRef,useState } from "react";
import type { Store } from "./types";
/** Shared assistant lifecycle: permissions, pause, credits, busy state and tenant guard. */
export function useAIJob({stateRef,has,transact,log,notify: setNotice}: Pick<Store,"has"|"transact"|"log"> & {stateRef: RefObject<AppState>; notify: (message: string) => void}) {
const [busy,setBusy] = useState<string | null>(null);
const busyRef = useRef(false);
  async function runAI(agent: string, task: () => void | boolean | Promise<void | boolean>, options?: { live?: boolean }) {
    if (busyRef.current) return;
    const needed = assistantPermission(agent);
    if (stateRef.current.mode === "brand" && !has(needed)) {
      setNotice("Your role does not have permission to run this assistant.");
      return;
    }
    const s = stateRef.current;
    const t = s.tenants.find((t) => t.id === s.activeTenant)!;
    if (!t.agents[agent]) {
      setNotice("This agent is paused. Enable it in AI studio to continue.");
      return;
    }
    if (t.credits < AI_JOB_COST) {
      setNotice("You need 5 AI credits. Update your plan in Settings.");
      return;
    }
    busyRef.current = true;
    setBusy(agent);
    try {
      if (!options?.live) await new Promise((r) => setTimeout(r, AI_JOB_DELAY_MS));
      if (stateRef.current.activeTenant !== t.id) {
        setNotice("Analysis cancelled because the workspace changed.");
        return;
      }
      const completed = await task();
      if (completed === false || stateRef.current.activeTenant !== t.id) return;
      transact((n) => {
        const target = n.tenants.find((v) => v.id === t.id)!;
        target.credits = Math.max(0, target.credits - AI_JOB_COST);
      });
      log(
        agent,
        "Analysis completed",
        options?.live
          ? "Live creator discovery using the campaign brief, product and brand context."
          : "Brand knowledge, campaign context and illustrative market signals.",
      );
    } catch {
      setNotice("The assistant could not complete this request. Please try again.");
    } finally {
      busyRef.current = false;
      setBusy(null);
    }
  }

return {busy,runAI};
}
