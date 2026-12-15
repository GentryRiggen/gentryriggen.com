import { DRILLS, DRILL_COUNT } from "@/lib/hardpoint/drills/drills";
import { HEADING, MUTED } from "../menu/look";

interface DrillHeadlineProps {
  /** The drill just played (0 to 5; the last is Graduation). */
  index: number;
  isWin: boolean;
}

/** What a drill did, above the path (0.25.0): one calm line, no advice. */
export default function DrillHeadline({ index, isWin }: DrillHeadlineProps) {
  const drill = DRILLS[index] ?? DRILLS[0];
  const isGraduation = index === DRILL_COUNT - 1;
  const title = isWin
    ? isGraduation
      ? "Graduated"
      : "Drill cleared"
    : "Not this time";
  const line = isGraduation
    ? isWin
      ? "The ranked ladder starts here."
      : "Graduation still stands between you and the ladder."
    : `Drill ${index + 1}: ${drill.name}${isWin ? "" : " still stands"}.`;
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
    </header>
  );
}
