"use client";

import { AppShell } from "@/components/layout/app-shell";
import { StoreProvider } from "@/lib/store";
import { Suspense, type ReactNode } from "react";
export function Providers({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="boot" role="status">Opening your workspace…</div>}>
      <StoreProvider>
        <AppShell>{children}</AppShell>
      </StoreProvider>
    </Suspense>
  );
}
