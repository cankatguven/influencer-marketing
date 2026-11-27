"use client";
import { campaignMetrics } from "@/domain/selectors";
import type { Campaign } from "@/domain/types";
import { useMemo } from "react";

export function useCampaignMetrics(campaigns: readonly Campaign[]) {
  return useMemo(() => campaignMetrics(campaigns), [campaigns]);
}
