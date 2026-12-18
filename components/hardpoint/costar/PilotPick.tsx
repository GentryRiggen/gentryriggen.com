"use client";

import { useEffect } from "react";
import type { PilotBody } from "@/lib/hardpoint/costar/costars";
import { pickArt } from "../art/art";
import Picture from "../art/Picture";
import { FOCUS, HEADING, MUTED } from "../menu/look";
import TopExit from "../menu/TopExit";
import { DISPLAY, SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "../styles";

interface PilotPickProps {
  onPick: (body: PilotBody) => void;
  /** Not yet: back to the title. It asks again on the next Play. */
  onBack: () => void;
}

const BODIES: readonly { id: PilotBody; label: string; delay: string }[] = [
  { id: "her", label: "Her", delay: "[animation-delay:150ms]" },
  { id: "him", label: "Him", delay: "[animation-delay:270ms]" },
];

/**
 * Who climbs into the Walker (0.63.0): you, as her or as him, painted (0.74.0).
 * One tap picks and goes on. Looks only: the Hangar changes it any time.
 */
export default function PilotPick({ onPick, onBack }: PilotPickProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onBack]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-pilot-title"
      data-testid="hp-pilot-pick"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 overflow-y-auto bg-[#070b11]/70 backdrop-blur-md px-4 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <TopExit label="Back" testId="hp-pilot-back" onClick={onBack} />
      <div className="hp-land flex flex-col items-center gap-1 text-center">
        <h2
          id="hp-pilot-title"
          className={`${HEADING} text-5xl hp-big:text-7xl`}
        >
          Who climbs in?
        </h2>
        <p className={`text-sm md:text-base ${MUTED}`}>
          You can change it in the Hangar.
        </p>
      </div>
      <div className="grid w-full max-w-xl grid-cols-2 gap-3 landscape:max-w-md md:gap-5">
        {BODIES.map(({ id, label, delay }) => (
          <button
            key={id}
            type="button"
            data-testid={`hp-pilot-pick-${id}`}
            onClick={() => onPick(id)}
            className={`hp-land ${delay} group relative aspect-[2/3] w-full touch-manipulation overflow-hidden rounded-[6px] border border-white/15 bg-[#0a1017]/75 active:border-white ${FOCUS}`}
          >
            <Picture
              src={pickArt(id)}
              width={480}
              height={720}
              isPriority
              className="absolute inset-0 h-full w-full object-cover object-top"
            />
            <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-[linear-gradient(to_top,#000,transparent)]" />
            <span
              className={`${DISPLAY} absolute inset-x-0 bottom-2 text-center text-3xl font-semibold text-white md:bottom-4 md:text-4xl`}
            >
              {label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
