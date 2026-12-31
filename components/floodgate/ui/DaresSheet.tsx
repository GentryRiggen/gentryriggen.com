"use client";

import { DARES } from "@/lib/floodgate/dares";
import type { Progress } from "@/lib/floodgate/progress";
import type { Dare, DareId, ValleyId } from "@/lib/floodgate/types";
import { VALLEYS } from "@/lib/floodgate/valleys";
import { useLatestKey } from "../useLatestKey";
import {
  DISPLAY,
  DropIcon,
  FOCUS,
  IconPress,
  LineIcon,
  PRESS,
} from "./hud/kit";
import Sheet from "./Sheet";
import { dropsOf, standingIn } from "./standing";
import { valleyBeside } from "./Title";
import { useSwipe, type Way } from "./useSwipe";
import ValleyDots from "./ValleyDots";

interface DaresSheetProps {
  valley: ValleyId;
  progress: Progress;
  onValley: (id: ValleyId, way: Way) => void;
  onPick: (id: DareId) => void;
  onClose: () => void;
}

/** The six of this valley, all open. The next valley's are a swipe away. */
export default function DaresSheet({
  valley,
  progress,
  onValley,
  onPick,
  onClose,
}: DaresSheetProps) {
  const go = (way: Way) => onValley(valleyBeside(valley, way), way);
  const swipe = useSwipe(go);
  useLatestKey((e) => {
    if (e.key === "ArrowLeft") go(-1);
    else if (e.key === "ArrowRight") go(1);
  });
  const { drops, allDrops } = standingIn(progress, valley);
  return (
    <Sheet
      title={VALLEYS[valley].name}
      detail={
        <span className="flex flex-col items-center gap-2.5 text-base leading-none font-semibold text-[#f4eee0]/75 sm:text-lg short:text-base">
          {drops} of {allDrops} drops
          <span className="max-sm:hidden short:hidden">
            <ValleyDots valley={valley} />
          </span>
        </span>
      }
      foot={
        // Under the thumbs, where the sides have no room for them.
        <div className="flex items-center gap-5 sm:hidden">
          <Beside way={-1} onGo={go} />
          <ValleyDots valley={valley} />
          <Beside way={1} onGo={go} />
        </div>
      }
      testId="dares-page"
      onClose={onClose}
    >
      <div
        {...swipe}
        className="flex items-center justify-center sm:gap-6 short:gap-3"
      >
        <span className="max-sm:hidden">
          <Beside way={-1} onGo={go} />
        </span>
        <ol
          key={valley}
          className="fg-rise grid w-full max-w-lg min-w-0 grid-cols-1 short:max-w-2xl short:grid-flow-col short:grid-cols-2 short:grid-rows-3 short:gap-x-8"
        >
          {DARES[valley].map((dare, i) => (
            <Row
              key={dare.id}
              dare={dare}
              n={i + 1}
              progress={progress}
              onPick={onPick}
            />
          ))}
        </ol>
        <span className="max-sm:hidden">
          <Beside way={1} onGo={go} />
        </span>
      </div>
    </Sheet>
  );
}

function Beside({ way, onGo }: { way: Way; onGo: (way: Way) => void }) {
  return (
    <IconPress
      label={way < 0 ? "Valley before" : "Next valley"}
      testId={way < 0 ? "dares-before" : "dares-next"}
      icon={<LineIcon is={way < 0 ? "back" : "next"} className="size-7" />}
      onClick={() => onGo(way)}
      className="size-11 sm:size-12 short:size-11"
    />
  );
}

interface RowProps {
  dare: Dare;
  n: number;
  progress: Progress;
  onPick: (id: DareId) => void;
}

function Row({ dare, n, progress, onPick }: RowProps) {
  const drops = dropsOf(progress, dare);
  const best = progress.dares[dare.id];
  const swipes = best === 1 ? "1 swipe" : `${best} swipes`;
  return (
    <li className="border-t border-[#f4eee0]/15 first:border-t-0 short:[&:nth-child(4)]:border-t-0">
      <button
        type="button"
        data-testid={`dare-${dare.id}`}
        data-drops={drops}
        aria-label={`${dare.name}. ${drops ? `${drops} of 3 drops, best ${swipes}` : "Not done yet"}`}
        onClick={() => onPick(dare.id)}
        className={`flex min-h-15 w-full cursor-pointer items-center gap-3 rounded-lg px-1 text-left sm:min-h-[4.25rem] sm:gap-4 sm:px-2 short:min-h-15 short:gap-3 short:px-1 ${PRESS} ${FOCUS}`}
      >
        <span
          className={`${DISPLAY} w-5 shrink-0 text-center text-2xl ${drops ? "text-[#f4eee0]" : "text-[#f4eee0]/45"}`}
        >
          {n}
        </span>
        <span
          className={`${DISPLAY} min-w-0 flex-1 text-2xl leading-[1.05] sm:text-3xl short:text-[1.35rem]`}
        >
          {dare.name}
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          <span className="flex gap-0.5">
            {[1, 2, 3].map((one) => (
              <DropIcon
                key={one}
                isFull={one <= drops}
                className="size-5 sm:size-6 short:size-5"
              />
            ))}
          </span>
          {best !== undefined && (
            <span className="text-sm leading-none font-semibold text-[#f4eee0]/75">
              {swipes}
            </span>
          )}
        </span>
      </button>
    </li>
  );
}
