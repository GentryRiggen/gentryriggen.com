"use client";

import { useCallback } from "react";
import { createChannelSettings } from "@/components/game-audio/channels";
import { tone } from "@/components/game-audio/primitives";
import { useResilientAudio } from "@/components/game-audio/useResilientAudio";

export const consoleSound = createChannelSettings("games").effects;

/** A gentle scale, so walking along the shelf plays a little tune. */
const SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];

export type ConsoleSound = "move" | "tab" | "launch" | "land";

/** The console's few soft sounds; silent until the first tap or key. */
export function useConsoleSounds(): (
  sound: ConsoleSound,
  place?: number
) => void {
  const audio = useResilientAudio({ masterLevel: 0.5 });
  return useCallback(
    (sound, place = 0) => {
      const engine = consoleSound.get() ? audio.engine() : null;
      if (!engine) return;
      const start = engine.ctx.currentTime;
      const note = (freq: number, after: number, gain: number, last: number) =>
        tone(engine, {
          type: "triangle",
          start: start + after,
          duration: last,
          freq,
          gain,
          attack: 0.004,
          filter: { type: "lowpass", freq: 2600, q: 0.4 },
        });
      if (sound === "move") note(SCALE[place % SCALE.length], 0, 0.11, 0.16);
      else if (sound === "tab") note(329.63, 0, 0.09, 0.12);
      else if (sound === "land")
        [523.25, 783.99].forEach((f, i) => note(f, i * 0.07, 0.13, 0.35));
      else
        [261.63, 392, 523.25, 783.99].forEach((f, i) =>
          note(f, i * 0.075, 0.14, 0.7)
        );
    },
    [audio]
  );
}
