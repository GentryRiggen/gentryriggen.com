import { useCallback, useEffect } from "react";
import { noise, type VoiceEngine } from "@/components/game-audio/primitives";
import { playCue } from "../audio/voices";

export type BeachSound = "find" | "bag" | "all" | "squeak" | "brush" | "weed";

/** A wave runs up the sand and hisses back out this often (ms). */
const WAVE_MS = 5600;

function wave(e: VoiceEngine): void {
  const t = e.ctx.currentTime + 0.02;
  noise(e, {
    buffer: e.white,
    start: t,
    duration: 4.6,
    filter: "bandpass",
    freq: 520,
    freqEnd: 1500,
    q: 0.6,
    gain: 0.022,
    attack: 1.5,
  });
  noise(e, {
    buffer: e.brown,
    start: t,
    duration: 3.4,
    filter: "lowpass",
    freq: 420,
    gain: 0.035,
    attack: 1.1,
  });
}

/** The beach's sounds: waves and gulls by themselves, and what we pick up. */
export function useBeachSound(
  engine: () => VoiceEngine | null,
  isOn: boolean
): (sound: BeachSound) => void {
  useEffect(() => {
    if (!isOn) return;
    let n = 0;
    const tick = () => {
      const e = document.hidden ? null : engine();
      if (!e) return;
      wave(e);
      if (n % 2 === 1) playCue(e, "gull", 0.4);
      n += 1;
    };
    tick();
    const timer = window.setInterval(tick, WAVE_MS);
    return () => window.clearInterval(timer);
  }, [engine, isOn]);
  return useCallback(
    (sound) => {
      const e = isOn ? engine() : null;
      if (!e) return;
      if (sound === "find") playCue(e, "bubble", 0.6);
      if (sound === "find" || sound === "squeak") playCue(e, "duckSqueak", 0.5);
      if (sound === "bag") playCue(e, "toyRattle", 0.12);
      if (sound === "brush" || sound === "weed") {
        // A dry swish of sand, or a wet squelch.
        const isSand = sound === "brush";
        const p = 0.85 + 0.3 * Math.random();
        noise(e, {
          buffer: e.white,
          start: e.ctx.currentTime + 0.01,
          duration: isSand ? 0.28 : 0.34,
          filter: "bandpass",
          freq: (isSand ? 2300 : 380) * p,
          freqEnd: (isSand ? 3600 : 1250) * p,
          q: isSand ? 0.7 : 3,
          gain: isSand ? 0.05 : 0.09,
          attack: 0.06,
          ...(isSand ? {} : { chop: 0.04 }),
        });
      }
      if (sound === "all") playCue(e, "cheer", 0.5);
    },
    [engine, isOn]
  );
}
