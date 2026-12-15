import { DRILLS, DRILL_COUNT } from "@/lib/hardpoint/drills/drills";
import { DISPLAY } from "../styles";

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
      <p
        className={`${DISPLAY} text-xs font-bold tracking-[0.25em] text-[#e6edf0]/55 uppercase hp-big:text-base`}
      >
        Proving Grounds
      </p>
      <h1
        data-testid="hp-path-title"
        className={`${DISPLAY} hp-rise leading-none font-black tracking-wide ${
          isWin
            ? "text-4xl text-[#ffc145] drop-shadow-[0_3px_0_#7c4204] hp-big:text-6xl"
            : "text-4xl text-[#e6edf0]/90 hp-big:text-6xl"
        }`}
      >
        {title}
      </h1>
      <p className="max-w-xs text-base text-[#e6edf0]/80 hp-big:max-w-md hp-big:text-xl">
        {line}
      </p>
    </header>
  );
}
