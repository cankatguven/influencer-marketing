import type { Creator } from "@/domain/types";

const FLAG = /[\u{1F1E6}-\u{1F1FF}]{2}/gu;

/** The country of the one flag in a bio. Several flags say nothing certain. */
function bioCountry(bio: string) {
  const codes = new Set(
    [...bio.matchAll(FLAG)].map(([flag]) =>
      [...flag]
        .map((letter) => String.fromCharCode(letter.codePointAt(0)! - 0x1f1e6 + 65))
        .join(""),
    ),
  );
  const [code] = codes;
  if (codes.size !== 1 || code === "EU" || code === "UN") return "";
  const name = new Intl.DisplayNames("en", { type: "region" }).of(code);
  return name && name !== code ? name : "";
}

/**
 * Where a creator is, or an empty string. Providers often leave it out; a flag in
 * the bio helps, but it can also mean origin, so its source is named. The market of
 * the campaign or search is never used: it is not where the creator lives.
 */
export function creatorLocation(creator: Pick<Creator, "city" | "country" | "bio">) {
  const known = [creator.city, creator.country].filter(Boolean).join(", ");
  if (known) return known;
  const country = bioCountry(creator.bio ?? "");
  return country && `${country} (from bio)`;
}
