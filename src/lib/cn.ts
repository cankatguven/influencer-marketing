import { clsx,type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Caller utilities win when they conflict with a component's defaults. */
export function cn(...values: ClassValue[]) {
  return twMerge(clsx(values));
}
