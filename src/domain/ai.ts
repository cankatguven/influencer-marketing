import type { Permission } from "./types";

export const AI_JOB_COST = 5;
export const AI_JOB_DELAY_MS = 1600;

export function assistantPermission(agent: string): Permission {
  if (agent === "outreach") return "outreach";
  if (agent === "finance") return "finance";
  if (["script", "content", "disclosure"].includes(agent)) return "reviews";
  return "campaigns";
}
