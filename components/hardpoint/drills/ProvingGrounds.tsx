"use client";

import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { commanderById } from "@/lib/hardpoint/commander/commanders";
import {
  DRILLS,
  DRILL_COUNT,
  drillCommander,
  drillTitle,
} from "@/lib/hardpoint/drills/drills";
import { drillLine } from "@/lib/hardpoint/drills/leaderLines";
import {
  type DrillProgress,
  isGraduated,
  nextDrill,
} from "@/lib/hardpoint/drills/progress";
import Portrait, { PORTRAIT_FILL } from "../commander/Portrait";
import Chevron from "../menu/Chevron";
import FactionName from "../menu/FactionName";
import { FOCUS, HEADING, MUTED, TEXT_BUTTON } from "../menu/look";
import ScreenHeader from "../menu/ScreenHeader";
import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import LeaderSays from "./LeaderSays";

interface ProvingGroundsProps {
  faction: FactionId;
  progress: DrillProgress;
  onStart: (index: number) => void;
  onSkip: () => void;
  onBack: () => void;
}

/**
 * The Proving Grounds (0.16.0): your leader's line, the six drills in
 * order (won, next, or still shut), and the button for the next one.
 * Skip training sits at the top for players who know the game.
 */
export default function ProvingGrounds({
  faction,
  progress,
  onStart,
  onSkip,
  onBack,
}: ProvingGroundsProps) {
  const next = nextDrill(progress);
  const isDone = isGraduated(progress);
  return (
    <main
      data-testid="hp-drills"
      data-next={next}
      className={`flex h-full w-full justify-center sm:items-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-full w-full max-w-md flex-col gap-3 sm:h-auto sm:max-h-full sm:max-w-xl md:max-w-4xl md:gap-5">
        <ScreenHeader title="Proving Grounds" onBack={onBack}>
          {!isDone && (
            <button
              type="button"
              data-testid="hp-drills-skip"
              onClick={onSkip}
              className={`${TEXT_BUTTON} -mr-2 flex min-h-11 shrink-0 items-center gap-1 px-2 text-sm md:text-base`}
            >
              Skip training
              <Chevron className="size-3.5" />
            </button>
          )}
        </ScreenHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-2 sm:flex-initial md:gap-5">
          <FactionName
            faction={faction}
            isFull
            className="self-start text-sm md:text-lg"
          />
          <LeaderSays
            key={progress.cleared}
            faction={faction}
            line={drillLine(faction, progress.cleared)}
            testId="hp-drills-leader-line"
          />
          {/* Two across on an iPad. */}
          <ol
            className="flex flex-col gap-2 md:grid md:grid-cols-2 md:gap-3"
            aria-label="Drills"
          >
            {DRILLS.map((drill, i) => {
              const foe = commanderById(drillCommander(i, faction));
              const isWon = i < progress.cleared;
              const isNext = i === next && !isDone;
              const isOpen = i <= next;
              return (
                <li key={drill.id}>
                  <button
                    type="button"
                    data-testid={`hp-drill-${i}`}
                    data-state={isWon ? "won" : isNext ? "next" : "shut"}
                    disabled={!isOpen}
                    onClick={() => onStart(i)}
                    className={`${FOCUS} flex min-h-18 w-full touch-manipulation items-center gap-3 overflow-hidden rounded-[4px] border pr-3 text-left transition-colors active:bg-[#12151b] disabled:opacity-45 md:min-h-24 md:gap-4 md:pr-4 ${
                      isNext
                        ? "border-[var(--hp-neon,#ffd400)]"
                        : "border-[#262b33]"
                    }`}
                  >
                    <span
                      className={`relative block h-18 w-15 shrink-0 overflow-hidden md:h-24 md:w-20 ${isOpen ? "" : "grayscale"}`}
                    >
                      <Portrait
                        id={foe.id}
                        expression={isWon ? "defeated" : "smug"}
                        className={PORTRAIT_FILL}
                      />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span
                        className={`${HEADING} truncate py-0.5 text-xl md:text-2xl`}
                      >
                        {drillTitle(i)}
                      </span>
                      <span className={`truncate text-xs md:text-sm ${MUTED}`}>
                        {foe.name}
                        {drill.script ? " · 8-hull Walker" : ""}
                      </span>
                    </span>
                    <span
                      className={`shrink-0 text-sm ${
                        isWon ? "text-[var(--hp-neon,#ffd400)]" : MUTED
                      }`}
                    >
                      {isWon ? "✓ Won" : isNext ? "Next" : "Locked"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {!isDone && (
            <p className="text-sm text-[#98a2b0]">
              Win Graduation and you join the {FACTIONS[faction].name} ladder as
              a Recruit.
            </p>
          )}
        </div>
        <button
          type="button"
          data-testid="hp-drills-start"
          onClick={() => onStart(next)}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 shrink-0 text-[1.75rem] font-semibold md:min-h-16 md:text-3xl`}
        >
          {isDone
            ? "Fight Graduation again"
            : next === DRILL_COUNT - 1
              ? "Start Graduation"
              : `Start drill ${next + 1}`}
        </button>
      </div>
    </main>
  );
}
