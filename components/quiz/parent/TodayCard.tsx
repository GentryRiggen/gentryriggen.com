"use client";

import { useEffect, useRef, useState } from "react";
import type { RoundSummary } from "@/lib/quiz/api";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import {
  askTonight,
  canCheer,
  checkWords,
  cleanCheer,
  putRightWords,
} from "@/lib/quiz/client/parentToday";
import { approvedWords, failureWords } from "@/lib/quiz/client/parentWords";
import { TickIcon } from "../icons";
import { READING, shown } from "../look";
import CheerFields from "./CheerFields";
import HearBest from "./HearBest";
import { LINE, LOOKED_AT, MAIN_BUTTON, NAME, SIDE_BUTTON, SOFT } from "./look";
import { isStray, swap } from "./stray";
import { ErrorLine } from "./ui";
import { useAct } from "./useAct";

interface TodayCardProps {
  api: ParentApi;
  round: RoundSummary;
  name: string;
  /** They chose something in it and haven't approved it. */
  isBegun: boolean;
  onOpen: () => void;
  /** It is over, and what to say about that. */
  onDone: (said: string) => void;
}

/**
 * Under a round's marks: their voice, something to talk about, and a yes. All a
 * grown-up needs on most evenings, without opening the round.
 */
export default function TodayCard({
  api,
  round,
  name,
  isBegun,
  onOpen,
  onDone,
}: TodayCardProps) {
  const [isApproving, setIsApproving] = useState(false);
  const [note, setNote] = useState("");
  const [trouble, setTrouble] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);
  const { act, isBusy } = useAct();
  const step = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isApproving) return;
    // The buttons come up below what was the end of the card.
    step.current?.focus({ preventScroll: true });
    step.current?.scrollIntoView?.({ block: "nearest" });
  }, [isApproving]);

  const ask = askTonight(round);
  const { best, turn } = round;
  const putRight = putRightWords(round);
  const toCheck = checkWords(round);
  const cheer = cleanCheer(note);

  const approve = async () => {
    if (turn === undefined || isStray()) return;
    setTrouble(null);
    const reply = await act(() =>
      api.review(round.id, {
        turn,
        results: {},
        seenFlags: [],
        then: { approve: true, ...(cheer && { cheer }) },
      })
    );
    if (!reply) return;
    if (reply.ok) {
      setIsSent(true);
      // Said once more, as the card is about to go.
      const tonight = ask ? ` Tonight, ask about ${shown(ask.about)}.` : "";
      onDone(approvedWords(name, cheer !== "") + tonight);
    } else if (
      ["not_waiting", "round_changed", "unsettled", "no_round"].includes(
        reply.why
      )
    ) {
      setIsApproving(false);
      onDone(
        `${name}'s round has changed since you opened this page, so nothing was sent. Here it is as it is now.`
      );
    } else setTrouble(failureWords(reply));
  };

  let action;
  if (isSent) {
    action = <p className={LOOKED_AT}>Approved</p>;
  } else if (toCheck || isBegun || turn === undefined) {
    // Something waits inside: a question, or what they chose and never sent.
    action = (
      <button type="button" onClick={onOpen} className={MAIN_BUTTON}>
        {isBegun ? "Go on with this round" : (toCheck ?? "Look through it")}
      </button>
    );
  } else if (isApproving) {
    action = (
      <div
        ref={step}
        tabIndex={-1}
        role="group"
        aria-label={`Approve ${name}’s round`}
        className="scroll-mb-6 space-y-4 outline-none"
      >
        {canCheer(round) && (
          <CheerFields
            name={name}
            value={note}
            isBusy={isBusy}
            onChange={setNote}
          />
        )}
        {trouble && <ErrorLine>{trouble}</ErrorLine>}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => swap(() => setIsApproving(false))}
            className={SIDE_BUTTON}
          >
            Go back
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void approve()}
            className={MAIN_BUTTON}
          >
            {isBusy
              ? "Approving…"
              : cheer
                ? "Approve and send it"
                : "Just approve"}
          </button>
        </div>
      </div>
    );
  } else {
    action = (
      <button
        type="button"
        onClick={() => swap(() => setIsApproving(true))}
        className={MAIN_BUTTON}
      >
        Approve
      </button>
    );
  }

  return (
    <div className={`mx-4 space-y-4 border-t pt-4 pb-4 ${LINE}`}>
      {best && <HearBest best={best} name={name} />}
      {putRight && (
        <p className="flex items-center gap-3 leading-snug font-semibold">
          <span className="flex size-11 shrink-0 items-center justify-center">
            <TickIcon className="size-6" />
          </span>
          <span className={NAME}>{shown(putRight)}</span>
        </p>
      )}
      {ask && (
        <div>
          <p className={`text-sm font-semibold ${SOFT}`}>Ask tonight about</p>
          <p className={`${READING} ${NAME} text-xl leading-snug font-bold`}>
            {shown(ask.about)}
          </p>
          <p className={`mt-0.5 text-[0.95rem] leading-snug ${SOFT}`}>
            {shown(ask.page)}
          </p>
        </div>
      )}
      {action}
    </div>
  );
}
