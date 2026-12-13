"use client";

import {
  RAM_SPEEDS,
  RAM_SPEED_FRACTION,
  type RamSpeed,
} from "@/lib/shipwreck/ram/ramSpec";
import { getShip } from "@/lib/shipwreck/ships";
import { shortNameOf } from "@/lib/shipwreck/ships/names";
import type { ShipId } from "@/lib/shipwreck/ships/types";
import { FOCUS } from "./styles";

/**
 * Ram mode 2.0's speed: three big picture buttons, Slow, Half and Full
 * (her service speed), each a little boat with one, two or three wake
 * marks behind her. A word under each picture; the spoken label gives the
 * knots for a grown-up.
 */
interface RamSpeedButtonsProps {
  /** The rammer (her service speed is Full). */
  rammer: ShipId;
  speed: RamSpeed;
  onSpeed: (speed: RamSpeed) => void;
}

const WORD: Record<RamSpeed, string> = {
  slow: "Slow",
  half: "Half",
  full: "Full",
};

const SAY: Record<RamSpeed, string> = {
  slow: "slowly",
  half: "at half speed",
  full: "at full speed",
};

const WAKES: Record<RamSpeed, number> = { slow: 1, half: 2, full: 3 };

/** The rammer's speed for a choice (knots, whole). */
export function ramSpeedKn(rammer: ShipId, speed: RamSpeed): number {
  return Math.round(getShip(rammer).serviceSpeedKn * RAM_SPEED_FRACTION[speed]);
}

/** A little boat heading right with `n` wake marks behind her. */
function SpeedPicture({ n }: { n: number }) {
  return (
    <svg
      viewBox="0 0 48 24"
      aria-hidden="true"
      className="h-5 w-10 shrink-0 sm:h-7 sm:w-14"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 9h16l6 5-6 5H22z" fill="currentColor" fillOpacity={0.35} />
      <path d="M27 9V5h6v4" />
      {Array.from({ length: n }, (_, i) => {
        const x = 17 - i * 6;
        return <path key={i} d={`M${x} 8c-2 2-2 10 0 12`} />;
      })}
    </svg>
  );
}

export default function RamSpeedButtons({
  rammer,
  speed,
  onSpeed,
}: RamSpeedButtonsProps) {
  const name = shortNameOf(getShip(rammer));
  return (
    <div
      role="group"
      aria-label={`How fast the ${name} goes`}
      className="flex items-center gap-1 sm:gap-1.5"
    >
      {RAM_SPEEDS.map((s) => {
        const on = s === speed;
        return (
          <button
            key={s}
            type="button"
            aria-pressed={on}
            aria-label={`${WORD[s]}: the ${name} goes ${SAY[s]}, ${ramSpeedKn(rammer, s)} knots`}
            data-testid={`shipwreck-ram-speed-${s}`}
            onClick={() => onSpeed(s)}
            className={`flex min-h-12 min-w-[3.25rem] touch-manipulation flex-col items-center justify-center rounded-2xl border px-1 py-1 text-sm font-semibold leading-tight active:scale-95 sm:min-h-16 sm:min-w-16 sm:px-2 ${
              on
                ? "border-sky-300 bg-sky-500 text-white dark:bg-sky-500"
                : "border-white/15 bg-slate-900/80 text-slate-200 dark:bg-slate-900/80"
            } ${FOCUS}`}
          >
            <SpeedPicture n={WAKES[s]} />
            {WORD[s]}
          </button>
        );
      })}
    </div>
  );
}
