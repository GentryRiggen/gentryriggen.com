import type { ReactNode } from "react";
import { SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { Kid } from "@/lib/quiz/api";
import type { Doodle } from "@/lib/quiz/doodles";
import Dunno, { type Pose } from "./Dunno";
import Heading from "./Heading";
import { GoIcon, SpeakerIcon } from "./icons";
import { GoButton, QuietButton } from "./ink/Buttons";
import Floor from "./ink/Floor";
import { DISPLAY, EDGES, FLOOR, READING, shown } from "./look";
import Taught from "./Taught";
import { useStray } from "./useStray";

interface HomeSceneProps {
  kid: Kid;
  pose: Pose;
  title: string;
  /** Under it, in reading size. */
  children: ReactNode;
  /** What they taught Dunno the last time. */
  drawings: Doodle[];
  /** From their grown-up: it is there instead. */
  note?: string;
  /** Sets from their grown-up, there as well. */
  cards?: ReactNode;
  action?: { words: string; isBusy: boolean; onPress: () => void };
  /** Something else to do here, beside the round: a game, always open. */
  play?: ReactNode;
  /** On board their boat, where the function knows of one. */
  boat?: ReactNode;
  /** Reads it all out again. */
  onHear: () => void;
  onLeave: () => void;
  /** Another color. */
  onInk: () => void;
}

/** For whoever isn't this child. */
export function NotMe({ kid, onLeave }: { kid: Kid; onLeave: () => void }) {
  return (
    <QuietButton
      onClick={onLeave}
      className="max-w-[46vw] shrink-0 self-end sm:max-w-xs"
    >
      <span className="truncate">Not {shown(kid.name)}?</span>
    </QuietButton>
  );
}

/** Home: who it is, one thing to do, and what there is from their grown-up. */
export default function HomeScene({
  kid,
  pose,
  title,
  children,
  drawings,
  note,
  cards,
  action,
  play,
  boat,
  onHear,
  onLeave,
  onInk,
}: HomeSceneProps) {
  const isStray = useStray();
  const unlessStray = (go: () => void) => () => {
    if (!isStray()) go();
  };
  return (
    <div
      className={`relative isolate flex h-full flex-col overflow-y-auto ${FLOOR} ${SAFE_TOP}`}
    >
      <div
        className={`flex justify-end gap-2.5 pt-1 sm:gap-3 sm:pt-2 ${EDGES}`}
      >
        <QuietButton
          onClick={unlessStray(onInk)}
          aria-label="Change my color"
          className="mr-auto shrink-0"
        >
          <span
            aria-hidden="true"
            className="size-7 rounded-full bg-dunno-body sm:size-8"
          />
          <span className="hidden sm:inline">My color</span>
        </QuietButton>
        {boat}
        <NotMe kid={kid} onLeave={unlessStray(onLeave)} />
      </div>
      <div
        className={`mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-8 py-6 sm:gap-12 dunno-wide:max-w-6xl dunno-wide:flex-row dunno-wide:items-center dunno-wide:gap-14 dunno-low:py-3 ${EDGES}`}
      >
        <div className="flex flex-col gap-5 sm:gap-7 dunno-wide:flex-[1.15] dunno-low:gap-4">
          <Dunno
            pose={pose}
            className="w-20 sm:w-32 dunno-low:sm:w-20 dunno-short:hidden"
          />
          <div>
            <Heading
              className={`${DISPLAY} text-[2.4rem] leading-[1.1] font-semibold tracking-tight sm:text-6xl dunno-low:sm:text-5xl`}
            >
              {title}
            </Heading>
            <div
              className={`${READING} mt-3 flex max-w-xl flex-col gap-2 text-xl leading-snug sm:mt-4 sm:text-[1.7rem] dunno-low:sm:text-2xl`}
            >
              {children}
            </div>
          </div>
        </div>
        <Taught
          drawings={drawings}
          note={note}
          cards={cards}
          className="w-full dunno-wide:flex-1"
        />
      </div>
      <Floor className={`pt-4 ${EDGES}`}>
        <div className="flex items-stretch justify-center gap-3 pb-1 sm:gap-5">
          <QuietButton
            onClick={onHear}
            aria-label="Hear it again"
            className="w-18 shrink-0 sm:w-22"
          >
            <SpeakerIcon className="size-9" />
          </QuietButton>
          <GoButton
            disabled={action?.isBusy}
            onClick={unlessStray(action ? action.onPress : onLeave)}
            className={`flex-1 px-4! sm:max-w-md sm:text-[2rem]! ${
              play ? "text-xl!" : "text-2xl!"
            }`}
          >
            {!action ? "Okay" : action.isBusy ? "One moment…" : action.words}
            {action && !action.isBusy && (
              <GoIcon
                className={`size-9 shrink-0 sm:size-11 ${
                  play ? "hidden sm:block" : ""
                }`}
              />
            )}
          </GoButton>
          {play}
        </div>
      </Floor>
    </div>
  );
}
