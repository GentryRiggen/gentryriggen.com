"use client";

import Link from "next/link";
import { HARDPOINT_VERSION } from "@/lib/hardpoint/version";
import {
  playOnSilent,
  setPlayOnSilent,
} from "@/components/game-audio/audioSession";
import { hardpointChannels } from "../audio/sound";
import {
  BACKDROP,
  DANGER_BUTTON,
  FOCUS,
  HEADING,
  SHEET,
  TEXT_BUTTON,
} from "./look";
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
  /**
   * Asks first (the caller's confirm), then wipes the save. Left out while
   * the save can't be written (Start over wouldn't stick).
   */
  onStartOver?: () => void;
  onClose: () => void;
}

interface SwitchProps {
  label: string;
  isOn: boolean;
  testId: string;
  onToggle: () => void;
}

/** A setting's on/off switch. */
function Switch({ label, isOn, testId, onToggle }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      data-testid={testId}
      onClick={onToggle}
      className={`flex min-h-14 touch-manipulation items-center justify-between gap-2 border-b border-[#262b33] text-left text-base ${FOCUS}`}
    >
      {label}
      <span
        aria-hidden="true"
        className={`relative h-6 w-11 shrink-0 rounded-[2px] border transition-colors ${
          isOn
            ? "border-[var(--hp-neon,#e4ff1a)] bg-[var(--hp-neon,#e4ff1a)]"
            : "border-[#3a414c] bg-black"
        }`}
      >
        <span
          className={`absolute top-[3px] left-[3px] h-4 w-4 rounded-[1px] transition-transform ${
            isOn ? "translate-x-5 bg-black" : "bg-[#98a2b0]"
          }`}
        />
      </span>
    </button>
  );
}

/**
 * The gear's sheet (0.24.0): How to play, the switches, What's new, and
 * Start over last, set apart in red. Tapping outside closes it.
 */
export default function SettingsSheet({
  isQuickEnemy,
  isChatterOn,
  onToggleQuick,
  onToggleChatter,
  onHowTo,
  onStartOver,
  onClose,
}: SettingsSheetProps) {
  const isSoundOn = hardpointChannels.effects.useValue();
  const isMusicOn = hardpointChannels.music.useValue();
  const isOnSilent = playOnSilent.useValue();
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
          data-testid="hp-howto-open"
          onClick={onHowTo}
          className={`${GHOST_BUTTON} ${DISPLAY} min-h-12 text-xl`}
        >
          How to play
        </button>
        <div className="flex flex-col border-t border-[#262b33]">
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
          {(isSoundOn || isMusicOn) && (
            <>
              <Switch
                label="Play on silent"
                isOn={isOnSilent}
                testId="hp-on-silent"
                onToggle={() => setPlayOnSilent(!isOnSilent)}
              />
              <p className="border-b border-[#262b33] py-2 text-sm leading-snug text-[#98a2b0]">
                {isOnSilent
                  ? "Sound plays with your iPhone on silent, and pauses your music or podcast."
                  : "Off: your iPhone's silent switch mutes the game too."}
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
        <Link
          href="/hardpoint/versions"
          data-testid="hp-whats-new"
          className={`${TEXT_BUTTON} flex min-h-11 items-center justify-between text-base`}
        >
          What&apos;s new
          <span className="text-sm text-[#98a2b0]">v{HARDPOINT_VERSION}</span>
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
