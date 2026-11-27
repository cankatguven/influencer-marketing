import { cn } from "@/lib/cn";
import type { ComponentPropsWithRef } from "react";

type CardProps = ComponentPropsWithRef<"div"> & {
  as?: "div" | "section" | "aside" | "article";
  padding?: "none" | "default";
  tone?: "surface" | "accent" | "ai";
};
const tones = {
  surface: "",
  accent: "bg-accent-light border-accent-border",
  ai: "bg-ai-light border-ai-border",
};

/** Composition stays flexible: cards never assume a title, action or fixed height. */
export function Card({
  as: Component = "div",
  padding = "none",
  tone = "surface",
  className,
  ...props
}: CardProps) {
  return (
    <Component
      className={cn(
        "panel",
        padding === "default" && "padded",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
export function CardHeader({
  compact = false,
  className,
  ...props
}: ComponentPropsWithRef<"div"> & { compact?: boolean }) {
  return (
    <div
      className={cn("panel-head", compact && "no-padding", className)}
      {...props}
    />
  );
}
export function CardFooter({
  className,
  ...props
}: ComponentPropsWithRef<"div">) {
  return <div className={cn("panel-bottom", className)} {...props} />;
}
