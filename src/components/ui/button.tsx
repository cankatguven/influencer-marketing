"use client";
import { cn } from "@/lib/cn";
import Link from "next/link";
import type { ComponentProps } from "react";
import { type ButtonHTMLAttributes } from "react";
import { Icon } from "./icon";

const variants = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  ghost: "btn-ghost",
  ai: "btn-ai",
  danger: "btn-danger",
};
type ButtonVariant = keyof typeof variants;
type ButtonSize = "default" | "sm" | "lg";
const sizes = {
  default: "",
  sm: "min-h-8 px-3 py-2 text-[10px]",
  lg: "min-h-11 px-5 py-3 text-[13px]",
};
export function buttonStyles({
  variant = "primary",
  size = "default",
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn("btn", variants[variant], sizes[size], className);
}
export function Button({
  children,
  variant = "primary",
  icon,
  size = "default",
  type = "button",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: string;
}) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, className })}
      {...props}
    >
      {icon && <Icon name={icon} size={16} />} {children}
    </button>
  );
}

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <Link className={buttonStyles({ variant, size, className })} {...props} />
  );
}

export function IconButton({
  label,
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn("icon-btn", className)}
      {...props}
    />
  );
}
