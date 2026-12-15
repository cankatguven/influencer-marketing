import type { BrandKit } from "@/lib/brand-kits";
import { cn } from "@/lib/cn";
import type { CSSProperties } from "react";

/** A brand's own logo, tinted with the current text colour so it works in light and dark. */
export function BrandWordmark({
  wordmark,
  name,
  scale = 1,
  className,
}: {
  wordmark: BrandKit["wordmark"];
  name: string;
  scale?: number;
  className?: string;
}) {
  return (
    <span
      className={cn("brand-wordmark", className)}
      role="img"
      aria-label={name}
      style={
        {
          "--wordmark": `url("${wordmark.src}")`,
          width: wordmark.width * scale,
          height: wordmark.height * scale,
        } as CSSProperties
      }
    />
  );
}
