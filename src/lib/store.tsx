"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import {
  type AppState,
  type Campaign,
  type Tenant,
  type Participation,
  type Stage,
  type Permission,
  initialState,
  uid,
  now,
  canTransition,
} from "./model";
const KEY = "forma-workspace-v3";
type Store = {
  state: AppState;
  tenant: Tenant;
  campaigns: Campaign[];
  ready: boolean;
  has: (p: Permission) => boolean;
  transact: (fn: (s: AppState) => void, permission?: Permission) => boolean;
  updateTenant: (patch: Partial<Tenant>, permission?: Permission) => void;
  updateCampaign: (
    id: string,
    patch: Partial<Campaign>,
    permission?: Permission,
  ) => void;
  move: (
    campaignId: string,
    creatorId: string,
    stage: Stage,
    patch?: Partial<Participation>,
  ) => boolean;
  patchParticipation: (
    campaignId: string,
    creatorId: string,
    patch: Partial<Participation>,
    permission?: Permission,
  ) => void;
  log: (
    agent: string,
    action: string,
    reason: string,
    campaignId?: string,
  ) => void;
  toast: (message: string) => void;
  notice: string;
  reset: () => void;
  runAI: (agent: string, task: () => void) => Promise<void>;
  busy: string | null;
};
const Context = createContext<Store | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(initialState);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const busyRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed.version === 3 &&
          Array.isArray(parsed.tenants) &&
          Array.isArray(parsed.campaigns) &&
          parsed.tenants.some((t: Tenant) => t.id === parsed.activeTenant)
        )
          setState(parsed);
      }
    } catch {
      setNotice(
        "Your saved session could not be restored. A fresh workspace is ready.",
      );
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
      } catch {
        setNotice(
          "Browser storage is full. This session will not persist after a refresh.",
        );
      }
  }, [state, ready]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 4200);
    return () => clearTimeout(t);
  }, [notice]);
  const tenant = state.tenants.find((t) => t.id === state.activeTenant)!;
  const has = useCallback((p: Permission) => {
    const s = stateRef.current;
    const t = s.tenants.find((t) => t.id === s.activeTenant);
    const m = t?.members.find((m) => m.id === s.memberId);
    return s.mode === "brand" && !!m?.active && m.permissions.includes(p);
  }, []);
  function transact(fn: (s: AppState) => void, permission?: Permission) {
    if (permission && !has(permission)) {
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
    if (!c || !p || !canTransition(p.stage, stage)) {
      setNotice(
        "This step is not available yet. Complete the previous step first.",
      );
      return false;
    }
    if (c.status !== "Active") {
      setNotice("This campaign is not active. Resume it to continue.");
      return false;
    }
    const creatorActions: Stage[] = [
      "contract",
      "declined",
      "script",
      "script_review",
      "content_review",
      "published",
    ];
    if (
      s.mode === "creator" &&
      (!creatorActions.includes(stage) || s.activeCreator !== creatorId)
    ) {
      setNotice("This action needs brand approval.");
      return false;
    }
    const brandActions: Stage[] = [
      "content",
      "script_revision",
      "content_revision",
      "publish",
      "published",
      "paid",
    ];
    if (s.mode === "brand" && !brandActions.includes(stage)) {
      setNotice("This step belongs to the creator.");
      return false;
    }
    if (
      (stage === "publish" && c.type !== "Fixed") ||
      (stage === "published" &&
        c.type === "Fixed" &&
        (s.mode !== "creator" || p.stage !== "publish")) ||
      (stage === "published" &&
        c.type === "UGC" &&
        (s.mode !== "brand" || p.stage !== "content_review"))
    ) {
      setNotice("Follow the delivery steps for this campaign format.");
      return false;
    }
    const next = { ...p, ...patch };
    const missing =
      stage === "script" && !next.signedName?.trim()
        ? "Confirm the agreement before writing your script."
        : stage === "script_review" && next.script.trim().length < 150
          ? "Add your campaign script before submitting for review."
          : stage === "content_review" && !next.fileName
            ? "Attach your content before submitting for review."
            : stage === "published" && c.type === "Fixed" && !next.publishedUrl
              ? "Add your published content link first."
              : stage === "paid" &&
                  (!next.invoice?.trim() || !next.paymentDetails?.trim())
                ? "An invoice and payment details are required before payment."
                : null;
    if (missing) {
      setNotice(missing);
      return false;
    }
    if (s.mode === "brand" && !has(stage === "paid" ? "finance" : "reviews")) {
      setNotice("Your role does not have permission for this action.");
      return false;
    }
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
  async function runAI(agent: string, task: () => void) {
    if (busyRef.current) return;
    const needed: Permission =
      agent === "outreach"
        ? "outreach"
        : agent === "finance"
          ? "finance"
          : ["script", "content", "disclosure"].includes(agent)
            ? "reviews"
            : "campaigns";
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
    if (t.credits < 5) {
      setNotice("You need 5 AI credits. Update your plan in Settings.");
      return;
    }
    busyRef.current = true;
    setBusy(agent);
    try {
      await new Promise((r) => setTimeout(r, 1600));
      if (stateRef.current.activeTenant !== t.id) {
        setNotice("Analysis cancelled because the workspace changed.");
        return;
      }
      task();
      transact((n) => {
        const target = n.tenants.find((v) => v.id === t.id)!;
        target.credits = Math.max(0, target.credits - 5);
      });
      log(
        agent,
        "Analysis completed",
        "Brand knowledge, campaign context and illustrative market signals.",
      );
    } finally {
      busyRef.current = false;
      setBusy(null);
    }
  }
  const value: Store = {
    state,
    tenant,
    campaigns: state.campaigns.filter((c) => c.tenantId === tenant.id),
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
      setState(initialState());
      indexedDB.deleteDatabase("forma-media");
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
export async function saveFile(file: File) {
  const id = uid();
  await new Promise<void>((resolve, reject) => {
    const r = indexedDB.open("forma-media", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onerror = () => reject(r.error);
    r.onsuccess = () => {
      const db = r.result;
      const tx = db.transaction("files", "readwrite");
      tx.objectStore("files").put(file, id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
  return id;
}
export async function getFile(id: string): Promise<Blob | undefined> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("forma-media", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onerror = () => reject(r.error);
    r.onsuccess = () => {
      const db = r.result;
      const q = db.transaction("files").objectStore("files").get(id);
      q.onsuccess = () => {
        resolve(q.result);
        db.close();
      };
      q.onerror = () => {
        reject(q.error);
        db.close();
      };
    };
  });
}
