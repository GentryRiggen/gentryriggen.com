"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ParentKid, RoundSummary } from "@/lib/quiz/api";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import {
  CONCERN_WORDS,
  saidWords,
  whenWords,
} from "@/lib/quiz/client/parentWords";
import { NextIcon } from "../icons";
import { READING } from "../look";
import { NAME, WORRY } from "./look";
import { KidDot, Pending } from "./ui";
import { useLoad } from "./useLoad";

interface WorryCardProps {
  api: ParentApi;
  round: RoundSummary;
  kid: ParentKid | undefined;
  onOpen: (roundId: string, questionId: string) => void;
}

/**
 * What a grown-up should see in one round, finished or not: their words, right
 * on the front page. It is heard and marked as looked at in its question, where
 * what they were asked is too.
 */
export default function WorryCard({ api, round, kid, onOpen }: WorryCardProps) {
  const { value, failure, again } = useLoad(
    useCallback(() => api.round(round.id), [api, round.id])
  );
  // The list was asked for again, so there may be another in this round.
  const listed = useRef(round);
  useEffect(() => {
    if (listed.current === round) return;
    listed.current = round;
    void again();
  }, [again, round]);
  const [now] = useState(Date.now);
  if (!value) return <Pending failure={failure} onAgain={again} />;
  const { answers, seenFlags, status } = value.round;
  const isPlaying = status === "open" || status === "redo";
  return (
    <>
      {answers
        .filter(({ id, concern }) => concern && !seenFlags.includes(id))
        .map((answer) => (
          <button
            key={answer.id}
            type="button"
            onClick={() => onOpen(round.id, answer.questionId)}
            className={`flex w-full touch-manipulation items-start gap-3.5 rounded-2xl p-4 text-left focus-visible:outline-3 ${WORRY}`}
          >
            {kid && <KidDot name={kid.name} color={kid.color} />}
            <span className="min-w-0 flex-1">
              <span className={`${NAME} block text-sm`}>
                {kid?.name ?? "A child"}, {whenWords(answer.at, now)}
                {isPlaying && ", in a round that isn’t finished"}
              </span>
              <span className="mt-0.5 block text-lg leading-tight font-bold">
                {CONCERN_WORDS[answer.concern!].title}
              </span>
              <span
                className={`${READING} mt-1.5 line-clamp-4 text-lg leading-snug break-words`}
              >
                <bdi>{saidWords(answer)}</bdi>
              </span>
            </span>
            <NextIcon className="mt-2 size-5 shrink-0" />
          </button>
        ))}
    </>
  );
}
