"use client";

import { useState } from "react";
import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import type { Review } from "@/lib/quiz/api";
import { plural } from "@/lib/quiz/client/parentWords";
import { LINE, MAIN_BUTTON, NAME, SIDE_BUTTON, TEXT_BUTTON } from "./look";
import { isStray, swap } from "./stray";
import { ErrorLine } from "./ui";

interface ReviewBarProps {
  name: string;
  /** For "Have another go". null: not picking. */
  picked: readonly string[] | null;
  /** How many questions still need them. */
  left: number;
  trouble: string | null;
  isBusy: boolean;
  /** Goes to the next one that needs them. */
  onNext: () => void;
  onPicking: (isPicking: boolean) => void;
  onSend: (then: Review["then"]) => void;
}

/** What to do with the round, always in reach. */
export default function ReviewBar({
  name,
  picked,
  left,
  trouble,
  isBusy,
  onNext,
  onPicking,
  onSend,
}: ReviewBarProps) {
  const [isSure, setIsSure] = useState(false);
  const send = (then: Review["then"]) => {
    if (isStray()) return;
    onSend(then);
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
          Yes, approve
        </button>
      </>
    );
  } else {
    buttons = (
      <>
        {left > 0 ? (
          <button type="button" onClick={onNext} className={MAIN_BUTTON}>
            {left === 1 ? "1 still needs you" : `${left} still need you`}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => swap(() => setIsSure(true))}
            className={MAIN_BUTTON}
          >
            Approve
          </button>
        )}
        <button
          type="button"
          onClick={() => swap(() => onPicking(true))}
          className={SIDE_BUTTON}
        >
          Have another go
        </button>
      </>
    );
  }

  return (
    <div
      className={`sticky bottom-0 -mx-4 border-t bg-[#eef6f2] pt-3 dark:bg-[#0d1b21] ${LINE} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="mx-auto max-w-2xl space-y-2.5">
        {trouble && <ErrorLine>{trouble}</ErrorLine>}
        {isSure && left === 0 && !picked && !isBusy && (
          <p className={`${NAME} font-semibold`}>
            Approve {name}&rsquo;s round? You can&rsquo;t change it after that.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">{buttons}</div>
      </div>
    </div>
  );
}
