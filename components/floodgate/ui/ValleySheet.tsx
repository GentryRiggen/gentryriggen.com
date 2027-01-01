"use client";

import { useState } from "react";
import { TOWNS } from "@/lib/floodgate/towns";
import { CLUES } from "@/lib/floodgate/clues";
import { placeName } from "@/lib/floodgate/placeNames";
import type { FindId, Goal, ValleyId } from "@/lib/floodgate/types";
import { VALLEYS } from "@/lib/floodgate/valleys";
import { captionOf } from "@/lib/floodgate/voice/lines";
import { findWords } from "./findWords";
import { FindIcon, FOCUS, GoalIcon, Press, PRESS } from "./hud/kit";
import Picture from "./Picture";
import { findPicture } from "./pictures";
import Sheet from "./Sheet";
import TownPart from "./TownPart";
import type { TownView } from "./views";

interface ValleySheetProps {
  valley: ValleyId;
  goals: readonly { readonly goal: Goal; readonly part: number }[];
  finds: readonly { readonly id: FindId; readonly isFound: boolean }[];
  /** None in a dare. */
  town: TownView | null;
  onOtherWish: () => void;
  /** The camera goes to it. */
  onLook: (goal: Goal) => void;
  onSay: (id: FindId) => void;
  onPutBack: () => void;
  onChangeValley: () => void;
  onClose: () => void;
}

/** Everything else about this valley, in one place. */
export default function ValleySheet({
  valley,
  goals,
  finds,
  town,
  onOtherWish,
  onLook,
  onSay,
  onPutBack,
  onChangeValley,
  onClose,
}: ValleySheetProps) {
  const [isAsking, setIsAsking] = useState(false);
  return (
    <Sheet
      title={VALLEYS[valley].name}
      testId="valley-page"
      onClose={onClose}
      foot={
        isAsking ? (
          <div className="fg-fade flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <p className="px-3 text-lg leading-tight font-semibold">
              Every ditch and dam goes. The town and what you found stay.
            </p>
            <Press
              tone="loud"
              testId="put-back-yes"
              isFirst
              onClick={onPutBack}
            >
              Put it back
            </Press>
            <Press testId="put-back-no" onClick={() => setIsAsking(false)}>
              Keep it
            </Press>
          </div>
        ) : (
          <>
            <Press testId="put-back" onClick={() => setIsAsking(true)}>
              Put it back
            </Press>
            <Press testId="change-valley" onClick={onChangeValley}>
              Change valley
            </Press>
          </>
        )
      }
    >
      {town && <TownPart town={town} onOtherWish={onOtherWish} />}
      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-x-14 gap-y-3 min-[560px]:grid-cols-2 sm:gap-y-6 short:gap-x-6">
        <section aria-label="Places">
          <ul>
            {goals.map(({ goal, part }) => {
              const isAwake = part >= 1;
              return (
                <li
                  key={goal.id}
                  className="border-t border-[#f4eee0]/15 first:border-t-0"
                >
                  <button
                    type="button"
                    data-testid={`place-${goal.id}`}
                    data-awake={isAwake}
                    onClick={() => onLook(goal)}
                    className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-lg px-1 py-1 text-left sm:min-h-16 sm:gap-4 sm:px-2 short:min-h-11 short:gap-3 short:px-1 short:py-0.5 ${PRESS} ${FOCUS}`}
                  >
                    <GoalIcon
                      drawn={goal.drawn}
                      className={`size-7 shrink-0 sm:size-9 short:size-6 ${isAwake ? "text-[#7cc4dc]" : "text-[#f4eee0]/60"}`}
                    />
                    <span className="min-w-0">
                      <span className="block text-lg leading-tight font-bold sm:text-xl short:text-base">
                        {placeName(valley, goal)}
                      </span>
                      <span className="block text-sm leading-tight font-semibold text-[#f4eee0]/75 sm:text-base short:text-sm">
                        {isAwake
                          ? (TOWNS[valley].goals[goal.id]?.brings ?? "Awake")
                          : captionOf(`wants-${valley}-${goal.id}`)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
        <section aria-label="Buried here">
          <ul className="flex h-full flex-col justify-around gap-2 sm:gap-4 short:gap-2">
            {finds.map(({ id, isFound }) => {
              if (!isFound)
                return (
                  <li
                    key={id}
                    data-testid={`find-${id}`}
                    data-found="false"
                    className="flex items-center gap-4"
                  >
                    <Shadow id={id} />
                    <span className="min-w-0 text-base leading-snug font-semibold sm:text-lg short:text-base">
                      <span className="sr-only">Still buried. </span>
                      {CLUES[id]}
                    </span>
                  </li>
                );
              const { name, line } = findWords(id);
              return (
                <li key={id} data-testid={`find-${id}`} data-found="true">
                  <button
                    type="button"
                    onClick={() => onSay(id)}
                    className={`flex w-full cursor-pointer items-center gap-4 rounded-xl text-left ${PRESS} ${FOCUS}`}
                  >
                    <Picture
                      src={findPicture(id)}
                      className="aspect-[4/3] w-20 shrink-0 rounded-xl sm:w-28 short:w-20"
                    >
                      <Shadow id={id} />
                    </Picture>
                    <span className="min-w-0">
                      <span className="block text-lg leading-tight font-bold sm:text-xl short:text-base">
                        {name}
                      </span>
                      <span className="block text-sm leading-tight font-semibold text-[#f4eee0]/75 sm:text-base short:text-sm">
                        {line}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </Sheet>
  );
}

/** The shape of it, dark in the dark. */
function Shadow({ id }: { id: FindId }) {
  return (
    <span className="grid aspect-[4/3] w-20 shrink-0 place-items-center rounded-xl bg-[#f4eee0]/[.06] text-[#f4eee0]/40 sm:w-28 short:w-20">
      <FindIcon id={id} className="size-10 sm:size-14 short:size-10" />
    </span>
  );
}
