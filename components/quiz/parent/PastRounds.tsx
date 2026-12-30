"use client";

import { useCallback } from "react";
import type { ParentKid } from "@/lib/quiz/api";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import { SOFT } from "./look";
import RoundList from "./RoundList";
import { Heading, Pending } from "./ui";
import { useLoad } from "./useLoad";

interface PastRoundsProps {
  api: ParentApi;
  kids: ParentKid[];
  onOpen: (roundId: string) => void;
}

export default function PastRounds({ api, kids, onOpen }: PastRoundsProps) {
  const { value, failure, again } = useLoad(
    useCallback(() => api.rounds("approved"), [api])
  );
  if (!value) return <Pending failure={failure} onAgain={again} />;
  return (
    <section className="space-y-2.5">
      <Heading>Past rounds</Heading>
      {value.rounds.length === 0 ? (
        <p className={SOFT}>The rounds you approve are kept here.</p>
      ) : (
        <RoundList
          api={api}
          rounds={value.rounds}
          kids={kids}
          onOpen={onOpen}
          onChanged={again}
        />
      )}
      {value.rounds.length >= 100 && (
        <p className={SOFT}>These are the last 100.</p>
      )}
    </section>
  );
}
