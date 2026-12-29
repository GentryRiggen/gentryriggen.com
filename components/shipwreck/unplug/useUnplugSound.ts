"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import { playBathSound, type BathSound } from "../bath/bathSounds";

/** Pull the plug's own sounds; the small wet ones are the bath's. */
export type UnplugSound =
  | "heave"
  | "pop"
  | "stuck"
  | "shove"
  | "gulp"
  | "burp"
  | "song"
  | "scuttle"
  | "splutter"
  | "bigsplash"
  | "grab"
  | "gold"
  | "splat"
  | "zoom"
  | "out"
  | "giggle"
  | "giant"
  | "schloop"
  | "blip"
  | "ufo"
  | "party"
  | "honk"
  | "belch"
  | "chord"
  | "moo"
  | "roar"
  | "boing"
  | "fwump"
  | "crunch"
  | "pearl";

const LEVEL = 0.8;
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

/** `n`: how many ducks in a row, so the squeaks climb. */
function playUnplug(e: VoiceEngine, sound: UnplugSound, n = 0): void {
  const t = e.ctx.currentTime + 0.02;
  const wet = (
    at: number,
    duration: number,
    freq: number,
    freqEnd: number,
    gain: number,
    chop?: number,
    q = 0.9
  ) =>
    noise(e, {
      buffer: e.white,
      start: t + at,
      duration,
      filter: "bandpass",
      freq,
      freqEnd,
      q,
      gain,
      attack: 0.012,
      ...(chop ? { chop } : {}),
    });
  const low = (at: number, duration: number, freq: number, gain: number) =>
    noise(e, {
      buffer: e.brown,
      start: t + at,
      duration,
      filter: "lowpass",
      freq,
      gain,
      attack: 0.04,
    });
  const note = (
    at: number,
    duration: number,
    freq: number,
    freqEnd: number,
    gain: number,
    type: OscillatorType = "sine"
  ) =>
    tone(e, {
      type,
      start: t + at,
      duration,
      freq,
      freqEnd,
      gain,
      attack: 0.008,
    });
  switch (sound) {
    case "heave":
      // The chain rattles tight, and something groans far below.
      for (let i = 0; i < 6; i += 1)
        note(i * 0.05, 0.06, 1900 + 500 * (i % 3), 1300, 0.03, "square");
      low(0.12, 1.1, 260, 0.3);
      note(0.15, 0.9, 92, 66, 0.12, "triangle");
      for (let i = 0; i < 5; i += 1)
        note(0.35 + i * 0.13, 0.1, 170 + 60 * i, 340 + 90 * i, 0.06);
      break;
    case "pop":
      note(0, 0.16, 130, 760, 0.3);
      note(0.02, 0.1, 420, 1500, 0.12, "triangle");
      low(0.04, 2.6, 420, 0.38);
      wet(0.1, 2.4, 420, 1500, 0.12);
      for (let i = 0; i < 12; i += 1)
        note(0.2 + i * 0.1, 0.1, 150 + 40 * i, 330 + 70 * i, 0.06);
      break;
    case "stuck":
      note(0, 0.5, 190, 58, 0.24, "triangle");
      low(0, 0.8, 300, 0.32);
      note(0.12, 0.3, 700, 1500, 0.06, "triangle");
      note(0.44, 0.3, 1400, 640, 0.06, "triangle");
      break;
    case "shove": {
      // A squeak of rubber, or something ruder.
      const up = 0.85 + Math.random() * 0.4;
      if (Math.random() < 0.5) {
        note(0, 0.16, 620 * up, 1500 * up, 0.08, "triangle");
        note(0.17, 0.24, 1400 * up, 560 * up, 0.08, "triangle");
      } else
        for (let i = 0; i < 11; i += 1)
          note(
            i * 0.05,
            0.05,
            (118 - i * 3) * up,
            (80 - i * 2) * up,
            0.12,
            "sawtooth"
          );
      wet(0.02, 0.5, 500, 1300, 0.09, 0.05);
      low(0, 0.35, 320, 0.2);
      break;
    }
    case "gulp":
      [0, 0.2, 0.42].forEach((d, i) =>
        note(d, 0.22, 240 - i * 50, 90 - i * 12, 0.22)
      );
      note(0.62, 0.14, 140, 820, 0.26);
      low(0.5, 3, 460, 0.36);
      wet(0.6, 3, 1500, 320, 0.14, 0.07);
      break;
    case "burp":
      // The very last of it: a long slurp, a wait, and pardon me.
      wet(0, 2, 420, 1900, 0.16, 0.055, 2.4);
      for (let i = 0; i < 12; i += 1)
        note(0.3 + i * 0.13, 0.09, 200 + i * 28, 420 + i * 40, 0.07);
      for (let i = 0; i < 17; i += 1)
        note(
          2.5 + i * 0.05,
          0.055,
          96 + 26 * Math.sin((i / 16) * Math.PI),
          74,
          0.2,
          "sawtooth"
        );
      low(2.5, 0.9, 380, 0.2);
      break;
    case "song":
      note(0, 1.5, 210, 420, 0.1);
      note(1.5, 1.3, 430, 250, 0.1);
      note(2.9, 1.6, 260, 610, 0.08);
      note(0.02, 1.5, 315, 630, 0.03, "triangle");
      wet(0, 1.2, 1600, 4200, 0.09);
      break;
    case "scuttle":
      for (let i = 0; i < 12; i += 1)
        wet(i * 0.09, 0.07, 700 + 300 * (i % 3), 420, 0.09);
      note(0, 0.35, 420, 1300, 0.07, "triangle");
      break;
    case "splutter":
      for (let i = 0; i < 9; i += 1) {
        const at = i * 0.2 + Math.random() * 0.06;
        wet(at, 0.16, 900, 420, 0.13, 0.03);
        note(at, 0.12, 110 + 14 * i, 75, 0.14, "sawtooth");
        note(at + 0.05, 0.05, 1200, 700, 0.05, "square");
      }
      break;
    case "grab": {
      // A squeaky duck, one note up a happy scale for each in a row.
      const f = 520 * 2 ** (SCALE[n % SCALE.length] / 12);
      note(0, 0.09, f, f * 1.45, 0.13, "triangle");
      note(0.06, 0.12, f * 1.5, f * 1.1, 0.09);
      break;
    }
    case "gold":
      [0, 4, 7, 12, 16, 19, 24].forEach((k, i) => {
        const f = 523 * 2 ** (k / 12);
        note(i * 0.06, 0.35, f, f, 0.1, "triangle");
      });
      break;
    case "splat":
      wet(0, 0.4, 900, 220, 0.3, undefined, 0.7);
      note(0, 0.35, 260, 70, 0.2, "sawtooth");
      wet(0.1, 0.5, 400, 900, 0.14, 0.05);
      break;
    case "zoom":
      wet(0, 1.3, 400, 3600, 0.2);
      note(0, 0.7, 220, 1250, 0.1, "triangle");
      break;
    case "out":
      // Out like a cork, and a long whistle down.
      note(0, 0.16, 170, 1000, 0.28);
      low(0, 0.8, 420, 0.36);
      wet(0, 0.9, 600, 2600, 0.14);
      note(0.2, 1.4, 1500, 380, 0.07);
      break;
    case "giggle":
      for (let i = 0; i < 9; i += 1)
        note(
          i * 0.15,
          0.1,
          (i % 2 ? 250 : 300) + 8 * i,
          (i % 2 ? 205 : 235) + 8 * i,
          0.13,
          "triangle"
        );
      break;
    case "giant":
      // Big slow words, from a very long way up.
      [98, 124, 110, 92, 138, 82].forEach((f, i) => {
        note(i * 0.24, 0.22, f, f * 0.88, 0.17, "sawtooth");
        wet(i * 0.24, 0.2, 520 + 140 * (i % 3), 420, 0.14, undefined, 2.2);
      });
      low(0, 1.6, 300, 0.24);
      break;
    case "schloop":
      for (let i = 0; i < 3; i += 1) {
        const at = 0.42 + i * 0.48;
        wet(at, 0.3, 280, 1400, 0.2, undefined, 2.6);
        note(at + 0.24, 0.12, 190, 760, 0.2);
      }
      break;
    case "blip":
      for (let i = 0; i < 8; i += 1) {
        const f = 420 + 640 * Math.random();
        note(i * 0.09, 0.08, f, f * (0.7 + 0.7 * Math.random()), 0.08);
      }
      break;
    case "ufo":
      for (let i = 0; i < 9; i += 1) {
        note(i * 0.4, 0.21, 330, 620, 0.09, "triangle");
        note(i * 0.4 + 0.2, 0.21, 620, 330, 0.09, "triangle");
      }
      break;
    case "party": {
      // A silly tune with an oompah under it.
      const tune = [0, 4, 7, 4, 9, 7, 4, 2, 0, 4, 7, 12, 11, 9, 7, 7];
      tune.forEach((k, i) => {
        const at = i * 0.253;
        note(at, 0.2, 523 * 2 ** (k / 12), 523 * 2 ** (k / 12), 0.08, "square");
        if (i % 2 === 0) note(at, 0.18, 131, 125, 0.2, "triangle");
        else wet(at, 0.07, 3200, 2600, 0.08);
      });
      break;
    }
    case "honk": {
      // Never quite the same horn.
      const f = [392, 330, 440, 523][n % 4];
      const tune = [[0], [0, 0.22], [0, 0.16, 0.32], [0, 0.3]][n % 4];
      for (const at of tune)
        for (const k of [1, 1.26, 1.5])
          note(at, 0.2, f * k * 0.96, f * k, 0.05, "square");
      break;
    }
    case "chord":
      // A piano, dropped.
      [131, 139, 165, 185, 220, 262, 277, 349, 415].forEach((f, i) =>
        note(i * 0.012, 1.5, f, f * 0.995, 0.05, "triangle")
      );
      low(0, 0.5, 300, 0.3);
      break;
    case "moo":
      note(0, 0.35, 150, 205, 0.12, "sawtooth");
      note(0.33, 0.8, 205, 128, 0.12, "sawtooth");
      low(0, 1, 260, 0.1);
      break;
    case "roar":
      for (let i = 0; i < 16; i += 1)
        note(
          i * 0.055,
          0.07,
          190 + 90 * Math.sin((i / 15) * Math.PI),
          120,
          0.12,
          "sawtooth"
        );
      wet(0, 1, 900, 380, 0.24, 0.035);
      break;
    case "boing":
      for (let i = 0; i < 4; i += 1)
        note(i * 0.17, 0.16, 210 + i * 30, 430 + i * 50, 0.16 / (i + 1));
      break;
    case "fwump":
      low(0, 0.5, 300, 0.42);
      wet(0.04, 0.5, 700, 260, 0.1);
      break;
    case "belch":
      for (let i = 0; i < 20; i += 1)
        note(
          i * 0.05,
          0.055,
          88 + 34 * Math.sin((i / 19) * Math.PI),
          70,
          0.2,
          "sawtooth"
        );
      low(0, 1.1, 380, 0.24);
      break;
    case "crunch":
      low(0, 0.4, 420, 0.36);
      wet(0, 0.25, 1200, 500, 0.12);
      note(0, 0.18, 150, 60, 0.18, "triangle");
      break;
    case "pearl": {
      const f = 660 * 2 ** (SCALE[n % SCALE.length] / 12);
      note(0, 0.3, f, f, 0.09, "triangle");
      note(0.05, 0.35, f * 2, f * 2, 0.05);
      break;
    }
    case "bigsplash":
      low(0, 2.4, 520, 0.42);
      wet(0, 2.6, 700, 2600, 0.2);
      note(0, 0.5, 150, 45, 0.24);
      break;
  }
}

