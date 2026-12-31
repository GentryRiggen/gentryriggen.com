import type { ReactNode } from "react";
import type { Progress } from "@/lib/floodgate/progress";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { FIND_IDS, VALLEY_IDS } from "@/lib/floodgate/types";
import { Chip, DISPLAY, Plate, Push } from "./kit";
import { FindIcon } from "./placeIcons";

interface TitleProps {
  progress: Progress | null;
  isReady: boolean;
  onPlay: () => void;
  onHold: () => void;
  onValleys: () => void;
  onFinds: () => void;
  /** Over the buttons: the one invitation to sign in. */
  children?: ReactNode;
}

/** The company's sign over a running valley, and one big thing to press. */
export default function Title({
  progress,
  isReady,
  onPlay,
  onHold,
  onValleys,
  onFinds,
  children,
}: TitleProps) {
  return (
    <div
      data-testid="title"
      className={`pointer-events-none absolute inset-0 flex flex-col items-start justify-between ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <Plate
        hasScrews
        className="mt-16 px-7 pt-5 pb-3.5 sm:mt-1 sm:px-9 sm:pt-7 sm:pb-5 short:mt-0 short:px-8 short:pt-4 short:pb-2"
      >
        <Chip className="-top-px -right-px h-6 w-8 -scale-x-100 sm:h-9 sm:w-12" />
        <Chip className="-bottom-px left-[22%] h-4 w-6 rotate-180 sm:h-5 sm:w-8" />
        {/* White glass above, and the water standing in the letters. */}
        <p
          aria-hidden="true"
          className={`${DISPLAY} bg-[linear-gradient(180deg,#f8f4e7_0_61%,#8fd3f7_61%_65%,#4aa9e2_65%)] bg-clip-text text-[5.6rem] leading-[0.95] text-transparent sm:text-[8.5rem] short:text-[5rem]`}
        >
          Floodgate
        </p>
      </Plate>
      <div className="flex w-full flex-col items-start gap-3">
        {children}
        <div className="flex w-full flex-wrap items-end gap-3 pb-1 sm:gap-4 sm:pb-4 short:pb-0">
          <Push
            tone="brass"
            size="xl"
            testId="play"
            onClick={onPlay}
            className={`w-full sm:mr-2 sm:min-h-28 sm:w-auto sm:min-w-72 sm:!text-7xl short:min-h-16 short:w-auto short:min-w-48 short:!text-5xl ${isReady ? "" : "opacity-70"}`}
          >
            <svg viewBox="0 0 24 24" className="h-[.62em]" aria-hidden="true">
              <path d="M5 2l17 10L5 22z" fill="currentColor" />
            </svg>
            Play
          </Push>
          <Push
            testId="hold-it"
            onClick={onHold}
            className="flex-1 !px-3 sm:min-h-16 sm:flex-none sm:!px-6"
          >
            Hold it!
          </Push>
          <Push
            testId="valleys"
            onClick={onValleys}
            className="flex-1 !px-3 sm:min-h-16 sm:flex-none sm:!px-6"
          >
            {VALLEY_IDS.length} valleys
          </Push>
          <Push
            testId="finds"
            label={`Finds: ${progress?.finds.length ?? 0} of ${FIND_IDS.length}`}
            onClick={onFinds}
            className="flex-1 !gap-2 !px-3 sm:min-h-16 sm:flex-none sm:!px-6"
          >
            <FindIcon id="trex" className="size-7 text-[#ffd36b]" />
            {progress?.finds.length ?? 0}/{FIND_IDS.length}
          </Push>
        </div>
      </div>
    </div>
  );
}
