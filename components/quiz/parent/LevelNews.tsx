"use client";

import { useState } from "react";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import {
  changedSinceWords,
  moveWords,
  undoneWords,
  whyWords,
  type Moved,
} from "@/lib/quiz/client/parentLevels";
import { failureWords, SKILL_NAMES } from "@/lib/quiz/client/parentWords";
import { CARD, LINE, NAME, SOFT, TEXT_BUTTON } from "./look";
import { ErrorLine } from "./ui";
import { useAct } from "./useAct";

interface LevelNewsProps {
  api: ParentApi;
  moved: Moved[];
  /** The children, afresh, and what to say about it. */
  onDone: (said: string) => Promise<void>;
}

const FIRST_FEW = 4;

/** What moved by itself, up and down alike, each with a way back. */
export default function LevelNews({ api, moved, onDone }: LevelNewsProps) {
  const [isAll, setIsAll] = useState(false);
  const shown = isAll ? moved : moved.slice(0, FIRST_FEW);
  return (
    <>
      <ul className={`${CARD} px-4`}>
        {shown.map((one) => (
          <Line
            key={`${one.kid.id} ${one.move.skill}`}
            api={api}
            one={one}
            onDone={onDone}
          />
        ))}
      </ul>
      {shown.length < moved.length && (
        <button
          type="button"
          onClick={() => setIsAll(true)}
          className={TEXT_BUTTON}
        >
          Show {moved.length - shown.length} more
        </button>
      )}
      <p className={`text-sm ${SOFT}`}>
        These moved by themselves. If you undo one, your choice stays, and the
        counting starts again.
      </p>
    </>
  );
}

function Line({
  api,
  one,
  onDone,
}: {
  api: ParentApi;
  one: Moved;
  onDone: LevelNewsProps["onDone"];
}) {
  const { act, isBusy } = useAct();
  const [trouble, setTrouble] = useState<string | null>(null);
  const { kid, move } = one;
  const { skill } = move;
  const undo = () =>
    act(async () => {
      const reply = await api.undo(kid.id, move);
      if (reply.ok) await onDone(undoneWords(one));
      else if (reply.why === "level_changed") {
        const now = await api.kids();
        const theirs = now.ok && now.value.kids.find(({ id }) => id === kid.id);
        await onDone(
          changedSinceWords(one, theirs ? theirs.levels[skill] : undefined)
        );
      } else setTrouble(failureWords(reply));
      return reply;
    });
  return (
    <li className={`border-b py-2.5 last:border-b-0 ${LINE}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0">
          <span className={`${NAME} block text-sm leading-snug ${SOFT}`}>
            {kid.name}
          </span>
          <span className="block leading-snug font-semibold">
            {moveWords(move)}
          </span>
          <span className={`block text-[0.95rem] leading-snug ${SOFT}`}>
            {whyWords(move)}
          </span>
        </p>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void undo()}
          aria-label={`Undo ${SKILL_NAMES[skill].name} for ${kid.name}`}
          className={`${TEXT_BUTTON} shrink-0`}
        >
          {isBusy ? "Undoing…" : "Undo"}
        </button>
      </div>
      {trouble && <ErrorLine>{trouble}</ErrorLine>}
    </li>
  );
}
