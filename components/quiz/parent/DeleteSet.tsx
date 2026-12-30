"use client";

import { useEffect, useRef, useState } from "react";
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

/** Asked twice, as there is no getting it back. */
export default function DeleteSet({
  who,
  isBusy,
  trouble,
  onDelete,
}: {
  /** Who has it now. null: nobody. */
  who: string | null;
  isBusy: boolean;
  trouble: string | null;
  onDelete: () => void;
}) {
  const [isSure, setIsSure] = useState(false);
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
        Delete this set
      </button>
    );
  }
  return (
    <div className={`space-y-3 border-t pt-4 ${LINE}`}>
      <p ref={question} tabIndex={-1} className={`${NAME} outline-none`}>
        <span className="font-semibold">Delete this set for good?</span>
        {who &&
          ` ${who} won’t get it any more. Rounds they have played with it stay.`}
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
          onClick={() => !isStray() && onDelete()}
          className={DANGER_BUTTON}
        >
          {isBusy ? "Deleting…" : "Delete it"}
        </button>
      </div>
    </div>
  );
}
