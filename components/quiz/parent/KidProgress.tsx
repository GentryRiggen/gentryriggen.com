"use client";

import { useCallback } from "react";
import type { ParentKid, RoundSummary } from "@/lib/quiz/api";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import { skillHistory } from "@/lib/quiz/client/parentReview";
import KidBoat from "./KidBoat";
import KidSkills from "./KidSkills";
import { Pending } from "./ui";
import { useLoad, type Loaded } from "./useLoad";

interface KidProgressProps {
  api: ParentApi;
  kid: ParentKid;
  /** The rounds they have approved, for a function that knows no boat. */
  past: Loaded<{ rounds: RoundSummary[] }>;
  onChanged: () => Promise<void>;
}

/** How a child is doing: their boat, or the list of skills there was before. */
export default function KidProgress({
  api,
  kid,
  past,
  onChanged,
}: KidProgressProps) {
  const { value, failure, again } = useLoad(
    useCallback(() => api.boat(kid.id), [api, kid.id])
  );
  // What they work on is what the child is shown next.
  const changed = useCallback(async () => {
    await Promise.all([onChanged(), again()]);
  }, [onChanged, again]);
  if (value) {
    return <KidBoat api={api} kid={kid} boat={value} onChanged={changed} />;
  }
  if (failure?.why !== "not_found") {
    return <Pending failure={failure} onAgain={() => void again()} />;
  }
  return past.value ? (
    <KidSkills
      api={api}
      kid={kid}
      history={skillHistory(past.value.rounds, kid.id)}
      onChanged={onChanged}
    />
  ) : (
    <Pending failure={past.failure} onAgain={past.again} />
  );
}
