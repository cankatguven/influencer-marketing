"use client";
import { cn } from "@/lib/cn";
import type { ComponentPropsWithRef } from "react";

export type InputProps = ComponentPropsWithRef<"input">;
export function Input({ className, ...props }: InputProps) {
  return <input className={cn("input", className)} {...props} />;
}
export function Textarea({
  className,
  ...props
}: ComponentPropsWithRef<"textarea">) {
  return <textarea className={cn("textarea", className)} {...props} />;
}
export function Checkbox({ className, ...props }: Omit<InputProps, "type">) {
  return (
    <input type="checkbox" className={cn("checkbox", className)} {...props} />
  );
}
