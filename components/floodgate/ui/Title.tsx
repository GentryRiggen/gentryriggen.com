"use client";

import { useEffect, type ReactNode } from "react";
import type { Progress } from "@/lib/floodgate/progress";
import { VALLEY_IDS, type ValleyId } from "@/lib/floodgate/types";
import { VALLEYS } from "@/lib/floodgate/valleys";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { useLatestKey } from "../useLatestKey";
import {
  CREAM,
  DISPLAY,
  DropIcon,
  FOCUS,
  GLASS,
  LEGIBLE,
  LineIcon,
  PRESS,
} from "./hud/kit";
import { sizeOf } from "./hud/names";
import { fetchDares } from "./pictures";
import { standingIn } from "./standing";
import TitleLetters from "./TitleLetters";
import { useSwipe, type Way } from "./useSwipe";
import ValleyDots from "./ValleyDots";

interface TitleProps {
  progress: Progress | null;
  isReady: boolean;
  /** The one that stands there now. */
  valley: ValleyId;
  /** Something lies over it: out of the way, and deaf to keys. */
  isCovered?: boolean;
  onValley: (id: ValleyId, way: Way) => void;
  /** The town being looked after stands there, and no old valley: what is
   * said of it. Null: one of the four, to dig about in. */
  town: { readonly name: string; readonly line: string } | null;
  /** On with the town. */
  onPlay: () => void;
  onDig: () => void;
  onDares: () => void;
  /** Between the town and the four valleys. */
  onTurn: () => void;
  /** The one invitation to sign in. */
  children?: ReactNode;
}

export const valleyBeside = (id: ValleyId, way: Way): ValleyId =>
  VALLEY_IDS[
    (VALLEY_IDS.indexOf(id) + way + VALLEY_IDS.length) % VALLEY_IDS.length
  ];

