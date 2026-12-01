"use client";
import { useEffect, useState } from "react";
import type { ColorScheme } from "./themes";

/** Resolves "system" against the OS and mirrors the result on <html> for the page background and native controls. */
export function useResolvedScheme(scheme: ColorScheme = "light") {
  const [systemDark, setSystemDark] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(query.matches);
    const listener = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
  }, []);
  const resolved =
    scheme === "system" ? (systemDark ? "dark" : "light") : scheme;
  useEffect(() => {
    document.documentElement.dataset.scheme = resolved;
  }, [resolved]);
  return resolved;
}
