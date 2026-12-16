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
  for (const tenant of parsed.tenants) {
    tenant.theme = normalizeTheme(tenant.theme);
    // Offer Performance once to saved workspaces that still use every earlier format.
    if (tenant.formatsRevision !== 1) {
      if (["Fixed", "UGC"].every((type) => tenant.types?.includes(type)) && !tenant.types.includes("Performance"))
        tenant.types = ["Fixed", "Performance", "UGC"];
      tenant.formatsRevision = 1;
    }
  }
  // The migrations below only concern the original demo brands.
  if (featureFlags.cosnovaPresentation) {
    if (parsed.sampleRevision !== 1) setUpLena(parsed);
    return parsed as AppState;
  }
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

/**
 * Lena shows one collaboration at each step: invitation, script, content and paid. Saved
 * workspaces get this once; a collaboration the presenter has already moved on stays as it is.
 */
function setUpLena(state: AppState) {
  const samples = initialState().campaigns;
  const replace = (id: string, from: string | null, to: string) => {
    const saved = state.campaigns.find((item) => item.id === id);
    const fresh = samples.find((item) => item.id === id)?.participants.find((item) => item.creatorId === to);
    if (!saved || !fresh) return;
    const at = saved.participants.findIndex((item) => item.creatorId === (from ?? to));
    if (from === null ? at >= 0 : at < 0) return;
    if (from === null) saved.participants.push(fresh);
    else saved.participants[at] = fresh;
    saved.selected = [...new Set([...saved.selected.filter((item) => item !== from || from === to), to])];
  };
  replace("essence-juicy-season", null, "lena");
  const script = state.campaigns
    .find((item) => item.id === "essence-big-lash-energy")
    ?.participants.find((item) => item.creatorId === "lena");
  if (script?.stage === "script_review" && script.version === 1) replace("essence-big-lash-energy", "lena", "lena");
  replace("catrice-soft-glam", null, "lena");
  replace("essence-nail-palette", "lena", "emma");
  state.sampleRevision = 1;
}

export function saveWorkspace(state: AppState) {
  localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(state));
}
