"use client";
import { cn } from "@/lib/cn";
import { type ComponentPropsWithRef } from "react";
const tones = { neutral: "badge-neutral", green: "badge-green", amber: "badge-amber", purple: "badge-purple", red: "badge-red" };
export type BadgeTone = keyof typeof tones;
export function Badge({
  children,
  tone = "neutral",
  dot = false,
  className,
  ...props
}: ComponentPropsWithRef<"span"> & {
  tone?: BadgeTone;
  dot?: boolean;
}) {
  return (
    <span className={cn("badge", tones[tone], className)} {...props}>
      {dot && <span className="status-dot" />}
      {children}
    </span>
  );
}
