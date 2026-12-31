"use client";

import { useState } from "react";
import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import type { ParentRound, Review } from "@/lib/quiz/api";
import { canCheer, cleanCheer } from "@/lib/quiz/client/parentToday";
import type { Choices } from "@/lib/quiz/client/parentReview";
import { plural } from "@/lib/quiz/client/parentWords";
import {
  BLEED,
  LINE,
  MAIN_BUTTON,
  NAME,
  SIDE_BUTTON,
  TEXT_BUTTON,
} from "./look";
import CheerFields from "./CheerFields";
import { MarkWords } from "./Mark";
import { isStray, swap } from "./stray";
import { ErrorLine } from "./ui";

interface ReviewBarProps {
  round: ParentRound;
  choices: Choices;
  name: string;
  /** For "Send some back". null: not picking. */
  picked: readonly string[] | null;
  /** How many questions still need them. */
  left: number;
  /** What the way to another of them is called. null: there is no other. */
  next: string | null;
  /** One question has the screen to itself. */
  isAlone: boolean;
  trouble: string | null;
  isBusy: boolean;
  /** Goes to the next one that needs them. */
  onNext: () => void;
  onPicking: (isPicking: boolean) => void;
  onSend: (then: Review["then"]) => void;
}

/** What to do with the round, always in reach. */
export default function ReviewBar({
  round,
  choices,
  name,
  picked,
  left,
  next,
  isAlone,
  trouble,
  isBusy,
  onNext,
  onPicking,
  onSend,
}: ReviewBarProps) {
  const [isSure, setIsSure] = useState(false);
  const [note, setNote] = useState("");
  /** With something to have again it is offered, and not asked. */
  const [isNoting, setIsNoting] = useState(false);
  const cheer = cleanCheer(note);
  const send = (then: Review["then"]) => {
    if (isStray()) return;
    onSend({ ...then, ...(cheer && { cheer }) });
    // Refused, it is back to the round, where what is wrong can be seen.
    if ("approve" in then) setIsSure(false);
  };

  let buttons;
  if (picked) {
    buttons = (
      <>
        <button
          type="button"
          disabled={isBusy || picked.length === 0}
          onClick={() => send({ redo: [...picked] })}
          className={MAIN_BUTTON}
        >
          {isBusy
            ? "Sending…"
            : picked.length === 0
              ? "Pick at least one"
              : `Send back ${plural(picked.length, "question")}`}
        </button>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => swap(() => onPicking(false))}
          className={TEXT_BUTTON}
        >
          Cancel
        </button>
        {canCheer(round) && !isNoting && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => swap(() => setIsNoting(true))}
            className={TEXT_BUTTON}
          >
            Add a note
          </button>
        )}
      </>
    );
  } else if (isBusy) {
    buttons = (
      <button type="button" disabled className={MAIN_BUTTON}>
        Approving…
      </button>
    );
  } else if (isSure && left === 0) {
    // "Go back" is where Approve was, so a double tap never says yes.
    buttons = (
      <>
        <button
          type="button"
          onClick={() => swap(() => setIsSure(false))}
          className={SIDE_BUTTON}
        >
          Go back
        </button>
        <button
          type="button"
          onClick={() => send({ approve: true })}
          className={MAIN_BUTTON}
        >
          {!canCheer(round)
            ? "Yes, approve"
            : cheer
              ? "Approve and send it"
              : "Just approve"}
        </button>
      </>
    );
  } else {
    buttons = (
      <>
        {left > 0 ? (
          next ? (
            <button type="button" onClick={onNext} className={MAIN_BUTTON}>
              {next}
            </button>
          ) : (
            <p className="flex min-h-11 items-center font-semibold">
              Only this one still needs you
            </p>
          )
        ) : (
          <button
            type="button"
            onClick={() => swap(() => setIsSure(true))}
            className={MAIN_BUTTON}
          >
            Approve
          </button>
        )}
        {!isAlone && (
          <button
            type="button"
            onClick={() => swap(() => onPicking(true))}
            className={`${TEXT_BUTTON} px-2`}
          >
            Send some back
          </button>
        )}
      </>
    );
  }

  return (
    <div
      className={`sticky bottom-0 ${BLEED} border-t bg-[#f2f5f9] pt-3 dark:bg-[#0d131c] ${LINE} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="space-y-2.5">
        {trouble && <ErrorLine>{trouble}</ErrorLine>}
        {isSure && left === 0 && !picked && !isBusy && (
          <div className="space-y-1">
            <p className={`${NAME} font-semibold`}>
              Approve {name}&rsquo;s round? You can&rsquo;t change it after
              that.
            </p>
            <p className="text-[0.95rem]">
              <MarkWords round={round} choices={choices} />
            </p>
          </div>
        )}
        {canCheer(round) &&
          (picked ? isNoting : isSure && left === 0 && !isBusy) && (
            <CheerFields
              name={name}
              value={note}
              isBusy={isBusy}
              onChange={setNote}
            />
          )}
        <div className="flex flex-wrap items-center gap-3">{buttons}</div>
      </div>
    </div>
  );
}
