import type { ReactNode } from "react";
import { SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { Kid } from "@/lib/quiz/api";
import type { Doodle } from "@/lib/quiz/doodles";
import Dunno, { type Pose } from "./Dunno";
import Heading from "./Heading";
import HungLine from "./HungLine";
import { GoIcon, SpeakerIcon } from "./icons";
import { GoButton, QuietButton } from "./ink/Buttons";
import Drawn from "./ink/Drawn";
import Says from "./ink/Says";
import { Bottle, Floor, Grass } from "./ink/Scenery";
import { DISPLAY, EDGES, FLOOR, HAND, READING, shown, SLAB } from "./look";
import { useStray } from "./useStray";

interface HomeSceneProps {
  kid: Kid;
  pose: Pose;
  title: string;
  /** Under it, in reading size. */
  children: ReactNode;
  /** What hangs on his line. */
  drawings: Doodle[];
  /** From their grown-up: it hangs there instead. */
  note?: string;
  /** Sets from their grown-up, on the line as well. */
  cards?: ReactNode;
  action?: { words: string; isBusy: boolean; onPress: () => void };
  /** Something else to do here, beside the round: a game, always open. */
  play?: ReactNode;
  /** On board their boat, where the function knows of one. */
  boat?: ReactNode;
  /** Reads it all out again. */
  onHear: () => void;
  onLeave: () => void;
  /** Another ink for him. */
  onInk: () => void;
}

/** For whoever isn't this child. */
export function NotMe({ kid, onLeave }: { kid: Kid; onLeave: () => void }) {
  return (
    <QuietButton
      onClick={onLeave}
      className="max-w-[60vw] shrink-0 self-end sm:max-w-xs"
    >
      <span
        aria-hidden="true"
        className="size-5 shrink-0 rounded-full border-[3px] border-dunno-ink bg-dunno-body"
      />
      <span className="truncate">Not {shown(kid.name)}?</span>
    </QuietButton>
  );
}

/**
 * Where he lives: his bottle, his line, and one thing to do. There is room by
 * the button, on an iPad, for a notebook and a note from a grown-up.
 */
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
        className={`flex flex-1 flex-col gap-4 sm:gap-8 dunno-wide:grid dunno-wide:grid-cols-[1fr_1.25fr] dunno-wide:grid-rows-[auto_1fr] dunno-wide:gap-x-14 dunno-wide:gap-y-4 ${EDGES}`}
      >
        <div className="flex justify-end gap-3 dunno-wide:col-start-2 dunno-wide:row-start-1">
          {boat}
          <NotMe kid={kid} onLeave={unlessStray(onLeave)} />
        </div>
        <Says
          dunnoIs="below"
          className="px-6 py-5 dunno-wide:z-10 sm:self-start sm:px-9 sm:py-7 dunno-wide:col-start-1 dunno-wide:row-start-1 dunno-wide:row-end-3 dunno-low:sm:py-5"
        >
          <Heading
            className={`${DISPLAY} text-[2.1rem] leading-[1.08] font-extrabold sm:text-5xl`}
          >
            {title}
          </Heading>
          <div
            className={`${READING} mt-2 flex max-w-xl flex-col gap-2 text-lg leading-snug sm:mt-3 sm:text-[1.5rem]`}
          >
            {children}
          </div>
        </Says>
        {/* On an iPad held up he stands under the line, between its posts. */}
        <div className="grid flex-1 grid-cols-[minmax(0,1fr)] dunno-wide:contents">
          <HungLine
            drawings={drawings}
            note={note}
            cards={cards}
            className={`col-start-1 row-start-1 mt-3 dunno-wide:col-start-2 dunno-wide:row-start-2 dunno-wide:mt-2 dunno-wide:min-h-52 dunno-wide:pb-0 ${
              note || cards ? "pb-36 sm:pb-64" : "min-h-72 sm:min-h-[30rem]"
            }`}
          />
          <div className="col-start-1 row-start-1 flex items-end justify-center gap-3 self-end sm:gap-6 dunno-wide:col-start-1 dunno-wide:row-start-2 dunno-wide:justify-start">
            <button
              type="button"
              onClick={unlessStray(onInk)}
              aria-label="Change my ink"
              className={`${SLAB} relative -mb-1 w-28 shrink-0 sm:w-52 dunno-low:sm:w-40`}
            >
              <Bottle className="w-full" />
              <span
                aria-hidden="true"
                className={`${HAND} absolute top-[36%] left-1/2 isolate w-max -translate-x-1/2 -rotate-3 px-2.5 text-base leading-snug text-dunno-ink sm:px-4 sm:py-1 sm:text-2xl`}
              >
                <Drawn fill="fill-dunno-page" pen={2.5} corner={7} wobble={1} />
                my ink
              </span>
            </button>
            <Dunno pose={pose} className="w-28 sm:w-48 dunno-low:sm:w-40" />
          </div>
        </div>
      </div>
      <Floor className={`pt-4 ${EDGES}`}>
        <Grass className="absolute -top-5 right-[7%]" />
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
            className={`flex-1 px-4! sm:max-w-md sm:text-4xl! ${
              play ? "text-xl!" : "text-2xl!"
            }`}
          >
            {!action ? "Okay" : action.isBusy ? "One moment…" : action.words}
            {action && !action.isBusy && (
              <GoIcon
                className={`size-9 shrink-0 sm:size-12 ${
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
