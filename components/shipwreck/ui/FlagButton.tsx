"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "zustand";
import { drawFlag } from "@/components/shipwreck/scene/revenge/flagArt";
import {
  FLAG_IDS,
  FLAG_NAMES,
  flagStore,
  flyFlag,
  type FlagId,
} from "@/lib/shipwreck/pirates/flags";
import { FOCUS, PANEL, ROUND } from "./styles";

/** One of her flags, drawn small. */
function FlagPicture({ id, className }: { id: FlagId; className: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (g) drawFlag(g, 132, 88, id);
  }, [id]);
  return (
    <canvas
      ref={ref}
      width={132}
      height={88}
      aria-hidden="true"
      className={className}
    />
  );
}

/** Which black flag she flies (the Queen Anne's Revenge): the one flying
 *  now, and the five of them to pick from. */
export default function FlagButton() {
  const flag = useStore(flagStore, (s) => s.flag);
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="relative short:static">
      <button
        type="button"
        data-testid="shipwreck-flag"
        aria-label={`Pick her flag: ${FLAG_NAMES[flag]} now`}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((v) => !v)}
        className={`${ROUND} short:size-12`}
      >
        <FlagPicture
          id={flag}
          className="h-7 w-[2.6rem] rounded-sm border border-white/40 short:h-6 short:w-9"
        />
      </button>
      {isOpen && (
        <div
          role="radiogroup"
          aria-label="Pick her flag"
          data-testid="shipwreck-flags"
          className={`${PANEL} pointer-events-auto absolute bottom-full left-0 z-20 mb-2 flex gap-1.5 p-2`}
        >
          {FLAG_IDS.map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={flag === id}
              aria-label={FLAG_NAMES[id]}
              data-testid={`shipwreck-flag-${id}`}
              onClick={() => {
                flyFlag(id);
                setIsOpen(false);
              }}
              className={`grid h-14 w-[3.6rem] shrink-0 touch-manipulation place-items-center rounded-lg border-2 active:scale-95 sm:h-16 sm:w-[5.4rem] ${
                flag === id ? "border-amber-300" : "border-transparent"
              } ${FOCUS}`}
            >
              <FlagPicture
                id={id}
                className="h-9 w-[3.3rem] rounded-sm sm:h-13 sm:w-[4.9rem]"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
