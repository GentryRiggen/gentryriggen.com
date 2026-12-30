"use client";

import { useCallback, useState } from "react";
import type { Note } from "@/lib/quiz/api";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import {
  failureWords,
  NOTE_KIND_WORDS,
  whenWords,
} from "@/lib/quiz/client/parentWords";
import HANDLED from "@/lib/quiz/handledNotes.json";
import type { TryQuestion } from "@/lib/quiz/client/parentSets";
import { shown } from "../look";
import { CARD, LINE, SETTLED, SOFT, TEXT_BUTTON } from "./look";
import { ErrorLine, Fold, Heading, Pending } from "./ui";
import { useAct } from "./useAct";
import { useLoad } from "./useLoad";

/**
 * What was done about a note, by its id. It is in the code, as that is where it
 * was mended: general words only, because everybody can read them there.
 */
const handled = HANDLED as Record<string, string | undefined>;

/** Everything they said should be better, and what came of it. */
export default function Notes({
  api,
  questions,
}: {
  api: ParentApi;
  questions: TryQuestion[];
}) {
  const { value, failure, again } = useLoad(
    useCallback(() => api.notes(), [api])
  );
  const { act, isBusy } = useAct();
  const [trouble, setTrouble] = useState<string | null>(null);
  if (!value) {
    return (
      <section className="space-y-3">
        <Heading>Your notes</Heading>
        <Pending failure={failure} onAgain={again} />
      </section>
    );
  }
  const waiting = value.notes.filter(({ id }) => !handled[id]);
  const past = value.notes.filter(({ id }) => handled[id]);

  const list = (notes: Note[]) => (
    <ul className={CARD}>
      {notes.map((note) => {
        const { id, text, kind, at, about, hasClip } = note;
        const question = questions.find((one) => one.id === about.questionId);
        const facts = [
          kind && NOTE_KIND_WORDS[kind],
          whenWords(at, Date.now()),
          hasClip && "with a recording",
        ].filter(Boolean);
        return (
          <li
            key={id}
            className={`space-y-1 border-b px-4 pt-3 pb-1 last:border-b-0 ${LINE}`}
          >
            <p className="break-words whitespace-pre-wrap">
              <bdi>{text}</bdi>
            </p>
            {question && (
              <p className={`line-clamp-1 text-[0.95rem] ${SOFT}`}>
                At: {shown(about.say ?? question.say)}
              </p>
            )}
            {handled[id] && (
              <p className={`rounded-xl px-3 py-2 text-[0.95rem] ${SETTLED}`}>
                {handled[id]}
              </p>
            )}
            <div
              className={`flex items-center justify-between gap-3 text-sm ${SOFT}`}
            >
              <span>{facts.join(", ")}</span>
              <button
                type="button"
                disabled={isBusy}
                onClick={async () => {
                  const reply = await act(() => api.deleteNote(id));
                  if (!reply) return;
                  setTrouble(reply.ok ? null : failureWords(reply));
                  if (reply.ok) await again();
                }}
                className={TEXT_BUTTON}
              >
                Delete
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );

  return (
    <section className="space-y-3">
      <Heading>Your notes</Heading>
      {trouble && <ErrorLine>{trouble}</ErrorLine>}
      {waiting.length > 0 ? (
        list(waiting)
      ) : (
        <p className={SOFT}>
          {past.length > 0
            ? "Everything you wrote has been seen to."
            : "None yet. Write one while you play, from the tab at the edge."}
        </p>
      )}
      {past.length > 0 && (
        <Fold head={<span className="font-semibold">Seen to</span>}>
          {list(past)}
        </Fold>
      )}
    </section>
  );
}
