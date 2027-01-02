import {
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import type { Recipe } from "../../../audio/noises";

/** What an empty suit of armour sounds like: plates, a knee, and a sword. */

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Thin steel struck: nothing in it is in tune, and it is soon over. */
function plate(
  e: VoiceEngine,
  t: number,
  freq: number,
  gain: number,
  long = 0.16
): void {
  [1, 1.47, 2.09, 2.56, 3.91].forEach((k, i) =>
    tone(e, {
      type: i < 2 ? "triangle" : "sine",
      start: t + i * 0.001,
      duration: long / (1 + i * 0.45),
      freq: freq * k,
      freqEnd: freq * k * 0.985,
      gain: gain / (1.2 + i * 0.9),
      attack: 0.001,
    })
  );
  noise(e, {
    buffer: e.white,
    start: t,
    duration: 0.022,
    filter: "bandpass",
    freq: freq * 4.2,
    q: 0.9,
    gain: gain * 0.9,
    attack: 0.001,
  });
}

/** A sword laid on steel: it sings for a while. */
function ring(e: VoiceEngine, t: number, freq: number, gain: number): void {
  [1, 2.76, 5.4, 8.93].forEach((k, i) =>
    [-1, 1].forEach((side) =>
      tone(e, {
        type: "sine",
        start: t,
        duration: 1.5 / (1 + i * 0.7),
        freq: freq * k * (1 + side * 0.0016),
        gain: (gain * 0.5) / (1 + i * 1.1),
        attack: 0.002,
      })
    )
  );
  noise(e, {
    buffer: e.white,
    start: t,
    duration: 0.05,
    filter: "highpass",
    freq: 4200,
    gain: gain * 0.5,
    attack: 0.001,
  });
}

/** His knee, which wants oil. */
function knee(e: VoiceEngine, t: number, gain: number): void {
  const from = rnd(620, 760);
  tone(e, {
    type: "sawtooth",
    start: t,
    duration: 0.13,
    freq: from,
    freqEnd: from * rnd(1.5, 1.75),
    gain: gain * 0.22,
    attack: 0.03,
  });
  tone(e, {
    type: "sine",
    start: t + 0.02,
    duration: 0.12,
    freq: from * 2.02,
    freqEnd: from * 3.1,
    gain: gain * 0.3,
    attack: 0.03,
  });
}

/** "Ahem", said by nobody, in a tin. */
function cough(e: VoiceEngine, t: number, pitch: number, gain: number): void {
  [420, 900, 1650].forEach((f, i) =>
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 0.13 - i * 0.02,
      filter: "bandpass",
      freq: f * pitch,
      q: 7,
      gain: (gain * 1.9) / (1 + i * 0.6),
      attack: 0.012,
    })
  );
  tone(e, {
    type: "sawtooth",
    start: t,
    duration: 0.12,
    freq: 150 * pitch,
    freqEnd: 105 * pitch,
    gain: gain * 0.22,
    attack: 0.01,
  });
}

/** Left, right: heel, plates, and now and then the knee. */
let steps = 0;
export const STEP: Recipe = (e, t) => {
  steps += 1;
  const isLeft = steps % 2 === 0;
  plate(e, t, isLeft ? 300 : 335, 0.3, 0.13);
  plate(e, t + 0.045, rnd(760, 880), 0.13, 0.09);
  plate(e, t + 0.08, rnd(1150, 1350), 0.07, 0.06);
  noise(e, {
    buffer: e.brown,
    start: t,
    duration: 0.07,
    filter: "lowpass",
    freq: 420,
    gain: 0.6,
    attack: 0.002,
  });
  if (steps % 4 === 3) knee(e, t + 0.1, 0.5);
};
/** One finger of steel on the hilt, for each number. */
export const COUNT: Recipe = (e, t) => plate(e, t, 720, 0.34, 0.24);
/** Tap, tap, on whatever it is. */
export const TAP: Recipe = (e, t) => {
  plate(e, t, 1180, 0.34, 0.14);
  plate(e, t + 0.3, 1230, 0.3, 0.14);
};
/** He comes to attention: everything he has, at once. */
export const COME: Recipe = (e, t) => {
  [0, 0.03, 0.055, 0.1].forEach((d, i) =>
    plate(e, t + d, [290, 540, 830, 1250][i], 0.32 - i * 0.05, 0.2)
  );
};
export const LAYS: Recipe = (e, t) => {
  knee(e, t, 0.6);
  ring(e, t + 0.16, 742, 0.2);
};
export const SALUTE: Recipe = (e, t) => {
  plate(e, t, 340, 0.3, 0.12);
  plate(e, t + 0.05, 690, 0.26, 0.14);
  // Hand to brim.
  plate(e, t + 0.2, 1480, 0.28, 0.3);
};
export const HEM: Recipe = (e, t) => {
  cough(e, t, 1, 0.5);
  cough(e, t + 0.19, 1.16, 0.62);
};
/** Oh. It was only a helmet. */
export const OH: Recipe = (e, t) => {
  cough(e, t, 0.86, 0.42);
  plate(e, t + 0.3, 460, 0.14, 0.2);
  plate(e, t + 0.38, 430, 0.1, 0.2);
};
/** His visor flies open, and shuts again. */
export const FOUND: Recipe = (e, t) => {
  [0, 0.05, 0.1].forEach((d, i) => plate(e, t + d, 620 + i * 210, 0.28, 0.16));
  plate(e, t + 0.42, 520, 0.36, 0.26);
};
