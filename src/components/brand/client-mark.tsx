import { cn } from "@/lib/cn";
import Link from "next/link";

/** Cosnova logo for the Cosnova presentation. Sits where the dubme mark normally does. */
export function ClientMark({
  href = "/",
  className,
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("brand client-brand", className)}
      aria-label="Cosnova home"
    >
      <span className="client-mark" aria-hidden="true" />
    </Link>
  );
}
