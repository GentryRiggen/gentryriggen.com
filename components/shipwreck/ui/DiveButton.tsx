"use client";

import Icon from "./Icon";
import { FOCUS } from "./styles";

interface DiveButtonProps {
  /** Dive to her (the game starts the dive and counts it). */
  onDive: () => void;
}

/**
 * The big round Dive button on the right rail (spec R24): where the Walk
 * button sits, once the story is over and she rests on the floor (the
 * rail shows it instead of Walk). One tap dives the little sub down to
 * her wreck.
 */
export default function DiveButton({ onDive }: DiveButtonProps) {
  return (
    <div className="relative grid size-20 place-items-center self-end">
      <button
        type="button"
        aria-label="Dive to the wreck"
        data-testid="shipwreck-dive-rail"
        onClick={onDive}
        className={`pointer-events-auto relative grid size-20 shrink-0 touch-manipulation place-items-center rounded-full border-2 border-cyan-100 bg-cyan-400 text-slate-950 shadow-lg shadow-black/50 active:scale-95 dark:border-cyan-100 dark:bg-cyan-400 dark:text-slate-950 ${FOCUS}`}
      >
        <span className="flex flex-col items-center">
          <Icon name="dive" className="size-10" />
          <span aria-hidden="true" className="text-sm font-bold leading-none">
            Dive
          </span>
        </span>
      </button>
    </div>
  );
}
