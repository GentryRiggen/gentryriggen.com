"use client";

import type { ReactNode } from "react";
import { PLANETS } from "@/lib/planet-smasher/planets";
import { useGameStore } from "@/lib/planet-smasher/store";
import HealthBar from "./HealthBar";
import NextUnlock from "./NextUnlock";
import Odometer from "./Odometer";
import { formatInt } from "./format";

/** The red "-1,204,883" that floats up after each hit. */
function PopOff() {
  const hit = useGameStore((s) => s.lastHit);
  if (!hit) return null;
  return (
    <span
      key={hit.seq}
      data-testid="popoff"
      className="pointer-events-none absolute left-1/2 top-full mt-1 animate-[ps-popoff_1s_ease-out_forwards] whitespace-nowrap font-mono text-xl font-black text-red-500 drop-shadow-[0_2px_3px_rgba(0,0,0,0.9)] sm:text-3xl"
    >
      −{formatInt(hit.peopleLost)}
    </span>
  );
}

interface HudProps {
  /** The top-left slot (the planet picker). */
  left?: ReactNode;
  /** The top-right corner (the menu). */
  right?: ReactNode;
}

/** Population, health and points along the top edge. */
export default function Hud({ left, right }: HudProps) {
  const planetId = useGameStore((s) => s.progress.planetId);
  const points = useGameStore((s) => s.progress.points);
  const start = PLANETS[planetId].population;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="pointer-events-auto row-span-2">{left}</div>
      <div className="relative z-10 flex w-full max-w-[28rem] flex-col items-center gap-2 justify-self-center">
        <div className="flex items-center gap-2">
          <Odometer key={planetId} value={start} />
          <span className="hidden text-5xl sm:inline" aria-hidden="true">
            {PLANETS[planetId].peopleIcon}
          </span>
        </div>
        <HealthBar />
        <PopOff />
      </div>
      <div className="pointer-events-auto">{right}</div>
      <div className="col-span-2 col-start-2 flex flex-col items-end gap-2">
        <div className="rounded-full bg-black/55 px-3 py-1 font-mono text-xl font-black tabular-nums text-yellow-300 sm:text-3xl">
          <span aria-hidden="true">⭐ </span>
          <span aria-label={`${formatInt(points)} points`}>
            {formatInt(points)}
          </span>
        </div>
        <NextUnlock />
      </div>
    </div>
  );
}
