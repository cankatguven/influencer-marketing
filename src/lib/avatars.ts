import { brandKit } from "@/lib/brand-kits";

/** Demo profile photos for the seeded team and brands. Anything else falls back to initials. */
const teamPhotos = new Set(["owner", "ella", "marc", "julia"]);
const brandLogos = new Set(["aurelia", "north", "cosnova"]);

export const memberPhoto = (id: string) =>
  teamPhotos.has(id) ? `/images/team/${id}.jpg` : undefined;

export function brandLogo(id: string) {
  if (brandKit(id)) return `/brand/cosnova/${id}-icon.png`;
  return brandLogos.has(id) ? `/images/brands/${id}.png` : undefined;
}
