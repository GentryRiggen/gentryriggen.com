"use client";

import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import { commanderById, surnameOf } from "@/lib/hardpoint/commander/commanders";
import { TROPHIES } from "@/lib/hardpoint/walker/trophies";
import { stageArt } from "../art/art";
import Picture from "../art/Picture";
import { BACKDROP, HEADING, MUTED, SHEET } from "../menu/look";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";

interface TrophyCardProps {
  trophy: CommanderId;
  /** Put it on now. */
  onWear: () => void;
  /** Leave it in the Hangar. */
  onDone: () => void;
}

/**
 * Your first win over a commander (0.43.0): a part of their Walker is
 * yours. Shown once, by the battle that won it.
 */
export default function TrophyCard({
  trophy,
  onWear,
  onDone,
}: TrophyCardProps) {
  const { name, line } = TROPHIES[trophy];
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-trophy-title"
      aria-describedby="hp-trophy-line"
      data-testid="hp-trophy-card"
      data-trophy={trophy}
      className={`${BACKDROP} items-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        className={`${SHEET} hp-rise relative isolate w-full max-w-sm overflow-hidden md:max-w-md md:p-8`}
      >
        <Picture
          src={stageArt(trophy, true)}
          width={1040}
          height={1120}
          isPriority
          className="absolute top-[-6%] right-[-34%] -z-10 h-[112%] w-auto max-w-none opacity-80"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,#08090c_38%,transparent),linear-gradient(to_top,#08090c_30%,transparent_60%)]"
        />
        <p className={`text-sm md:text-lg ${MUTED}`}>
          Taken from {surnameOf(commanderById(trophy))}
        </p>
        <h2
          id="hp-trophy-title"
          className={`${HEADING} mt-1 max-w-[65%] text-5xl md:text-6xl`}
        >
          {name}
        </h2>
        <p
          id="hp-trophy-line"
          className="mt-3 max-w-[65%] text-base leading-snug text-pretty text-[#dfe6f2] md:text-lg"
        >
          {line}
        </p>
        <div className="mt-8 flex flex-col gap-2">
          <button
            type="button"
            data-testid="hp-trophy-wear"
            onClick={onWear}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 w-full text-2xl font-semibold`}
          >
            Wear it
          </button>
          <button
            type="button"
            data-testid="hp-trophy-done"
            onClick={onDone}
            className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 w-full bg-black/60 text-xl`}
          >
            Keep it in the Hangar
          </button>
        </div>
      </div>
    </div>
  );
}
