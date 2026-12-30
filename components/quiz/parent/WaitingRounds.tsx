"use client";

import { useCallback, useEffect, useState } from "react";
import type { ParentKid, RoundSummary } from "@/lib/quiz/api";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import Dunno from "../Dunno";
import { SIDE_BUTTON, SOFT, TEXT_BUTTON } from "./look";
import RoundList from "./RoundList";
import type { Tab } from "./usePlace";
import { Heading, Pending, Trouble } from "./ui";
import { useLoad } from "./useLoad";
import Worries from "./Worries";

interface WaitingRoundsProps {
  api: ParentApi;
  kids: ParentKid[];
  onOpen: (roundId: string) => void;
  onTab: (tab: Tab) => void;
}

/** What there is now, with everything that was here still in its place. */
const inPlace = (were: RoundSummary[], now: RoundSummary[]) => [
  ...were.map((round) => now.find(({ id }) => id === round.id) ?? round),
  ...now.filter((round) => were.every(({ id }) => id !== round.id)),
];

/**
 * The front page: what a grown-up should see, then what waits for a yes, and
 * last what is still being played.
 */
export default function WaitingRounds({
  api,
  kids,
  onOpen,
  onTab,
}: WaitingRoundsProps) {
  const waiting = useLoad(useCallback(() => api.rounds("waiting"), [api]));
  const worries = useLoad(useCallback(() => api.rounds("needs_look"), [api]));
  const playing = useLoad(useCallback(() => api.rounds("open"), [api]));
  const sentBack = useLoad(useCallback(() => api.rounds("redo"), [api]));
  const { again: waitingAgain } = waiting;
  const { again: worriesAgain } = worries;
  const { again: playingAgain } = playing;
  const { again: sentBackAgain } = sentBack;
  const again = useCallback(() => {
    void waitingAgain();
    void worriesAgain();
    void playingAgain();
    void sentBackAgain();
  }, [waitingAgain, worriesAgain, playingAgain, sentBackAgain]);

  // All looked at, a round leaves the function's list, but not the page.
  const [toLookAt, setToLookAt] = useState<RoundSummary[]>([]);
  const [listed, setListed] = useState<RoundSummary[] | null>(null);
  const latest = worries.value?.rounds ?? null;
  if (latest && latest !== listed) {
    setListed(latest);
    setToLookAt(inPlace(toLookAt, latest));
  }

  useEffect(() => {
    // Opened again later in the evening: there may be another.
    const back = () => {
      if (document.visibilityState === "visible") again();
    };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [again]);

  const failure =
    waiting.failure ?? worries.failure ?? playing.failure ?? sentBack.failure;
  if (!waiting.value || !worries.value) {
    return <Pending failure={failure} onAgain={again} />;
  }
  const { rounds } = waiting.value;
  const unfinished: [string, RoundSummary[]][] = [
    ["Playing now", playing.value?.rounds ?? []],
    ["Sent back", sentBack.value?.rounds ?? []],
  ];

  return (
    <div className="space-y-8">
      {failure && (
        <Trouble>
          This may be out of date: no answer from Dunno just now.
        </Trouble>
      )}
      {toLookAt.length > 0 && (
        <section className="space-y-2.5" aria-label="Please look at this first">
          <Heading>Please look at this first</Heading>
          {toLookAt.map((round) => (
            <Worries
              key={round.id}
              api={api}
              round={round}
              kid={kids.find(({ id }) => id === round.kidId)}
              onOpen={onOpen}
              onSeen={again}
            />
          ))}
        </section>
      )}
      {rounds.length > 0 ? (
        <section className="space-y-2.5">
          <Heading>Waiting for you</Heading>
          <RoundList
            api={api}
            rounds={rounds}
            kids={kids}
            onOpen={onOpen}
            onChanged={again}
          />
        </section>
      ) : (
        <section className="flex flex-col items-center gap-4 py-10 text-center">
          <span className="rounded-full bg-dunno-paper p-6">
            <Dunno pose="idle" className="w-20" />
          </span>
          {kids.length === 0 ? (
            <>
              <p className="max-w-xs">
                Add a child, then pair the iPad they&rsquo;ll play on.
              </p>
              <button
                type="button"
                onClick={() => onTab("children")}
                className={SIDE_BUTTON}
              >
                Add a child
              </button>
            </>
          ) : (
            <>
              <p className={`max-w-xs ${SOFT}`}>
                No round is waiting. A finished one shows up here.
              </p>
              <button type="button" onClick={again} className={TEXT_BUTTON}>
                {waiting.isLoading ? "Looking…" : "Look again"}
              </button>
            </>
          )}
        </section>
      )}
      {unfinished.map(
        ([title, list]) =>
          list.length > 0 && (
            <section key={title} className="space-y-2.5">
              <Heading>{title}</Heading>
              <RoundList
                api={api}
                rounds={list}
                kids={kids}
                onOpen={onOpen}
                onChanged={again}
              />
            </section>
          )
      )}
    </div>
  );
}
