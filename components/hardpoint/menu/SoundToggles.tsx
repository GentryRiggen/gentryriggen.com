"use client";

import { Music, Volume2, VolumeX } from "lucide-react";
import { hardpointChannels } from "../audio/sound";
import { TEXT_BUTTON } from "./look";

const BUTTON = `${TEXT_BUTTON} flex size-11 shrink-0 items-center justify-center hp-big:size-14`;
const ICON = "size-6 hp-big:size-7";

/**
 * Music and sound effects, one tap each (0.40.0): beside the gear on the
 * title, and over a battle in the pause menu. Off is dimmed and struck out. The
 * same settings as the gear's sheet.
 */
export default function SoundToggles() {
  const isMusicOn = hardpointChannels.music.useValue();
  const isSoundOn = hardpointChannels.effects.useValue();
  const Speaker = isSoundOn ? Volume2 : VolumeX;
  return (
    <>
      <button
        type="button"
        aria-pressed={isMusicOn}
        aria-label="Music"
        data-testid="hp-music-quick"
        onClick={() => hardpointChannels.music.set(!isMusicOn)}
        className={`${BUTTON} ${isMusicOn ? "text-white" : ""}`}
      >
        <span className={`relative ${isMusicOn ? "" : "opacity-60"}`}>
          <Music aria-hidden="true" strokeWidth={1.75} className={ICON} />
          {!isMusicOn && (
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className={`${ICON} absolute inset-0`}
            >
              <path
                d="M3 3l18 18"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          )}
        </span>
      </button>
      <button
        type="button"
        aria-pressed={isSoundOn}
        aria-label="Sound effects"
        data-testid="hp-sound-quick"
        onClick={() => hardpointChannels.effects.set(!isSoundOn)}
        className={`${BUTTON} ${isSoundOn ? "text-white" : ""}`}
      >
        <Speaker
          aria-hidden="true"
          strokeWidth={1.75}
          className={`${ICON} ${isSoundOn ? "" : "opacity-60"}`}
        />
      </button>
    </>
  );
}
