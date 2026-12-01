import { normalizeTheme } from "@/design-system/themes";
import type { AppState } from "@/domain/types";

// Preserve this key and version unless an explicit data migration is provided.
export const WORKSPACE_STORAGE_KEY = "forma-workspace-v3";

export function loadWorkspace(): AppState | null {
  const saved = localStorage.getItem(WORKSPACE_STORAGE_KEY);
  if (!saved) return null;
  const parsed = JSON.parse(saved);
  if (
    parsed.version !== 3 ||
    !Array.isArray(parsed.tenants) ||
    !Array.isArray(parsed.campaigns) ||
    !parsed.tenants.some((t: { id: string }) => t.id === parsed.activeTenant)
  )
    return null;
  for (const tenant of parsed.tenants) tenant.theme = normalizeTheme(tenant.theme);
  return parsed as AppState;
}

export function saveWorkspace(state: AppState) {
  localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(state));
}