/**
 * Plays into its own bus, so leaving (or turning sound off) quiets it at
 * once; `roar` is the water going, 0 to 1, for as long as it goes.
 */
export function useUnplugSound(
  engine: () => VoiceEngine | null,
  isOn: boolean
) {
  const bus = useRef<{ of: VoiceEngine; gain: GainNode } | null>(null);
  const water = useRef<{
    gain: GainNode;
    filter: BiquadFilterNode;
    source: AudioScheduledSourceNode;
  } | null>(null);
  const engineOn = useRef<{
    gain: GainNode;
    source: OscillatorNode;
    filter: BiquadFilterNode;
  } | null>(null);
  const quiet = useCallback(() => {
    const b = bus.current;
    const w = water.current;
    bus.current = null;
    water.current = null;
    const m = engineOn.current;
    engineOn.current = null;
    if (!b) return;
    try {
      const at = b.of.ctx.currentTime;
      b.gain.gain.setTargetAtTime(0, at, 0.05);
      w?.source.stop(at + 0.4);
      m?.source.stop(at + 0.4);
      setTimeout(() => {
        b.gain.disconnect();
        w?.gain.disconnect();
        w?.filter.disconnect();
        m?.gain.disconnect();
        m?.filter.disconnect();
      }, 500);
    } catch {
      // Its context is gone, and its sounds with it.
    }
  }, []);
  useEffect(() => {
    if (!isOn) quiet();
    return quiet;
  }, [isOn, quiet]);
  const own = useCallback(() => {
    const e = isOn ? engine() : null;
    if (!e) return null;
    if (bus.current?.of !== e) {
      quiet();
      const gain = e.ctx.createGain();
      gain.gain.value = LEVEL;
      gain.connect(e.bus);
      bus.current = { of: e, gain };
    }
    return bus.current;
  }, [engine, isOn, quiet]);
  const play = useCallback(
    (sound: UnplugSound, n?: number) => {
      const b = own();
      if (b) playUnplug({ ...b.of, bus: b.gain }, sound, n);
    },
    [own]
  );
  const bath = useCallback(
    (sound: BathSound, level?: number) => {
      const b = own();
      if (b) playBathSound({ ...b.of, bus: b.gain }, sound, level);
    },
    [own]
  );
  const roar = useCallback(
    (loud: number) => {
      const b = loud > 0.01 ? own() : bus.current;
      if (!b) return;
      if (!water.current) {
        if (loud <= 0.01) return;
        const { ctx, brown } = b.of;
        const source = ctx.createBufferSource();
        source.buffer = brown;
        source.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = 300;
        filter.Q.value = 0.5;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        source.connect(filter).connect(gain).connect(b.gain);
        source.start();
        water.current = { gain, filter, source };
      }
      const at = b.of.ctx.currentTime;
      water.current.gain.gain.setTargetAtTime(0.42 * loud, at, 0.25);
      water.current.filter.frequency.setTargetAtTime(260 + 420 * loud, at, 0.3);
    },
    [own]
  );
  /** The buggy's engine: `pace` 0 (ticking over) and up; null: off. */
  const motor = useCallback(
    (pace: number | null) => {
      const b = pace === null ? bus.current : own();
      if (!b) return;
      if (!engineOn.current) {
        if (pace === null) return;
        const { ctx } = b.of;
        const source = ctx.createOscillator();
        source.type = "sawtooth";
        source.frequency.value = 40;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 300;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        source.connect(filter).connect(gain).connect(b.gain);
        source.start();
        engineOn.current = { gain, source, filter };
      }
      const m = engineOn.current;
      const at = b.of.ctx.currentTime;
      const p = pace ?? 0;
      m.gain.gain.setTargetAtTime(pace === null ? 0 : 0.05 + 0.04 * p, at, 0.1);
      m.source.frequency.setTargetAtTime(52 + 95 * p, at, 0.09);
      m.filter.frequency.setTargetAtTime(320 + 900 * p, at, 0.1);
    },
    [own]
  );
  return { play, bath, roar, motor };
}
