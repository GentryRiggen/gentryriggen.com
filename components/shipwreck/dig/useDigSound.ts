import { useCallback, useEffect, useRef } from "react";
import {
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import { playCue } from "../audio/voices";

export type DigSound =
  | "tick"
  | "scoop"
  | "hand"
  | "thunk"
  | "clonk"
  | "loose"
  | "knock"
  | "crack"
  | "pump"
  | "water"
  | "wash"
  | "find"
  | "crunch"
  | "found"
  | "all";

export type DigHum = "none" | "field" | "pit" | "pumps" | "hold";

const vary = () => 0.88 + 0.24 * Math.random();

/** The dig's sounds. An iPad plays little under 150 Hz: thumps sit above. */
export function playDig(e: VoiceEngine, sound: DigSound): void {
  const t = e.ctx.currentTime + 0.01;
  const p = vary();
  const dirt = (freq: number, gain: number, duration: number) => {
    noise(e, {
      buffer: e.brown,
      start: t,
      duration,
      filter: "bandpass",
      freq: freq * p,
      freqEnd: freq * 0.45,
      q: 0.7,
      gain,
      attack: 0.01,
      chop: 0.03,
    });
    noise(e, {
      buffer: e.white,
      start: t + 0.03,
      duration: duration * 1.2,
      filter: "bandpass",
      freq: 2100 * p,
      freqEnd: 900,
      q: 0.6,
      gain: gain * 0.2,
      attack: 0.03,
      chop: 0.02,
    });
  };
  const wood = (freq: number, gain: number) => {
    for (const [k, g] of [
      [1, 1],
      [1.52, 0.55],
      [2.7, 0.25],
    ])
      tone(e, {
        type: "triangle",
        start: t,
        duration: 0.22 / k,
        freq: freq * k * p,
        freqEnd: freq * k * 0.8,
        gain: gain * g,
        attack: 0.002,
      });
  };
  if (sound === "tick")
    tone(e, {
      type: "sine",
      start: t,
      duration: 0.05,
      freq: 1250 * p,
      gain: 0.012,
      attack: 0.002,
    });
  if (sound === "scoop") dirt(420, 0.11, 0.26);
  if (sound === "hand") dirt(760, 0.055, 0.14);
  if (sound === "thunk") {
    wood(190, 0.13);
    dirt(300, 0.08, 0.3);
  }
  if (sound === "clonk") wood(430, 0.09);
  if (sound === "loose") {
    tone(e, {
      type: "sine",
      start: t,
      duration: 0.13,
      freq: 260 * p,
      freqEnd: 780,
      gain: 0.08,
      attack: 0.005,
    });
    dirt(900, 0.04, 0.12);
  }
  if (sound === "knock") wood(310, 0.12);
  if (sound === "crack") playCue(e, "crack", 0.5);
  if (sound === "pump") {
    // The engine coughs twice and catches.
    [0, 0.24, 0.42, 0.55, 0.66, 0.76].forEach((dt, i) =>
      noise(e, {
        buffer: e.brown,
        start: t + dt,
        duration: 0.13,
        filter: "bandpass",
        freq: 230 + i * 22,
        q: 1.2,
        gain: 0.13,
        attack: 0.006,
      })
    );
    noise(e, {
      buffer: e.white,
      start: t + 0.7,
      duration: 1.6,
      filter: "bandpass",
      freq: 700,
      freqEnd: 1500,
      q: 0.6,
      gain: 0.05,
      attack: 0.3,
    });
  }
  if (sound === "water") playCue(e, "rush", 0.5);
  if (sound === "wash")
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 0.32,
      filter: "bandpass",
      freq: 1500 * p,
      freqEnd: 3200,
      q: 0.9,
      gain: 0.045,
      attack: 0.04,
      chop: 0.028,
    });
  if (sound === "find" || sound === "found")
    [523, 659, 784, 1047].forEach((f, i) =>
      tone(e, {
        type: "triangle",
        start: t + i * 0.085,
        duration: 0.42,
        freq: f,
        gain: 0.055,
        attack: 0.006,
      })
    );
  if (sound === "found")
    tone(e, {
      type: "square",
      start: t,
      duration: 0.75,
      freq: 1180,
      gain: 0.018,
      attack: 0.01,
    });
  if (sound === "crunch")
    [0, 0.09, 0.3, 0.38, 0.62].forEach((dt, i) =>
      noise(e, {
        buffer: e.white,
        start: t + dt,
        duration: 0.075,
        filter: "bandpass",
        freq: 1700 - i * 170,
        q: 1.1,
        gain: 0.13 - i * 0.016,
        attack: 0.002,
      })
    );
  if (sound === "all") playCue(e, "cheer", 0.5);
}

