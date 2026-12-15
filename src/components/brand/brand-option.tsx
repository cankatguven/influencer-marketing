import { brandLogo } from "@/lib/avatars";
import type { BrandKit } from "@/lib/brand-kits";

/** Brand icon, name and line: the same row in the sidebar switch and its menu. */
export function BrandOption({
  id,
  label,
}: {
  id: string;
  label: BrandKit["label"];
}) {
  return (
    <span className="brand-option">
      <span className="brand-tile" aria-hidden="true">
        <img src={brandLogo(id)} alt="" />
      </span>
      <span className="brand-label">
        <strong>{label.name}</strong>
        <small>{label.line}</small>
      </span>
    </span>
  );
}
