"use client";

import Link from "next/link";
import { HARDPOINT_VERSION } from "@/lib/hardpoint/version";
import {
  playOnSilent,
  setPlayOnSilent,
} from "@/components/game-audio/audioSession";
import { hardpointChannels } from "../audio/sound";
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
      className="flex min-h-12 touch-manipulation items-center justify-between gap-2 rounded-xl px-2 text-base font-semibold text-[#e6edf0]/85 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]"
    >
      {label}
      <span
        aria-hidden="true"
        className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${
          isOn ? "bg-[#d97706]" : "bg-[#334155]"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-[#e6edf0] transition-transform ${
            isOn ? "translate-x-4" : ""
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
  const isOnSilent = playOnSilent.useValue();
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-settings-title"
      data-testid="hp-settings"
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0b0f14]/80 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="hp-rise my-6 flex w-full max-w-sm flex-col gap-3 rounded-3xl border-2 border-[#334155] bg-[#1a232d] p-5 shadow-[0_24px_60px_rgba(0,0,0,.6)]"
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id="hp-settings-title"
            className={`${DISPLAY} text-2xl font-black tracking-wide text-[#ffc145]`}
          >
            Settings
          </h2>
          <button
            type="button"
            data-testid="hp-settings-close"
            aria-label="Close settings"
            autoFocus
            onClick={onClose}
            className="flex size-11 touch-manipulation items-center justify-center rounded-xl text-xl font-bold text-[#7dd3fc] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]"
          >
            ✕
          </button>
        </div>
        <button
          type="button"
          data-testid="hp-howto-open"
          onClick={onHowTo}
          className={`${GHOST_BUTTON} min-h-12 text-base md:min-h-14 md:text-lg`}
        >
          How to play
        </button>
        <div className="flex flex-col">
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
          <Switch
            label="Sound"
            isOn={isSoundOn}
            testId="hp-sound"
            onToggle={() => hardpointChannels.effects.set(!isSoundOn)}
          />
          {isSoundOn && (
            <>
              <Switch
                label="Play on silent"
                isOn={isOnSilent}
                testId="hp-on-silent"
                onToggle={() => setPlayOnSilent(!isOnSilent)}
              />
              <p className="pb-1 text-xs leading-snug text-[#e6edf0]/60">
                {isOnSilent
                  ? "Sound plays with your iPhone on silent, and pauses your music or podcast."
                  : "Off: your iPhone's silent switch mutes the game too."}
              </p>
            </>
          )}
        </div>
        <Link
          href="/hardpoint/versions"
          data-testid="hp-whats-new"
          className="flex min-h-11 items-center justify-center text-sm font-semibold text-[#ffc145] underline decoration-[#d97706] underline-offset-4"
        >
          What&apos;s new · v{HARDPOINT_VERSION}
        </Link>
        {onStartOver && (
          <div className="mt-1 border-t-2 border-[#334155] pt-4">
            <button
              type="button"
              data-testid="hp-start-over"
              onClick={onStartOver}
              className={`${DISPLAY} min-h-12 w-full touch-manipulation rounded-2xl border-2 border-[#b91c1c]/70 text-base font-bold text-[#fca5a5] transition-colors active:bg-[#7f1d1d]/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]`}
            >
              Start over
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
