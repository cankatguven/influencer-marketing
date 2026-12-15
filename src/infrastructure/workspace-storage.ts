import { featureFlags } from "@/config/feature-flags";
import { normalizeTheme } from "@/design-system/themes";
import { initialState } from "@/data/seed";
import type { AppState } from "@/domain/types";

// Preserve this key and version unless an explicit data migration is provided.
// The Cosnova presentation has its own key, so neither mode overwrites the other.
export const WORKSPACE_STORAGE_KEY = featureFlags.cosnovaPresentation
  ? "dubme-workspace-cosnova-v4"
  : "dubme-workspace-v3";
// Workspaces saved before the dubme rename live under this key and are moved on first load.
const LEGACY_STORAGE_KEY = "forma-workspace-v3";

export function loadWorkspace(): AppState | null {
  let saved = localStorage.getItem(WORKSPACE_STORAGE_KEY);
  if (!saved && !featureFlags.cosnovaPresentation) {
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
  // The migrations below only concern the original demo brands.
  if (featureFlags.cosnovaPresentation) return parsed as AppState;
  // Refresh the original demo catalogues without discarding products added by the user.
  const demo = initialState();
  // Add the new Cosnova demo campaign once to existing local workspaces.
  const cosnova = parsed.tenants.find((item: { id: string }) => item.id === "cosnova");
  if (cosnova && cosnova.demoCampaignRevision !== 1) {
    const campaign = demo.campaigns.find((item) => item.id === "cosnova-blush");
    if (campaign && !parsed.campaigns.some((item: { id: string }) => item.id === campaign.id))
      parsed.campaigns.push(campaign);
    cosnova.demoCampaignRevision = 1;
  }
  const migratedDemo = new Set<string>();
  for (const id of ["north", "cosnova"]) {
    const tenant = parsed.tenants.find((item: { id: string }) => item.id === id);
    const fresh = demo.tenants.find((item) => item.id === id);
    if (!tenant || !fresh || !Array.isArray(tenant.products)) continue;
    if (tenant.demoCatalogueRevision === 1) continue;
    const isOriginalCatalogue = tenant.products.some(
      (product: { id: string; name: string }) =>
        id === "north"
          ? product.id === "linen" && product.name === "Everyday Linen Collection"
          : product.id === "lip" && product.name === "Juicy Lip Oil",
    );
    if (!isOriginalCatalogue) continue;
    migratedDemo.add(id);
    if (id === "north") {
      tenant.products = tenant.products.filter(
        (product: { id: string; name: string }) =>
          product.id !== "linen" || product.name !== "Everyday Linen Collection",
      );
      if (tenant.industry === "Fashion & lifestyle") tenant.industry = fresh.industry;
      if (tenant.knowledge?.startsWith("North Studio makes understated, considered clothing."))
        tenant.knowledge = fresh.knowledge;
    } else if (tenant.knowledge?.startsWith("Cosnova believes in thoughtful everyday rituals.")) {
      tenant.knowledge = fresh.knowledge;
    }
    const existing = new Set(tenant.products.map((product: { id: string }) => product.id));
    tenant.products.push(...fresh.products.filter((product) => !existing.has(product.id)));
    tenant.demoCatalogueRevision = 1;
  }
  const northCampaign = parsed.campaigns.find((campaign: { id: string }) => campaign.id === "north-everyday");
  const freshNorthCampaign = demo.campaigns.find((campaign) => campaign.id === "north-everyday");
  if (migratedDemo.has("north") && northCampaign?.productId === "linen" && freshNorthCampaign) {
    northCampaign.productId = freshNorthCampaign.productId;
    if (northCampaign.product === "Everyday Linen Collection") northCampaign.product = freshNorthCampaign.product;
    if (northCampaign.title === "Everyday, considered") northCampaign.title = freshNorthCampaign.title;
    if (northCampaign.brief?.startsWith("Show the Everyday Linen Collection"))
      northCampaign.brief = freshNorthCampaign.brief;
    for (const participation of northCampaign.participants || []) {
      const freshParticipation = freshNorthCampaign.participants.find((item) => item.creatorId === participation.creatorId);
      if (participation.script?.includes("Everyday Linen Collection") && freshParticipation?.script)
        participation.script = freshParticipation.script;
      if (participation.fileName === "linen-weekend-look.jpg")
        participation.fileName = "studio-headphones-desk.jpg";
    }
  }
  return parsed as AppState;
}

export function saveWorkspace(state: AppState) {
  localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(state));
}
