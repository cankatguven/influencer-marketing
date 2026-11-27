"use client";
import { cn } from "@/lib/cn";
import { cloneElement,isValidElement,useId,type ReactNode } from "react";
import { Checkbox,Input,Textarea } from "./input";
import { Select } from "./select";
export function Field({
  label,
  children,
  hint,
  error,
  className,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  error?: string;
  className?: string;
}) {
  const fieldId = useId();
  if (isValidElement(children) && children.type === Select) {
    return (
      <div className={cn("field", className)}>
        <label id={`${fieldId}-label`} htmlFor={fieldId}>
          {label}
        </label>
        {cloneElement(
          children as React.ReactElement<React.ComponentProps<typeof Select>>,
          {
            id: fieldId,
            "aria-labelledby": `${fieldId}-label`,
            "aria-describedby": error || hint ? `${fieldId}-hint` : undefined,
            "aria-invalid": !!error,
          },
        )}
        {(error || hint) && (
          <small
            id={`${fieldId}-hint`}
            role={error ? "alert" : undefined}
            className={error ? "text-danger" : undefined}
          >
            {error || hint}
          </small>
        )}
      </div>
    );
  }
  const control =
    isValidElement(children) &&
    ((typeof children.type === "string" &&
      ["input", "textarea", "select"].includes(children.type)) ||
      children.type === Input ||
      children.type === Textarea ||
      children.type === Checkbox);
  if (!control)
    return (
      <div className={cn("field", className)} role="group" aria-label={label}>
        <span>{label}</span>
        {children}
        {hint && <small>{hint}</small>}
      </div>
    );
  return (
    <label className={cn("field", className)}>
      <span>{label}</span>
      {cloneElement(
        children as React.ReactElement<{
          "aria-describedby"?: string;
          "aria-invalid"?: boolean;
        }>,
        {
          "aria-describedby": error || hint ? `${fieldId}-hint` : undefined,
          "aria-invalid": !!error,
        },
      )}
      {(error || hint) && (
        <small
          id={`${fieldId}-hint`}
          role={error ? "alert" : undefined}
          className={error ? "text-danger" : undefined}
        >
          {error || hint}
        </small>
      )}
    </label>
  );
}
