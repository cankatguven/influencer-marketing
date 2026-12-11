"use client";

import { AppShell } from "@/components/layout/app-shell";
import { AppSkeleton } from "@/components/layout/app-skeleton";
import { StoreProvider } from "@/lib/store";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
export function Providers({ children }: { children: ReactNode }) {
  // The sign-in page renders on its own, without the workspace or its stored data.
  const path = usePathname();
  if (path === "/access") return <>{children}</>;
  const bare =
    path === "/creator" || path.startsWith("/creator/") || path === "/onboarding";
  return (
    <Suspense fallback={<AppSkeleton bare={bare} />}>
      <StoreProvider>
        <AppShell>{children}</AppShell>
      </StoreProvider>
    </Suspense>
  );
}
