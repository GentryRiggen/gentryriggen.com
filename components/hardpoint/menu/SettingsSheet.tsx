"use client";

import Link from "next/link";
import { HARDPOINT_VERSION } from "@/lib/hardpoint/version";
import {
  canPlayOnSilent,
  hardpointOnSilent,
  setHardpointOnSilent,
} from "../audio/onSilent";
import { hardpointChannels } from "../audio/sound";
import OfflineLine from "../offline/OfflineLine";
import Switch from "./Switch";
import { BACKDROP, DANGER_BUTTON, HEADING, SHEET, TEXT_BUTTON } from "./look";
import {
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";

interface SettingsSheetProps {
  isQuickEnemy: boolean;
  /** Commanders talk in battle. */
  isChatterOn: boolean;
  onToggleQuick: () => void;
  onToggleChatter: () => void;
  onHowTo: () => void;
  /** Your account (0.54.0): the email signed in with, or null. */
  email: string | null;
  onAccount: () => void;
  /** Plays the opening again (0.87.0), from anywhere, any time. */
  onOpening: () => void;
  /** Opens the training screen (0.49.0), while you are in training. */
  onTraining?: () => void;
  /**
   * Asks first (the caller's confirm), then wipes the save. Left out while
   * the save can't be written (Start over wouldn't stick).
   */
  onStartOver?: () => void;
  onClose: () => void;
}

/**
 * The gear's sheet (0.24.0): your account, How to play, Training
 * while you are in it, Watch the opening (0.87.0), the switches, offline play (0.85.0), What's new, and
 * Start over last, set apart in red. Tapping outside closes it.
 */
export default function SettingsSheet({
  isQuickEnemy,
  isChatterOn,
  onToggleQuick,
  onToggleChatter,
  onHowTo,
  email,
  onAccount,
  onOpening,
  onTraining,
  onStartOver,
  onClose,
}: SettingsSheetProps) {
  const isSoundOn = hardpointChannels.effects.useValue();
  const isMusicOn = hardpointChannels.music.useValue();
  const isOnSilent = hardpointOnSilent.useValue();
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-settings-title"
      data-testid="hp-settings"
      onClick={onClose}
      className={`${BACKDROP} overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className={`${SHEET} hp-rise my-auto flex h-fit w-full max-w-sm flex-col gap-4`}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="hp-settings-title" className={`${HEADING} text-4xl`}>
            Settings
          </h2>
          <button
            type="button"
            data-testid="hp-settings-close"
            aria-label="Close settings"
            autoFocus
            onClick={onClose}
            className={`${TEXT_BUTTON} -mr-3 flex size-11 items-center justify-center`}
          >
            <CloseIcon />
          </button>
        </div>
        <button
          type="button"
          data-testid="hp-account-open"
          onClick={onAccount}
          className={`${GHOST_BUTTON} flex min-h-14 flex-col justify-center px-4 py-2 text-left`}
        >
          <span className={`${DISPLAY} text-xl leading-tight`}>
            {email ? "Your account" : "Sign in"}
          </span>
          <span className="w-full truncate text-sm font-normal text-[#a9b4c2]">
            {email ?? "Keep your game safe, on all your devices"}
          </span>
        </button>
        <button
          type="button"
          data-testid="hp-howto-open"
          onClick={onHowTo}
          className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 text-xl`}
        >
          How to play
        </button>
        {onTraining && (
          <button
            type="button"
            data-testid="hp-training-open"
            onClick={onTraining}
            className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 text-xl`}
          >
            Training
          </button>
        )}
        <button
          type="button"
          data-testid="hp-settings-opening"
          onClick={onOpening}
          className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 text-xl`}
        >
          Watch the opening
        </button>
        <div className="flex flex-col border-t border-white/15">
          <Switch
            label="Music"
            isOn={isMusicOn}
            testId="hp-music"
            onToggle={() => hardpointChannels.music.set(!isMusicOn)}
          />
          <Switch
            label="Sound effects"
            isOn={isSoundOn}
            testId="hp-sound"
            onToggle={() => hardpointChannels.effects.set(!isSoundOn)}
          />
          {(isSoundOn || isMusicOn) && canPlayOnSilent() && (
            <>
              <Switch
                label="Play on silent"
                isOn={isOnSilent}
                testId="hp-on-silent"
                onToggle={() => setHardpointOnSilent(!isOnSilent)}
              />
              <p
                data-testid="hp-on-silent-hint"
                className="border-b border-white/15 py-2 text-sm leading-snug text-[#a9b4c2]"
              >
                {isOnSilent
                  ? "On: sound plays even with your iPhone on silent, and pauses your music. Turn it off to let the silent switch mute the game."
                  : "Off: the silent switch mutes the game, and your music keeps playing."}
              </p>
            </>
          )}
          <Switch
            label="Quick enemy turns"
            isOn={isQuickEnemy}
            testId="hp-quick"
            onToggle={onToggleQuick}
          />
          <Switch
            label="Commander chatter"
            isOn={isChatterOn}
            testId="hp-chatter"
            onToggle={onToggleChatter}
          />
        </div>
        <OfflineLine />
        <Link
          href="/hardpoint/versions"
          data-testid="hp-whats-new"
          className={`${TEXT_BUTTON} flex min-h-11 items-center justify-between text-base`}
        >
          What&apos;s new
          <span className="text-sm text-[#a9b4c2]">v{HARDPOINT_VERSION}</span>
        </Link>
        {onStartOver && (
          <button
            type="button"
            data-testid="hp-start-over"
            onClick={onStartOver}
            className={`${DANGER_BUTTON} min-h-12 w-full text-xl`}
          >
            Start over
          </button>
        )}
      </div>
    </div>
  );
}

/** A thin cross. */
function CloseIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-5">
      <path
        d="M2.5 2.5l11 11M13.5 2.5l-11 11"
        stroke="currentColor"
        strokeWidth={1.4}
      />
    </svg>
  );
}
