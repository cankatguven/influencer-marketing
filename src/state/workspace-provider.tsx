"use client";
import { hasPermission } from "@/domain/selectors";
import { transitionError } from "@/domain/transition-policy";
import { useNotice } from "@/hooks/use-notice";
import { clearDiscovery } from "@/infrastructure/creator-discovery-cache";
import { clearCreatorInsights } from "@/infrastructure/creator-profile-cache";
import { clearMatching } from "@/infrastructure/matching-cache";
import { clearSessionDrafts } from "@/infrastructure/session-drafts";
import { clearMedia } from "@/infrastructure/media-storage";
import { useMemo } from "react";
import type { Store } from "./types";
import { useAIJob } from "./use-ai-job";
import { useWorkspaceState } from "./use-workspace-state";

import {
initialState,
now,
uid,
type AppState,
type Campaign,
type Participation,
type Permission,
type Stage,
type Tenant,
} from "@/lib/model";
import {
createContext,
useCallback,
useContext,
type ReactNode
} from "react";

const Context = createContext<Store | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) {
  const { notice, notify: setNotice } = useNotice();
  const { state, setState, stateRef, ready } = useWorkspaceState(setNotice);
  const tenant = state.tenants.find((t) => t.id === state.activeTenant)!;
  const has = useCallback(
    (p: Permission) => hasPermission(state, p),
    [state],
  );
  function transact(fn: (s: AppState) => void, permission?: Permission) {
    if (permission && !hasPermission(stateRef.current, permission)) {
      setNotice("Your role does not have permission for this action.");
      return false;
    }
    setState((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
    return true;
  }
  function updateTenant(
    patch: Partial<Tenant>,
    permission: Permission = "settings",
  ) {
    transact((s) => {
      Object.assign(
        s.tenants.find((t) => t.id === s.activeTenant)!,
        patch,
      );
    }, permission);
  }
  function updateCampaign(
    id: string,
    patch: Partial<Campaign>,
    permission: Permission = "campaigns",
  ) {
    transact((s) => {
      const c = s.campaigns.find(
        (c) => c.id === id && c.tenantId === s.activeTenant,
      );
      if (c) Object.assign(c, patch);
    }, permission);
  }
  function patchParticipation(
    id: string,
    creatorId: string,
    patch: Partial<Participation>,
    permission?: Permission,
  ) {
    transact((s) => {
      const c = s.campaigns.find(
        (c) =>
          c.id === id &&
          (s.mode === "creator" || c.tenantId === s.activeTenant),
      );
      if (!c || c.status !== "Active") return;
      if (s.mode === "creator" && s.activeCreator !== creatorId) return;
      const p = c.participants.find((p) => p.creatorId === creatorId);
      if (p) {
        const newlyPublished =
          p.stage !== "published" && patch.stage === "published";
        Object.assign(p, patch);
        if (newlyPublished && c.type === "Fixed") {
          c.reach += Math.round((p.fee / 1800) * 42000);
          c.engagement = 5.8;
        }
      }
    }, permission);
  }
  function move(
    id: string,
    creatorId: string,
    stage: Stage,
    patch: Partial<Participation> = {},
  ) {
    const s = stateRef.current;
    const c = s.campaigns.find(
      (c) =>
        c.id === id && (s.mode === "creator" || c.tenantId === s.activeTenant),
    );
    const p = c?.participants.find((p) => p.creatorId === creatorId);
    const error = transitionError(s, c, p, creatorId, stage, patch);
    if (error) {
      setNotice(error);
      return false;
    }
    if (!c) return false;
    patchParticipation(id, creatorId, { ...patch, stage });
    log(
      stage === "paid" ? "Finance & payout" : "Campaign workflow",
      stage.replaceAll("_", " "),
      `${creatorId} · ${c.title}`,
      id,
    );
    return true;
  }
  function log(
    agent: string,
    action: string,
    reason: string,
    campaignId?: string,
  ) {
    transact((s) => {
      const tid = campaignId
        ? s.campaigns.find((c) => c.id === campaignId)?.tenantId
        : s.activeTenant;
      s.decisions.unshift({
        id: uid(),
        tenantId: tid || s.activeTenant,
        campaignId,
        agent,
        action,
        reason,
        time: now(),
      });
    });
  }
  const { busy, runAI } = useAIJob({ stateRef, has, transact, log, notify: setNotice });
  const campaigns = useMemo(() => state.campaigns.filter(c => c.tenantId === tenant.id), [state.campaigns, tenant.id]);
  const value: Store = {
    state,
    tenant,
    campaigns,
    ready,
    has,
    transact,
    updateTenant,
    updateCampaign,
    move,
    patchParticipation,
    log,
    toast: setNotice,
    notice,
    reset: () => {
      clearSessionDrafts();
      clearMatching();
      clearDiscovery();
      clearCreatorInsights();
      setState(initialState());
      clearMedia();
      setNotice("Demo restored. Your presentation is ready to start again.");
    },
    runAI,
    busy,
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useStore() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("StoreProvider missing");
  return ctx;
}