/** The name over a running valley. A swipe brings the next one. */
export default function Title({
  progress,
  isReady,
  valley,
  isCovered = false,
  onValley,
  town,
  onPlay,
  onDig,
  onDares,
  onTurn,
  children,
}: TitleProps) {
  const isTown = town !== null;
  const go = (way: Way) => onValley(valleyBeside(valley, way), way);
  const swipe = useSwipe(go);
  useEffect(() => {
    if (isReady && !isTown) fetchDares(valley);
  }, [isReady, isTown, valley]);
  useLatestKey((e) => {
    if (isCovered || isTown) return;
    if (e.key === "ArrowLeft") go(-1);
    else if (e.key === "ArrowRight") go(1);
  });
  const now = progress && standingIn(progress, valley);
  /** Of this valley's dares, or beside the town of them all. */
  const drops =
    progress &&
    (isTown ? [...VALLEY_IDS] : [valley]).reduce<{ won: number; all: number }>(
      (sum, id) => {
        const { drops: won, allDrops } = standingIn(progress, id);
        return { won: sum.won + won, all: sum.all + allDrops };
      },
      { won: 0, all: 0 }
    );
  return (
    <div
      data-testid="title"
      className={`absolute inset-0 transition-opacity duration-200 ${isCovered ? "invisible opacity-0" : ""}`}
    >
      {/* Only enough dark for the words to stand on. */}
      <span
        aria-hidden="true"
        // safe-area-ok: a shade over the picture
        className="pointer-events-none absolute inset-x-0 top-0 h-2/5 bg-[linear-gradient(180deg,rgba(8,10,12,.32),rgba(8,10,12,0))]"
      />
      <span
        aria-hidden="true"
        // safe-area-ok: a shade over the picture
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(0deg,rgba(8,10,12,.6),rgba(8,10,12,0))]"
      />
      <div
        data-testid="title-swipe"
        {...(isTown ? {} : swipe)}
        // safe-area-ok: takes the swipe, shows nothing
        className="absolute inset-0 touch-none"
      />
      <div
        className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-between ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        {/* On a phone level with the menu's button, which it leaves room. */}
        <TitleLetters
          valley={valley}
          className="mt-1 w-[56vw] max-w-60 sm:mt-6 sm:w-[66vw] sm:max-w-[42rem] short:mt-0 short:w-60"
        />
        <div className="flex w-full flex-col items-center gap-2 sm:gap-6 sm:pb-5 short:gap-0.5 short:pb-0">
          {children}
          <div
            aria-live="polite"
            className={`flex flex-col items-center gap-1.5 text-center text-[#f4eee0] sm:gap-2.5 short:flex-row short:items-baseline short:gap-3 ${LEGIBLE}`}
          >
            <p
              data-testid="title-valley"
              className={`${DISPLAY} text-3xl sm:text-6xl short:text-2xl`}
            >
              {town ? town.name : VALLEYS[valley].name}
            </p>
            <p className="min-h-5 text-base leading-tight font-semibold sm:text-lg short:text-sm">
              {town
                ? town.line
                : now &&
                  `${sizeOf(now.folk)}. ${now.awake} of ${now.places} awake.`}
            </p>
            {!isTown && (
              <span className="short:hidden">
                <ValleyDots valley={valley} />
              </span>
            )}
          </div>
          <div className="pointer-events-auto relative grid w-full max-w-sm grid-cols-[1fr_auto_1fr] items-stretch sm:max-w-[34rem] sm:grid-cols-[1fr_1.15fr_1fr] sm:p-1.5 short:max-w-md short:grid-cols-[1fr_auto_1fr] short:p-0">
            <span
              aria-hidden="true"
              // safe-area-ok: the glass under the three
              className={`pointer-events-none absolute inset-0 hidden rounded-full sm:block short:hidden ${GLASS}`}
            />
            {town ? (
              <Side name="Just dig" testId="just-dig" onClick={onTurn}>
                Four valleys
              </Side>
            ) : (
              <Side name="My town" testId="my-town" onClick={onTurn}>
                Keep them dry
              </Side>
            )}
            <button
              type="button"
              data-testid="play"
              onClick={town ? onPlay : onDig}
              className={`relative min-h-12 cursor-pointer rounded-full px-9 pt-0.5 text-3xl sm:min-h-[4.75rem] sm:px-0 sm:text-5xl short:min-h-11 short:px-9 short:text-2xl ${DISPLAY} ${CREAM} ${PRESS} ${FOCUS} ${isReady ? "" : "opacity-60"}`}
            >
              {town ? "Play" : "Dig"}
            </button>
            <Side
              name="Dares"
              testId="dares"
              onClick={onDares}
              label={
                drops === null
                  ? ""
                  : `Dares: ${drops.won} of ${drops.all} drops`
              }
            >
              <DropIcon isFull={!!drops?.won} className="size-4" />
              {drops?.won ?? 0} of {drops?.all ?? 18}
            </Side>
          </div>
        </div>
      </div>
      {!isTown &&
        ([-1, 1] as const).map((way) => (
          <button
            key={way}
            type="button"
            aria-label={way < 0 ? "Valley before" : "Next valley"}
            data-testid={way < 0 ? "valley-before" : "valley-next"}
            onClick={() => go(way)}
            className={`absolute top-1/2 grid h-20 w-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-[#f4eee0] sm:h-24 sm:w-14 short:h-20 short:w-11 drop-shadow-[0_0_6px_rgba(8,10,12,.8)] ${way < 0 ? "left-[max(0.25rem,env(safe-area-inset-left))]" : "right-[max(0.25rem,env(safe-area-inset-right))]"} ${PRESS} ${FOCUS}`}
          >
            <LineIcon
              is={way < 0 ? "back" : "next"}
              className="size-7 sm:size-10 short:size-7"
            />
          </button>
        ))}
    </div>
  );
}

interface SideProps {
  name: string;
  /** Where the name alone wouldn't say enough. */
  label?: string;
  testId: string;
  onClick: () => void;
  children: ReactNode;
}

function Side({ name, label, testId, onClick, children }: SideProps) {
  return (
    <button
      type="button"
      aria-label={label || name}
      data-testid={testId}
      onClick={onClick}
      className={`relative flex min-h-11 min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[#f4eee0] sm:gap-1 ${PRESS} ${FOCUS}`}
    >
      <span
        className={`${DISPLAY} ${LEGIBLE} text-xl sm:text-3xl short:text-xl`}
      >
        {name}
      </span>
      <span className="flex h-4 items-center gap-1 text-sm leading-none font-semibold whitespace-nowrap text-[#f4eee0]/85 sm:text-base short:text-sm">
        {children}
      </span>
    </button>
  );
}
