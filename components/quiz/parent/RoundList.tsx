"use client";

import { useState } from "react";
import type { ParentKid, RoundSummary } from "@/lib/quiz/api";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import { tally, wentWords } from "@/lib/quiz/client/parentReview";
import { failureWords, plural, whenWords } from "@/lib/quiz/client/parentWords";
import { CARD, NAME, NEEDS, SIDE_BUTTON, SOFT, WORRY } from "./look";
import { ErrorLine, KidDot } from "./ui";
import { useAct } from "./useAct";

interface RoundListProps {
  api: ParentApi;
  rounds: RoundSummary[];
  kids: ParentKid[];
  onOpen: (roundId: string) => void;
  onChanged: () => void;
}

export default function RoundList({
  api,
  rounds,
  kids,
  onOpen,
  onChanged,
}: RoundListProps) {
  const [now] = useState(Date.now);
  return (
    <ul className="space-y-2.5">
      {rounds.map((round) => {
        const kid = kids.find(({ id }) => id === round.kidId);
        const name = kid?.name ?? "A child";
        const toDecide =
          tally(round).find(({ result }) => result === "needs_parent")?.count ??
          0;
        const { concerns, toListen } = round;
        const notes = [
          ...(concerns ? [[`${concerns} to look at first`, WORRY]] : []),
          ...(toDecide ? [[`${toDecide} for you to decide`, NEEDS]] : []),
          ...(toListen ? [[`${toListen} to listen to`, NEEDS]] : []),
        ];
        if (round.isDeleting) {
          return (
            <li key={round.id} className={`${CARD} px-4 py-3`}>
              <HalfDeleted api={api} round={round} onChanged={onChanged} />
            </li>
          );
        }
        return (
          <li key={round.id}>
            <button
              type="button"
              onClick={() => onOpen(round.id)}
              className={`${CARD} flex w-full touch-manipulation items-center gap-3.5 px-4 py-3.5 text-left focus-visible:outline-3`}
            >
              {kid && <KidDot name={kid.name} color={kid.color} />}
              <span className="min-w-0 flex-1">
                <span
                  className={`${NAME} block text-lg leading-tight font-bold`}
                >
                  {name}
                </span>
                <span className={`block text-sm ${SOFT}`}>
                  {whenWords(round.sentAt ?? round.createdAt, now)}
                </span>
                <span className="mt-1 block text-[0.95rem]">
                  {wentWords(round)}
                </span>
                {notes.length > 0 && (
                  <span className="mt-1.5 flex flex-wrap gap-1.5">
                    {notes.map(([words, look]) => (
                      <span
                        key={words}
                        className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${look}`}
                      >
                        {words}
                      </span>
                    ))}
                  </span>
                )}
              </span>
              <span className={`shrink-0 font-semibold ${SOFT}`}>Open</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Deleting it was cut short, and only asking again finishes it. */
function HalfDeleted({
  api,
  round,
  onChanged,
}: {
  api: ParentApi;
  round: RoundSummary;
  onChanged: () => void;
}) {
  const { act, isBusy } = useAct();
  const [trouble, setTrouble] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <p>
        A round of {plural(round.items.length, "question")} is only half
        deleted.
      </p>
      {trouble && <ErrorLine>{trouble}</ErrorLine>}
      <button
        type="button"
        disabled={isBusy}
        onClick={async () => {
          const reply = await act(() => api.deleteRound(round.id));
          if (reply?.ok) onChanged();
          else if (reply) setTrouble(failureWords(reply));
        }}
        className={SIDE_BUTTON}
      >
        {isBusy ? "Deleting…" : "Delete the rest"}
      </button>
    </div>
  );
}