/** One of the detector's beeps: higher the hotter it is (0 to 1). */
function beep(e: VoiceEngine, heat: number): void {
  const t = e.ctx.currentTime + 0.01;
  tone(e, {
    type: "square",
    start: t,
    duration: 0.05 + 0.05 * (1 - heat),
    freq: 520 + 900 * heat,
    gain: 0.016 + 0.014 * heat,
    attack: 0.003,
    filter: { type: "lowpass", freq: 2600, q: 0.7 },
  });
}

/** What goes on by itself, a piece at a time. */
const HUM_MS = 900;
function hum(e: VoiceEngine, kind: DigHum, n: number): void {
  const t = e.ctx.currentTime + 0.02;
  if (kind === "field" || kind === "pit") {
    // Wind in the corn, and a bird now and then.
    if (n % 3 === 0)
      noise(e, {
        buffer: e.white,
        start: t,
        duration: 3.6,
        filter: "bandpass",
        freq: 2600 + 700 * Math.random(),
        q: 0.4,
        gain: 0.009,
        attack: 1.4,
      });
    if (n % 5 === 2) {
      const f = 2300 + 900 * Math.random();
      for (let i = 0; i < 4; i += 1)
        tone(e, {
          type: "sine",
          start: t + i * 0.12,
          duration: 0.09,
          freq: f * (i % 2 ? 1.18 : 1),
          freqEnd: f * (i % 2 ? 0.95 : 1.1),
          gain: 0.011,
          attack: 0.01,
        });
    }
  }
  if (kind === "pit" || kind === "pumps") {
    const beats = kind === "pumps" ? 8 : 4;
    for (let i = 0; i < beats; i += 1)
      noise(e, {
        buffer: e.brown,
        start: t + (i * HUM_MS) / 1000 / beats,
        duration: 0.1,
        filter: "bandpass",
        freq: kind === "pumps" ? 260 : 190,
        q: 1.4,
        gain: kind === "pumps" ? 0.035 : 0.025,
        attack: 0.01,
      });
  }
  if (kind === "hold" && n % 4 === 1) playCue(e, "drip", 0.35);
  if (kind === "hold" && n % 11 === 6) playCue(e, "creak", 0.2);
}

export function useDigSound(
  engine: () => VoiceEngine | null,
  isOn: boolean,
  kind: DigHum
): { play: (sound: DigSound) => void; beep: (heat: number) => void } {
  const last = useRef<Partial<Record<DigSound, number>>>({});
  useEffect(() => {
    if (!isOn || kind === "none") return;
    let n = 0;
    const timer = window.setInterval(() => {
      const e = document.hidden ? null : engine();
      if (e) hum(e, kind, n);
      n += 1;
    }, HUM_MS);
    return () => window.clearInterval(timer);
  }, [engine, isOn, kind]);
  const play = useCallback(
    (sound: DigSound) => {
      const e = isOn ? engine() : null;
      if (!e) return;
      // A drag bites many times a second: the ear needs only some of them.
      const gap = sound === "scoop" ? 0.13 : sound === "hand" ? 0.1 : 0.04;
      const now = e.ctx.currentTime;
      const was = last.current[sound] ?? -1;
      if (now - was < gap && now >= was) return;
      last.current[sound] = now;
      playDig(e, sound);
    },
    [engine, isOn]
  );
  const sayBeep = useCallback(
    (heat: number) => {
      const e = isOn ? engine() : null;
      if (e) beep(e, heat);
    },
    [engine, isOn]
  );
  return { play, beep: sayBeep };
}
