import type {
AppState,
Campaign,
Participation,
Permission,
Stage,
Tenant,
} from "@/domain/types";
export type Store = {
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
  runAI: (agent: string, task: () => void | boolean | Promise<void | boolean>, options?: { live?: boolean }) => Promise<void>;
  busy: string | null;
};
