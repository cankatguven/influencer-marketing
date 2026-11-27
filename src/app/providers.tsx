"use client";

import { AppShell } from "@/components/layout/app-shell";
import { StoreProvider } from "@/lib/store";
import type { ReactNode } from "react";
export function Providers({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      <AppShell>{children}</AppShell>
    </StoreProvider>
  );
}
