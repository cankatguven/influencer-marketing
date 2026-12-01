"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { uid } from "@/lib/model";
import { updateQuery, useQueryState } from "./use-navigation-state";
import { useSessionState } from "./use-session-state";

/** Each wizard URL owns a draft; historical completed entries cannot submit twice. */
export function useFlowNavigation(scope: string, steps: readonly string[]) {
  const params = useSearchParams();
  const router = useRouter();
  const [newId] = useState(uid);
  const id = params.get("flow") || newId;
  const key = `${scope}:${id}`;
  const [destination, setDestination] = useSessionState(
    `${key}:destination`,
    "",
  );
  const [stepName, setStepName] = useQueryState("step", steps[0], {
    values: steps,
  });
  useEffect(() => {
    if (!params.get("flow")) updateQuery({ flow: id }, "replace");
  }, [params, id]);
  useEffect(() => {
    if (destination) router.replace(destination);
  }, [destination, router]);
  return {
    key,
    step: Math.max(0, steps.indexOf(stepName)),
    setStep: (step: number) => setStepName(steps[step] || steps[0]),
    completed: Boolean(destination),
    finish: (href: string) => {
      setDestination(href);
      router.replace(href);
    },
  };
}
