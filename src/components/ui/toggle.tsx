"use client";
import { cn } from "@/lib/cn";
import type { ComponentPropsWithRef } from "react";
export function Toggle({
  checked,
  onChange,
  label,
  disabled = false,
  className,
  ...props
}: Omit<ComponentPropsWithRef<"button">, "onChange" | "onClick" | "children"> & {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      {...props}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={cn("toggle", checked && "on", className)}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}
