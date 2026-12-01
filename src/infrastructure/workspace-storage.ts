import { normalizeTheme } from "@/design-system/themes";
import type { AppState } from "@/domain/types";

// Preserve this key and version unless an explicit data migration is provided.
export const WORKSPACE_STORAGE_KEY = "dubme-workspace-v3";
// Workspaces saved before the dubme rename live under this key and are moved on first load.
const LEGACY_STORAGE_KEY = "forma-workspace-v3";

export function loadWorkspace(): AppState | null {
  let saved = localStorage.getItem(WORKSPACE_STORAGE_KEY);
  if (!saved) {
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      localStorage.setItem(WORKSPACE_STORAGE_KEY, legacy);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      saved = legacy;
    }
  }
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
