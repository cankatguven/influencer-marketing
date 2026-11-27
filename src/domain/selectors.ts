import type { AppState,Campaign,Permission } from "./types";

export function hasPermission(state: AppState, permission: Permission) {
  const tenant = state.tenants.find((t) => t.id === state.activeTenant);
  const member = tenant?.members.find((m) => m.id === state.memberId);
  return (
    state.mode === "brand" &&
    !!member?.active &&
    member.permissions.includes(permission)
  );
}

export function campaignMetrics(campaigns: readonly Campaign[]) {
  const participants = campaigns.flatMap((c) => c.participants);
  return {
    reviews: campaigns.flatMap((c) =>
      c.participants
        .filter((p) => p.stage.endsWith("_review"))
        .map((p) => ({ c, p })),
    ),
    active: campaigns.filter((c) => c.status === "Active"),
    totalReach: campaigns.reduce((total, c) => total + c.reach, 0),
    committed: participants
      .filter((p) => !["invited", "declined"].includes(p.stage))
      .reduce((total, p) => total + p.fee, 0),
    creatorCount: new Set(
      participants
        .filter((p) => p.stage !== "declined")
        .map((p) => p.creatorId),
    ).size,
  };
}
