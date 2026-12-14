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
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "../commander/Portrait";
import FactionBadge from "../faction/FactionBadge";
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
        <ScreenHeader title="Training" onBack={onBack}>
          {!isDone && (
            <button
              type="button"
              data-testid="hp-drills-skip"
              onClick={onSkip}
              className={`${DISPLAY} min-h-11 shrink-0 touch-manipulation rounded-xl px-2 text-sm font-bold text-[#7dd3fc] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]`}
            >
              Skip training ›
            </button>
          )}
        </ScreenHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-2 sm:flex-initial md:gap-5">
          <header className="flex flex-col items-center gap-1 text-center">
            <FactionBadge faction={faction} isFull />
            <h2
              className={`${DISPLAY} text-3xl font-black tracking-wide text-[#ffc145] uppercase drop-shadow-[0_3px_0_#7c4204] md:text-5xl`}
            >
              Proving Grounds
            </h2>
          </header>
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
                    className={`flex min-h-14 w-full touch-manipulation items-center gap-3 rounded-2xl border-2 px-2 py-1.5 text-left md:min-h-20 md:gap-4 md:px-3 transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] disabled:opacity-40 ${
                      isNext
                        ? "border-[#d97706] bg-[#1a1203]/80"
                        : "border-[#334155] bg-[#1a232d]/80 active:bg-[#334155]/60"
                    }`}
                  >
                    <span
                      className={`relative block size-11 shrink-0 overflow-hidden md:size-16 rounded-xl ${PORTRAIT_TILE[foe.id]} ${isOpen ? "" : "grayscale"}`}
                    >
                      <Portrait
                        id={foe.id}
                        expression={isWon ? "defeated" : "smug"}
                        className={PORTRAIT_FILL}
                      />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col leading-tight">
                      <span
                        className={`${DISPLAY} truncate text-base font-bold text-[#e6edf0] md:text-lg`}
                      >
                        {drillTitle(i)}
                      </span>
                      <span className="truncate text-xs text-[#e6edf0]/65 md:text-sm">
                        {foe.name}
                        {drill.script ? " · 8-hull Walker" : ""}
                      </span>
                    </span>
                    <span
                      className={`${DISPLAY} shrink-0 text-sm font-bold ${
                        isWon ? "text-[#86efac]" : "text-[#e6edf0]/50"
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
            <p className="text-center text-xs text-[#e6edf0]/60 md:text-sm">
              Win Graduation and you join the {FACTIONS[faction].name} ladder as
              a Recruit.
            </p>
          )}
        </div>
        <button
          type="button"
          data-testid="hp-drills-start"
          onClick={() => onStart(next)}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 shrink-0 text-xl font-black tracking-wide uppercase md:min-h-16 md:text-2xl`}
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
