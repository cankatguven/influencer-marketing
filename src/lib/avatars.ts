/** Demo profile photos for the seeded team and brands. Anything else falls back to initials. */
const teamPhotos = new Set(["owner", "ella", "marc", "julia"]);
const brandLogos = new Set(["aurelia", "north", "cosnova"]);

export const memberPhoto = (id: string) =>
  teamPhotos.has(id) ? `/images/team/${id}.jpg` : undefined;

export const brandLogo = (id: string) =>
  brandLogos.has(id) ? `/images/brands/${id}.png` : undefined;
