"use client";

import { useEffect, useRef, useState } from "react";
import type { ParentRound } from "@/lib/quiz/api";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import { failureWords } from "@/lib/quiz/client/parentWords";
import {
  DANGER,
  DANGER_BUTTON,
  LINE,
  NAME,
  SIDE_BUTTON,
  TEXT_BUTTON,
} from "./look";
import { isStray, swap } from "./stray";
import { ErrorLine } from "./ui";
import { useAct } from "./useAct";

export default function DeleteRound({
  api,
  round,
  name,
  onDone,
}: {
  api: ParentApi;
  round: ParentRound;
  name: string;
  onDone: (said: string) => void;
}) {
  const [isSure, setIsSure] = useState(false);
  const [trouble, setTrouble] = useState<string | null>(null);
  const { act, isBusy } = useAct();
  const question = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (isSure) question.current?.focus();
  }, [isSure]);
  if (!isSure) {
    return (
      <button
        type="button"
        onClick={() => swap(() => setIsSure(true))}
        className={`${TEXT_BUTTON} ${DANGER}`}
      >
        Delete this round
      </button>
    );
  }
  return (
    <div className={`space-y-3 border-t pt-4 ${LINE}`}>
      <p ref={question} tabIndex={-1} className={`${NAME} outline-none`}>
        <span className="font-semibold">Delete this round for good?</span> Every
        answer in it goes, with what {name} said and the recordings. It
        can&rsquo;t be undone. Only how each question went, and when, stays on
        their boat.
      </p>
      {trouble && <ErrorLine>{trouble}</ErrorLine>}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={isBusy}
          onClick={() => swap(() => setIsSure(false))}
          className={SIDE_BUTTON}
        >
          Keep it
        </button>
        <button
          type="button"
          disabled={isBusy}
          onClick={async () => {
            if (isStray()) return;
            const reply = await act(() => api.deleteRound(round.id));
            if (reply?.ok) onDone("The round is deleted.");
            else if (reply) setTrouble(failureWords(reply));
          }}
          className={DANGER_BUTTON}
        >
          {isBusy ? "Deleting…" : "Delete it"}
        </button>
      </div>
    </div>
  );
}
