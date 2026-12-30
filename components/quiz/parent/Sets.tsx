"use client";

import { useCallback, useState } from "react";
import type { ParentKid } from "@/lib/quiz/api";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import { heldBack, namesFor } from "@/lib/quiz/client/parentSets";
import { failureWords, plural } from "@/lib/quiz/client/parentWords";
import type { ParentSet } from "@/lib/quiz/sets";
import { NextIcon } from "../icons";
import {
  CARD,
  LINE,
  MAIN_BUTTON,
  NAME,
  NEEDS,
  PILL,
  SIDE_BUTTON,
  SOFT,
} from "./look";
import MakeSet from "./MakeSet";
import { ErrorLine, Heading, Pending } from "./ui";
import { useAct } from "./useAct";
import { useBack } from "./useBack";
import { useLoad } from "./useLoad";
import type { Making, SetWork } from "./useSetWork";

interface SetsProps {
  api: ParentApi;
  kids: ParentKid[];
  work: SetWork;
  onMake: (wish: Making["wish"]) => void;
  onOwn: (kidId: string) => void;
  onOpen: (id: string) => void;
  onChildren: () => void;
}

/** What they want a child to know: asking for it, and all there are. */
export default function Sets({
  api,
  work,
  onMake,
  onOwn,
  onOpen,
  onChildren,
  ...props
}: SetsProps) {
  const kids = props.kids.filter(({ isDeleting }) => !isDeleting);
  const { value, failure, again } = useLoad(
    useCallback(() => api.sets(), [api])
  );
  useBack(again);
  if (kids.length === 0) {
    return (
      <section className="space-y-3">
        <Heading>Sets</Heading>
        <p>Add a child first. Then you can make questions for them.</p>
        <button type="button" onClick={onChildren} className={MAIN_BUTTON}>
          Add a child
        </button>
      </section>
    );
  }
  // The page is there a little before the function it goes with.
  if (!value && failure?.why === "not_found") {
    return (
      <section className="space-y-3">
        <Heading>Sets</Heading>
        <p>
          Soon you can have questions made about anything you like. Dunno is
          still being updated for it: try again in a few minutes.
        </p>
        <button type="button" onClick={again} className={SIDE_BUTTON}>
          Try again
        </button>
      </section>
    );
  }
  if (!value) return <Pending failure={failure} onAgain={again} />;
  const { sets } = value;
  return (
    <div className="grid grid-cols-1 items-start gap-9 lg:grid-cols-2">
      <section className="space-y-3">
        <Heading>Make a set</Heading>
        <MakeSet
          // Afresh with what was asked for, when it didn't come.
          key={work.making?.said ? "said" : "new"}
          kids={kids}
          making={work.making}
          isFirst={sets.length === 0}
          onMake={onMake}
          onOwn={onOwn}
        />
      </section>
      {sets.length > 0 && (
        <section className="space-y-3">
          <Heading>Your sets</Heading>
          <ul className={CARD}>
            {sets.map((set) => (
              <li key={set.id} className={`border-b last:border-b-0 ${LINE}`}>
                {set.isDeleting ? (
                  <HalfDeleted api={api} set={set} onGone={again} />
                ) : (
                  <SetRow set={set} kids={kids} onOpen={() => onOpen(set.id)} />
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function SetRow({
  set,
  kids,
  onOpen,
}: {
  set: ParentSet;
  kids: ParentKid[];
  onOpen: () => void;
}) {
  const { title, status, questions, kidIds } = set;
  const held = heldBack(set).length;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full touch-manipulation items-center gap-3.5 rounded-2xl px-4 py-4 text-left focus-visible:outline-3"
    >
      <span className="min-w-0 flex-1">
        <span className={`${NAME} block text-lg leading-tight font-bold`}>
          {title}
        </span>
        <span className={`${NAME} mt-0.5 block text-sm ${SOFT}`}>
          {plural(questions.length, "question")}
          {status === "given" && `, for ${namesFor(kids, kidIds)}`}
        </span>
        {status === "draft" && (
          <span className={`mt-2 ${PILL} ${NEEDS}`}>
            For you to check. Nobody has it yet
          </span>
        )}
        {held > 0 && (
          <span className={`mt-2 ${PILL} ${NEEDS}`}>
            {plural(held, "question")} to check. Not asked until then
          </span>
        )}
      </span>
      <NextIcon className={`size-5 shrink-0 ${SOFT}`} />
    </button>
  );
}

/** Deleting it was cut short: it is in nobody's rounds, and can be finished. */
function HalfDeleted({
  api,
  set,
  onGone,
}: {
  api: ParentApi;
  set: ParentSet;
  onGone: () => void;
}) {
  const { act, isBusy } = useAct();
  const [trouble, setTrouble] = useState<string | null>(null);
  return (
    <div className="space-y-2 px-4 py-3">
      <p className={NAME}>
        <span className="font-semibold">{set.title}</span> isn&rsquo;t quite
        deleted.
      </p>
      {trouble && <ErrorLine>{trouble}</ErrorLine>}
      <button
        type="button"
        disabled={isBusy}
        onClick={async () => {
          const reply = await act(() => api.deleteSet(set.id));
          if (reply?.ok) onGone();
          else if (reply) setTrouble(failureWords(reply));
        }}
        className={SIDE_BUTTON}
      >
        {isBusy ? "Deleting…" : "Finish deleting it"}
      </button>
    </div>
  );
}
