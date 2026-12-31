"use client";

import { useEffect } from "react";
import { DARES } from "@/lib/floodgate/dares";
import type { Progress } from "@/lib/floodgate/progress";
import type { Dare, DareId, ValleyId } from "@/lib/floodgate/types";
import { VALLEYS } from "@/lib/floodgate/valleys";
import { useLatestKey } from "../useLatestKey";
import DarePicture from "./DarePicture";
import {
  DISPLAY,
  DropIcon,
  FOCUS,
  IconPress,
  LEGIBLE,
  LineIcon,
  PRESS,
} from "./hud/kit";
import { darePicture } from "./pictures";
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
  useEffect(() => {
    // Those a swipe away, so that they are there when they come.
    for (const way of [1, -1] as const)
      for (const { id } of DARES[valleyBeside(valley, way)])
        new Image().src = darePicture(id);
  }, [valley]);
  const { drops, allDrops } = standingIn(progress, valley);
  return (
    <Sheet
      title={VALLEYS[valley].name}
      isClear
      detail={
        <span
          className={`flex flex-col items-center gap-2.5 text-base leading-none font-semibold text-[#f4eee0]/85 sm:text-lg short:text-base ${LEGIBLE}`}
        >
          {drops} of {allDrops} drops
          <span className="short:hidden portrait:hidden">
            <ValleyDots valley={valley} />
          </span>
        </span>
      }
      foot={
        // Upright the pictures have the width, and the thumbs are down here.
        <div className="flex items-center gap-5 sm:gap-7 landscape:hidden">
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
        className="flex items-center justify-center gap-6 short:gap-3"
      >
        <span className="portrait:hidden">
          <Beside way={-1} onGo={go} />
        </span>
        <ol
          key={valley}
          className="fg-rise grid w-full max-w-[60rem] min-w-0 grid-cols-2 gap-x-3 gap-y-3 sm:gap-x-6 sm:gap-y-7 landscape:grid-cols-3 short:max-w-[42rem] short:gap-x-4 short:gap-y-2.5"
        >
          {DARES[valley].map((dare) => (
            <Card
              key={dare.id}
              dare={dare}
              progress={progress}
              onPick={onPick}
            />
          ))}
        </ol>
        <span className="portrait:hidden">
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

interface CardProps {
  dare: Dare;
  progress: Progress;
  onPick: (id: DareId) => void;
}

/** A picture to press; no frame round it. */
function Card({ dare, progress, onPick }: CardProps) {
  const drops = dropsOf(progress, dare);
  const best = progress.dares[dare.id];
  const swipes = best === 1 ? "1 swipe" : `${best} swipes`;
  return (
    <li>
      <button
        type="button"
        data-testid={`dare-${dare.id}`}
        data-drops={drops}
        aria-label={`${dare.name}. ${dare.ask} ${drops ? `${drops} of 3 drops, best ${swipes}` : "Not done yet"}`}
        onClick={() => onPick(dare.id)}
        className={`block w-full cursor-pointer rounded-2xl text-left short:rounded-xl ${PRESS} ${FOCUS}`}
      >
        <DarePicture dare={dare} />
        <span className="flex items-center justify-between gap-1.5 px-1 pt-1.5 sm:pt-2.5 short:pt-1">
          <span
            className={`${DISPLAY} min-w-0 truncate text-[.95rem] sm:text-2xl short:text-[.95rem] ${LEGIBLE}`}
          >
            {dare.name}
          </span>
          <span className="flex shrink-0">
            {[1, 2, 3].map((one) => (
              <DropIcon
                key={one}
                isFull={one <= drops}
                className="size-3.5 sm:size-6 short:size-3.5"
              />
            ))}
          </span>
        </span>
      </button>
    </li>
  );
}
