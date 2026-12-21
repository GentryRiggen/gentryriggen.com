"use client";

import { useEffect } from "react";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import { BACKDROP, DANGER_BUTTON, HEADING, MUTED, SHEET } from "./look";
import SoundToggles from "./SoundToggles";

interface PauseMenuProps {
  /** The training fight this is, under "Paused" (0.52.0). */
  training?: string;
  /** Any other line under "Paused" (the Scrapyard run, 0.90.0). */
  note?: string;
  onResume: () => void;
  /** Off to the title; the battle is saved and waits there. */
  onMainMenu: () => void;
  onHowTo: () => void;
  /** Asks first (the caller's confirm). Left out once the battle is over. */
  onGiveUp?: () => void;
}

/**
 * The battle's pause menu (0.41.0): carry on, leave for the main menu with
 * the battle kept, How to play, or give up. Tapping outside resumes.
 */
export default function PauseMenu({
  training,
  note,
  onResume,
  onMainMenu,
  onHowTo,
  onGiveUp,
}: PauseMenuProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onResume();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onResume]);

  const quiet = `${GHOST_BUTTON} ${DISPLAY} min-h-14 w-full text-2xl`;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-pause-title"
      data-testid="hp-pause-menu"
      onClick={onResume}
      className={`${BACKDROP} overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className={`${SHEET} hp-rise my-auto flex h-fit w-full max-w-sm flex-col gap-3 [@media(max-height:480px)]:gap-2 [@media(max-height:480px)]:p-4`}
      >
        <div className="-mr-3 flex items-center">
          <div className="min-w-0 flex-1">
            <h2 id="hp-pause-title" className={`${HEADING} text-4xl`}>
              Paused
            </h2>
            {training && (
              <p data-testid="hp-pause-training" className={`text-sm ${MUTED}`}>
                Training. {training}
              </p>
            )}
            {note && (
              <p data-testid="hp-pause-note" className={`text-sm ${MUTED}`}>
                {note}
              </p>
            )}
          </div>
          <SoundToggles />
        </div>
        <button
          type="button"
          autoFocus
          data-testid="hp-resume"
          onClick={onResume}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 w-full text-[1.75rem] leading-none font-semibold`}
        >
          Resume
        </button>
        <div>
          <button
            type="button"
            data-testid="hp-main-menu"
            aria-describedby="hp-main-menu-note"
            onClick={onMainMenu}
            className={quiet}
          >
            Main menu
          </button>
          <p
            id="hp-main-menu-note"
            className={`pt-1.5 text-center text-sm ${MUTED}`}
          >
            Your battle is saved.
          </p>
        </div>
        <button
          type="button"
          data-testid="hp-howto-open"
          onClick={onHowTo}
          className={quiet}
        >
          How to play
        </button>
        {onGiveUp && (
          <button
            type="button"
            data-testid="hp-give-up"
            onClick={onGiveUp}
            className={`${DANGER_BUTTON} min-h-12 w-full text-xl`}
          >
            Give up
          </button>
        )}
      </div>
    </div>
  );
}
