"use client";

import { useState } from "react";
import { FIND_IDS, VALLEY_IDS, type FindId } from "@/lib/floodgate/types";
import { VALLEYS } from "@/lib/floodgate/valleys";
import { findWords } from "./findWords";
import { DISPLAY, FindIcon, FOCUS, PRESS } from "./hud/kit";
import Picture from "./Picture";
import { findPicture } from "./pictures";
import Sheet from "./Sheet";

interface FindsProps {
  found: readonly FindId[];
  onSay: (id: FindId) => void;
  onClose: () => void;
}

/** Everything buried in the four valleys. A tap has it told again. */
export default function Finds({ found, onSay, onClose }: FindsProps) {
  const [told, setTold] = useState<FindId | null>(null);
  return (
    <Sheet
      title="Finds"
      testId="finds-page"
      onClose={onClose}
      detail={
        <span className="text-base leading-none font-semibold text-[#f4eee0]/75 sm:text-lg short:text-base">
          {found.length} of {FIND_IDS.length} dug up
        </span>
      }
      foot={
        <p
          aria-live="polite"
          className="min-h-11 max-w-2xl text-center text-base leading-snug font-semibold text-balance sm:min-h-16 sm:text-xl short:min-h-6 short:text-base"
        >
          {told && findWords(told).line}
        </p>
      }
    >
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-x-12 gap-y-3 min-[560px]:grid-cols-2 sm:gap-y-9 short:max-w-3xl short:gap-x-8 short:gap-y-2">
        {VALLEY_IDS.map((valley) => (
          <section key={valley} aria-label={VALLEYS[valley].name}>
            <h3
              className={`${DISPLAY} pb-1.5 text-lg text-[#f4eee0]/75 sm:pb-2.5 sm:text-2xl short:pb-1.5 short:text-base`}
            >
              {VALLEYS[valley].name}
            </h3>
            <ul className="grid grid-cols-3 gap-x-3">
              {VALLEYS[valley].finds.map(({ id }) => (
                <Cell
                  key={id}
                  id={id}
                  isFound={found.includes(id)}
                  isTold={told === id}
                  onTap={() => {
                    setTold(id);
                    onSay(id);
                  }}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Sheet>
  );
}

interface CellProps {
  id: FindId;
  isFound: boolean;
  isTold: boolean;
  onTap: () => void;
}

const FRAME =
  "relative grid aspect-[16/9] w-full place-items-center overflow-hidden rounded-xl sm:aspect-[4/3] short:aspect-[16/9]";

function Cell({ id, isFound, isTold, onTap }: CellProps) {
  if (!isFound)
    return (
      <li data-testid={`find-${id}`} data-found="false">
        <span className="sr-only">Still buried</span>
        <span className={`${FRAME} bg-[#f4eee0]/[.06] text-[#f4eee0]/30`}>
          <FindIcon
            id={id}
            className="h-3/4 max-w-16 sm:h-auto sm:w-[45%] short:h-3/4 short:w-auto"
          />
        </span>
      </li>
    );
  return (
    <li data-testid={`find-${id}`} data-found="true">
      <button
        type="button"
        onClick={onTap}
        className={`block w-full cursor-pointer rounded-xl text-center ${PRESS} ${FOCUS}`}
      >
        <Picture src={findPicture(id)} className={FRAME}>
          <FindIcon
            id={id}
            className="h-3/4 max-w-16 sm:h-auto sm:w-[45%] short:h-3/4 short:w-auto"
          />
        </Picture>
        <span
          className={`mt-0.5 block text-sm leading-tight font-semibold sm:mt-1.5 sm:text-base short:mt-0.5 short:text-sm ${isTold ? "text-[#d9ab52]" : ""}`}
        >
          {findWords(id).name}
        </span>
      </button>
    </li>
  );
}
