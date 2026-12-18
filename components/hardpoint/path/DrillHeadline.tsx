import {
  DRILL_COUNT,
  drillCommander,
  drillName,
  drillTitle,
  type WornFight,
} from "@/lib/hardpoint/drills/drills";
import { type LessonStage, isLastStage } from "@/lib/hardpoint/drills/progress";
import { commanderById, surnameOf } from "@/lib/hardpoint/commander/commanders";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { HEADING, MUTED } from "../menu/look";

interface DrillHeadlineProps {
  /** The lesson just fought (0 to 3; 4 is Graduation). */
  index: number;
  stage: LessonStage;
  faction: FactionId;
  isWin: boolean;
  /** The fight next time, if losing has changed it. */
  worn: WornFight | null;
}

/** What a training fight did, above the path: calm facts, no advice. */
export default function DrillHeadline({
  index,
  stage,
  faction,
  isWin,
  worn,
}: DrillHeadlineProps) {
  const isGraduation = index === DRILL_COUNT - 1;
  const foe = surnameOf(commanderById(drillCommander(index, faction)));
  const isLessonOver = isLastStage(index, stage);
  const title = !isWin
    ? "Walker down"
    : isGraduation
      ? "Sworn in"
      : isLessonOver
        ? "Lesson done"
        : stage === "twist"
          ? "Trick spotted"
          : "Rematch won";
  const line = isGraduation
    ? isWin
      ? "The ranked ladder starts here."
      : "One fight remains before you take your place on the ladder."
    : isWin && !isLessonOver
      ? stage === "twist"
        ? `${foe} left you the deck. You take the other side.`
        : `${foe} has a new plan for the next fight.`
      : `${isWin ? drillTitle(index) : drillName(index)}${isWin ? "" : " isn't over"}.`;
  return (
    <header
      data-testid="hp-path-headline"
      data-kind={isWin ? "win" : "loss"}
      className="flex w-full flex-col items-center gap-2 text-center hp-big:gap-3"
    >
      <p className={`text-sm hp-big:text-lg ${MUTED}`}>Proving Grounds</p>
      <h1
        data-testid="hp-path-title"
        className={`${HEADING} hp-land text-6xl hp-big:text-8xl ${
          isWin ? "" : "text-[#eef2f7]/70"
        }`}
      >
        {title}
      </h1>
      <p className="max-w-xs text-base text-[#c3cad4] hp-big:max-w-md hp-big:text-xl">
        {line}
      </p>
      {worn && (
        <p
          data-testid="hp-worn-hull"
          className={`max-w-xs text-sm hp-big:max-w-md hp-big:text-lg ${MUTED}`}
        >
          {foe}&apos;s Walker hasn&apos;t been repaired: {worn.theirs} hull.
          Yours has new plate on: {worn.yours} hull.
          {worn.cards !== null &&
            ` ${foe} is running out of mechs: ${worn.cards} cards left.`}
        </p>
      )}
    </header>
  );
}
