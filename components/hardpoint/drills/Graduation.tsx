"use client";

import { useEffect } from "react";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { DRILL_LINES } from "@/lib/hardpoint/drills/leaderLines";
import { RANK, rankName } from "@/lib/hardpoint/ranked/ranks";
import { playSound } from "../audio/sound";
import FactionBadge from "../faction/FactionBadge";
import TopExit from "../menu/TopExit";
import RankBadge from "../ranked/RankBadge";
import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import LeaderSays from "./LeaderSays";

interface GraduationProps {
  faction: FactionId;
  /** Scrap it paid into your faction's tree (the first time only). */
  scrap?: number;
  onDone: () => void;
}

/**
 * Graduation won (0.18.0): the Recruit badge, stamped, and your leader's
 * welcome. The button goes to the ladder.
 */
export default function Graduation({
  faction,
  scrap = 0,
  onDone,
}: GraduationProps) {
  useEffect(() => {
    playSound("stamp");
  }, []);

  return (
    <main
      data-testid="hp-graduated"
      className={`relative flex h-full w-full flex-col items-center justify-center gap-5 overflow-hidden px-6 text-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <TopExit label="Close" testId="hp-graduated-close" onClick={onDone} />
      <p
        className={`${DISPLAY} text-sm font-bold tracking-[0.2em] text-[#e6edf0]/60 uppercase`}
      >
        Proving Grounds
      </p>
      <FactionBadge faction={faction} isFull />
      <div className="relative flex size-44 items-center justify-center">
        <div
          aria-hidden="true"
          className="hp-rays hp-rays-mask pointer-events-none absolute -inset-16 rounded-full bg-[repeating-conic-gradient(rgba(255,193,69,.45)_0deg_9deg,transparent_9deg_30deg)]"
        />
        <RankBadge
          rank={RANK.recruit}
          isLabelled
          className="hp-enter relative size-36 drop-shadow-[0_12px_24px_rgba(0,0,0,.6)]"
        />
      </div>
      <h1
        className={`${DISPLAY} hp-stamp -rotate-3 rounded-xl border-4 border-[#ffc145] px-4 py-1 text-4xl leading-none font-black tracking-wider text-[#ffc145] uppercase shadow-[0_0_40px_rgba(255,193,69,.35)]`}
      >
        Graduated
      </h1>
      <p className="text-base font-semibold text-[#e6edf0]/85">
        {rankName(RANK.recruit)} of the {FACTIONS[faction].name}
      </p>
      {scrap > 0 && (
        <p
          data-testid="hp-graduated-scrap"
          className={`${DISPLAY} -mt-3 text-sm font-bold text-[#ffc145]`}
        >
          +{scrap} Scrap: your first, for the {FACTIONS[faction].short} tree
        </p>
      )}
      <div className="w-full max-w-sm">
        <LeaderSays
          faction={faction}
          line={DRILL_LINES[faction].graduated}
          testId="hp-graduated-line"
        />
      </div>
      <button
        type="button"
        data-testid="hp-graduated-done"
        onClick={onDone}
        className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 w-full max-w-sm text-xl font-bold`}
      >
        To the ladder
      </button>
    </main>
  );
}
