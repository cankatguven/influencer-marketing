import { cn } from "@/lib/cn";
import Link from "next/link";

type BrandMarkProps = {
  /** Larger mark for boot / onboarding story panels. */
  size?: "sm" | "md" | "lg";
  href?: string | null;
  className?: string;
};

/** Official dubme speech-bubble wordmark. Colour follows `currentColor` via CSS mask. */
export function BrandMark({
  size = "md",
  href = "/",
  className,
}: BrandMarkProps) {
  const classes = cn("brand", `brand-${size}`, className);
  const inner = (
    <>
      <span className="brand-mark" aria-hidden="true" />
      <span className="sr-only">dubme</span>
    </>
  );
  if (href === null) return <span className={classes}>{inner}</span>;
  return (
    <Link href={href} className={classes} aria-label="dubme home">
      {inner}
    </Link>
  );
}
