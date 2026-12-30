import type { ReactNode } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { Kid } from "@/lib/quiz/api";
import Dunno, { type Pose } from "./Dunno";
import Heading from "./Heading";
import { SpeakerIcon } from "./icons";
import { BIG_BUTTON, DISPLAY, KID_FILL, READING, shown, SLAB } from "./look";
import { useStray } from "./useStray";

interface DoneScreenProps {
  kid: Kid;
  pose: Pose;
  title: string;
  /** In reading size, under it. */
  children: ReactNode;
  action?: { words: string; isBusy: boolean; onPress: () => void };
  /** Reads it all out again. */
  onHear: () => void;
  onLeave: () => void;
}

/** The screens before and after a round: Dunno, a few words, one thing to do. */
export default function DoneScreen({
  kid,
  pose,
  title,
  children,
  action,
  onHear,
  onLeave,
}: DoneScreenProps) {
  const isStray = useStray();
  const unlessStray = (go: () => void) => () => {
    if (!isStray()) go();
  };
  return (
    <div
      className={`flex h-full flex-col overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex shrink-0 justify-end">
        <button
          type="button"
          onClick={unlessStray(onLeave)}
          className={`${DISPLAY} inline-flex min-h-14 max-w-full items-center gap-3 rounded-full px-3 text-xl font-semibold text-dunno-ink`}
        >
          <span
            aria-hidden="true"
            className={`size-6 shrink-0 rounded-full border-[3px] border-dunno-ink ${KID_FILL[kid.color]}`}
          />
          <span className="truncate">Not {shown(kid.name)}?</span>
        </button>
      </div>
      <div className="dunno-rise m-auto flex max-w-xl flex-col items-center gap-6 py-6 text-center">
        <Dunno pose={pose} className="w-48 sm:w-56" />
        <Heading
          className={`${DISPLAY} text-5xl leading-[1.05] font-extrabold text-dunno-ink sm:text-6xl`}
        >
          {title}
        </Heading>
        <div
          className={`${READING} flex flex-col gap-4 text-2xl leading-normal text-dunno-ink`}
        >
          {children}
        </div>
        {/* Side by side, so the way on is never below the edge. */}
        <div className="mt-3 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={onHear}
            aria-label="Hear it again"
            className={`${SLAB} flex size-20 shrink-0 items-center justify-center rounded-full bg-dunno-shade text-dunno-ink`}
          >
            <SpeakerIcon className="size-10" />
          </button>
          <button
            type="button"
            disabled={action?.isBusy}
            onClick={unlessStray(action ? action.onPress : onLeave)}
            className={`${BIG_BUTTON} disabled:bg-dunno-soft`}
          >
            {!action ? "Okay" : action.isBusy ? "One moment…" : action.words}
          </button>
        </div>
      </div>
    </div>
  );
}
