"use client";
import { useEffect,useState } from "react";

export function useNotice(duration = 4200) {
  const [notice, notify] = useState("");
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => notify(""), duration);
    return () => clearTimeout(timeout);
  }, [notice, duration]);
  return { notice, notify };
}
