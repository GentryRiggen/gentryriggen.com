"use client";

import { useCallback, useEffect } from "react";
import { applyAudioSession } from "@/components/game-audio/audioSession";
import { tone } from "@/components/game-audio/primitives";
import { useResilientAudio } from "@/components/game-audio/useResilientAudio";
import { consoleSession, consoleSound } from "./consoleSound";

/** A gentle scale, so walking along the shelf plays a little tune. */
const SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];

export type ConsoleSound = "move" | "tab" | "launch" | "land" | "on";

interface ConsoleSounds {
  play: (sound: ConsoleSound, place?: number) => void;
  /** The sound button; call it from the tap, which is what iOS listens to. */
  setSoundOn: (isOn: boolean) => void;
}

/** The console's few sounds; silent until the first tap or key. */
export function useConsoleSounds(): ConsoleSounds {
  const audio = useResilientAudio({
    masterLevel: 0.9,
    session: consoleSession,
    isWanted: consoleSound.get,
  });
  // Hand the shared session back, so no other page inherits this one's.
  useEffect(() => () => applyAudioSession(), []);

  const play = useCallback(
    (sound: ConsoleSound, place = 0) => {
      const engine = consoleSound.get() ? audio.engine() : null;
      if (!engine) return;
      const start = engine.ctx.currentTime;
      /** With its octave: a phone's speaker hardly plays the low one. */
      const note = (freq: number, after: number, gain: number, last: number) =>
        [1, 2].forEach((octave) =>
          tone(engine, {
            type: octave === 1 ? "triangle" : "sine",
            start: start + after,
            duration: last,
            freq: freq * octave,
            gain: gain / octave,
            attack: 0.004,
          })
        );
      if (sound === "move") note(SCALE[place % SCALE.length], 0, 0.17, 0.24);
      else if (sound === "tab") note(440, 0, 0.14, 0.18);
      else if (sound === "land")
        [523.25, 783.99].forEach((f, i) => note(f, i * 0.07, 0.17, 0.4));
      else if (sound === "on")
        [523.25, 659.25, 783.99].forEach((f, i) =>
          note(f, i * 0.09, 0.17, 0.5)
        );
      else
        [261.63, 392, 523.25, 783.99].forEach((f, i) =>
          note(f, i * 0.075, 0.15, 0.7)
        );
    },
    [audio]
  );

  const setSoundOn = useCallback(
    (isOn: boolean) => {
      consoleSound.set(isOn);
      // A context keeps the session it was made in: always start afresh.
      audio.dispose();
      applyAudioSession(consoleSession());
      if (!isOn) return;
      audio.wake();
      play("on");
    },
    [audio, play]
  );

  return { play, setSoundOn };
}
