"use client";

import { useEffect, useRef } from "react";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { DRILL_LINES } from "@/lib/hardpoint/drills/leaderLines";
import { RANK, rankName } from "@/lib/hardpoint/ranked/ranks";
import { hardpointAt, reasonFor } from "@/lib/hardpoint/ranked/hardpoints";
import { playSound } from "../audio/sound";
import { useBeats } from "../cinema/useBeats";
import { useBeatLine } from "../cinema/useLineCues";
import { HEADING, MUTED } from "../menu/look";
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
  /** Scrap it paid (the first time only). */
  scrap?: number;
  onDone: () => void;
}

/**
 * Graduation won (0.18.0): the Recruit badge, a line of light, and your
 * leader's welcome. The button goes to the ladder. Two beats (0.64.0): a
 * tap anywhere but on a button shows the welcome whole, the next moves on
 * (0.65.3).
 */
export default function Graduation({
  faction,
  scrap = 0,
  onDone,
}: GraduationProps) {
  const line = DRILL_LINES[faction].graduated;
  const scene = useRef<HTMLElement>(null);
  const beats = useBeats(
    [
      { id: "welcome", isLine: true },
      { id: "done", hasButtons: true },
    ],
    // Its keys press "To the ladder"; Escape is its Close.
    { onGo: onDone, onClose: onDone, root: scene }
  );
  const cues = useBeatLine(beats, "welcome");
  const canTap = beats.isLive("done");

  useEffect(() => {
    playSound("stamp");
  }, []);

  return (
    // Close stays put (0.65.3); on a short screen the rest scrolls.
    <main
      data-testid="hp-graduated"
      data-beat-at={beats.id}
      ref={scene}
      onClick={beats.onClick}
      className="relative h-full w-full overflow-hidden"
    >
      <TopExit label="Close" testId="hp-graduated-close" onClick={onDone} />
      <div
        data-testid="hp-graduated-scroll"
        className={`flex h-full w-full flex-col items-center gap-6 overflow-x-hidden overflow-y-auto px-6 before:mt-auto after:mb-auto [@media(max-height:480px)]:gap-3 text-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        <div
          data-beat="welcome"
          className="relative flex size-56 shrink-0 items-center justify-center md:size-72 [@media(max-height:480px)]:size-28"
        >
          <span
            aria-hidden="true"
            className="hp-light pointer-events-none absolute top-1/2 left-1/2 h-px w-[80vw] max-w-2xl -translate-x-1/2 bg-white shadow-[0_0_12px_1px_var(--hp-neon,#f2c14e)] [animation-delay:250ms]"
          />
          <RankBadge
            rank={RANK.recruit}
            isLabelled
            className="hp-fade relative size-full"
          />
        </div>
        <div data-beat="welcome" className="flex flex-col items-center gap-2">
          <h1
            className={`${HEADING} hp-land text-7xl md:text-9xl [@media(max-height:480px)]:text-5xl`}
          >
            Sworn in
          </h1>
          <p className="text-base md:text-lg">
            {rankName(RANK.recruit)} of the {FACTIONS[faction].name}
          </p>
        </div>
        {scrap > 0 && (
          <p
            data-testid="hp-graduated-scrap"
            className={`-mt-3 text-sm ${MUTED}`}
          >
            Your first {scrap} Scrap
          </p>
        )}
        <div data-beat="welcome" className="w-full max-w-sm">
          <LeaderSays
            faction={faction}
            line={line}
            testId="hp-graduated-line"
            cues={cues}
          />
        </div>
        {/* The handoff (0.78.0): the first ground the ladder is for. */}
        <div
          data-testid="hp-graduated-goal"
          data-beat="done"
          className={`flex w-full max-w-sm flex-col gap-1 border-y border-white/15 py-3 ${
            canTap ? "hp-fade" : "invisible"
          }`}
        >
          <p className={`text-sm ${MUTED}`}>Your first hardpoint</p>
          <p className={`${HEADING} text-3xl`}>
            {hardpointAt(RANK.private).name}
          </p>
          <p className="text-sm leading-snug text-[#c3cad4]">
            {reasonFor(RANK.private, faction)} Reach {rankName(RANK.private)}{" "}
            and it is yours.
          </p>
        </div>
        <button
          type="button"
          data-testid="hp-graduated-done"
          data-beat="done"
          onClick={onDone}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 w-full max-w-sm shrink-0 text-[1.75rem] font-semibold ${canTap ? "" : "pointer-events-none"}`}
        >
          To the ladder
        </button>
      </div>
    </main>
  );
}
