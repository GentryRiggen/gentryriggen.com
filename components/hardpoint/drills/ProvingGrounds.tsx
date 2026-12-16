"use client";

import { cardDef } from "@/lib/hardpoint/battle/cards";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { CardId, FactionId } from "@/lib/hardpoint/battle/types";
import { commanderById } from "@/lib/hardpoint/commander/commanders";
import {
  DRILL_IDS,
  LESSON_COUNT,
  STAGE_NAMES,
  drillCommander,
  drillTitle,
  trainingDeck,
} from "@/lib/hardpoint/drills/drills";
import { drillLine } from "@/lib/hardpoint/drills/leaderLines";
import {
  type DrillProgress,
  isGraduated,
  nextDrill,
} from "@/lib/hardpoint/drills/progress";
import CardFace from "../battle/CardFace";
import Portrait, { PORTRAIT_FILL } from "../commander/Portrait";
import Chevron from "../menu/Chevron";
import FactionName from "../menu/FactionName";
import { HEADING, MUTED, TEXT_BUTTON } from "../menu/look";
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
  /** The next fight, or the wreckage that lies open. */
  onStart: () => void;
  onSkip: () => void;
  onBack: () => void;
}

/** A deck as its different cards, in the order they joined, and how many. */
function countCards(deck: readonly CardId[]): [CardId, number][] {
  const counts = new Map<CardId, number>();
  for (const id of deck) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts];
}

/**
 * Training (0.16.0; lessons since 0.49.0), opened from the gear: your
 * leader's line, the lessons and where you are in them, the deck you are
 * putting together, and Skip training for players who know the game.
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
  const deck = trainingDeck(faction, progress.salvage, LESSON_COUNT - 1);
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
            aria-label="Lessons"
          >
            {DRILL_IDS.map((id, i) => {
              const foe = commanderById(drillCommander(i, faction));
              const isWon = i < progress.cleared;
              const isNext = i === next && !isDone;
              return (
                <li
                  key={id}
                  data-testid={`hp-drill-${i}`}
                  data-state={isWon ? "won" : isNext ? "next" : "shut"}
                  className={`flex min-h-16 w-full items-center gap-3 overflow-hidden rounded-[4px] border pr-3 text-left md:min-h-20 md:gap-4 md:pr-4 ${
                    isNext
                      ? "border-[var(--hp-neon,#e4ff1a)]"
                      : "border-[#262b33]"
                  } ${isWon || isNext ? "" : "opacity-45"}`}
                >
                  <span
                    className={`relative block h-16 w-13 shrink-0 overflow-hidden md:h-20 md:w-16 ${isWon || isNext ? "" : "grayscale"}`}
                  >
                    <Portrait
                      id={foe.id}
                      expression={isWon ? "defeated" : "smug"}
                      className={PORTRAIT_FILL}
                    />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span
                      className={`${HEADING} truncate py-0.5 text-xl md:text-2xl`}
                    >
                      {drillTitle(i)}
                    </span>
                    <span className={`truncate text-xs md:text-sm ${MUTED}`}>
                      {foe.name}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 text-sm ${
                      isWon ? "text-[var(--hp-neon,#e4ff1a)]" : MUTED
                    }`}
                  >
                    {isWon
                      ? "✓ Done"
                      : !isNext
                        ? ""
                        : progress.isPicking
                          ? "Salvage"
                          : i < LESSON_COUNT
                            ? STAGE_NAMES[progress.stage]
                            : "Next"}
                  </span>
                </li>
              );
            })}
          </ol>
          <section
            aria-labelledby="hp-drills-deck"
            className="flex flex-col gap-2"
          >
            <h2 id="hp-drills-deck" className={`text-sm md:text-lg ${MUTED}`}>
              Your deck so far: {deck.length} cards
            </h2>
            <ul
              data-testid="hp-drills-deck"
              className="grid grid-cols-5 gap-2 md:grid-cols-8 md:gap-3"
            >
              {countCards(deck).map(([id, count]) => (
                <li
                  key={id}
                  aria-label={`${count} ${cardDef(id).name}`}
                  className="flex flex-col gap-1"
                >
                  <span className="relative block aspect-[3/4]">
                    <CardFace unit={id} size="hand" owner={null} />
                  </span>
                  <span className="text-center text-xs text-[#98a2b0] md:text-sm">
                    ×{count}
                  </span>
                </li>
              ))}
            </ul>
          </section>
          {!isDone && (
            <p className="text-sm text-[#98a2b0] md:text-base">
              Win Graduation and the rest of your starter arrives. You join the{" "}
              {FACTIONS[faction].name} ladder as a Recruit.
            </p>
          )}
        </div>
        <button
          type="button"
          data-testid="hp-drills-start"
          onClick={onStart}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 shrink-0 text-[1.75rem] font-semibold md:min-h-16 md:text-3xl`}
        >
          {progress.isPicking
            ? "Search the wreckage"
            : next >= LESSON_COUNT
              ? "Start Graduation"
              : "Next battle"}
        </button>
      </div>
    </main>
  );
}
