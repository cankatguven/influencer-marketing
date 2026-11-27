"use client";
import { cn } from "@/lib/cn";
import type { ComponentPropsWithRef,ReactNode } from "react";

export function TabBar({ className, ...props }: ComponentPropsWithRef<"div">) {
  return <div className={cn("tabs", className)} {...props} />;
}
export type TabOption<T extends string> = {
  value: T;
  label: ReactNode;
  count?: number;
  disabled?: boolean;
};

/** A group of section/filter buttons; native button keyboard behavior is preserved. */
export function Tabs<T extends string>({
  value,
  onValueChange,
  options,
  label,
  actions,
  className,
}: {
  value: T;
  onValueChange: (value: T) => void;
  options: readonly (T | TabOption<T>)[];
  label: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <TabBar role="group" aria-label={label} className={className}>
      {options.map((option) => {
        const item =
          typeof option === "string"
            ? { value: option, label: option }
            : option;
        return (
          <button
            type="button"
            key={item.value}
            className={cn(value === item.value && "active")}
            aria-pressed={value === item.value}
            disabled={"disabled" in item && item.disabled}
            onClick={() => onValueChange(item.value)}
          >
            {item.label}
            {"count" in item && item.count !== undefined && (
              <span>{item.count}</span>
            )}
          </button>
        );
      })}
      {actions}
    </TabBar>
  );
}
