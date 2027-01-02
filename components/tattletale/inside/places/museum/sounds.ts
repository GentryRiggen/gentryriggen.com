import { noise, tone } from "@/components/game-audio/primitives";
import type { Recipe } from "../../../audio/noises";

/** Bones, by ear: claws on marble, old bones that knock, a nose, a tail. */

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Dry bone on dry bone: a hollow knock with hardly any ring. */
const clack = (
  e: Parameters<Recipe>[0],
  t: number,
  freq: number,
  gain: number
) => {
  tone(e, {
    type: "triangle",
    start: t,
    duration: 0.045,
    freq,
    freqEnd: freq * 0.82,
    gain,
    attack: 0.001,
  });
  tone(e, {
    type: "sine",
    start: t,
    duration: 0.03,
    freq: freq * 2.76,
    gain: gain * 0.4,
    attack: 0.001,
  });
};

/** A big soft foot, and three claws after it. */
export const PAW: Recipe = (e, t) => {
  tone(e, {
    type: "sine",
    start: t,
    duration: 0.1,
    freq: 150,
    freqEnd: 84,
    gain: 0.34,
    attack: 0.004,
  });
  for (let i = 0; i < 3; i += 1)
    noise(e, {
      buffer: e.white,
      start: t + 0.012 + i * rnd(0.011, 0.02),
      duration: 0.016,
      filter: "bandpass",
      freq: rnd(2500, 3900),
      q: 5,
      gain: 0.3,
      attack: 0.001,
    });
  if (Math.random() < 0.5) clack(e, t + rnd(0.04, 0.09), rnd(420, 700), 0.07);
};

/** All of him at once: up, or shaken. */
export const RATTLE: Recipe = (e, t) => {
  let at = t;
  for (let i = 0; i < 11; i += 1) {
    clack(e, at, rnd(380, 1050), rnd(0.07, 0.17) * (1 - i / 15));
    at += rnd(0.026, 0.06);
  }
};

/** Sniff, sniff sniff. */
export const SNIFF: Recipe = (e, t) => {
  for (const [d, long] of [
    [0, 0.11],
    [0.2, 0.08],
    [0.32, 0.12],
  ])
    noise(e, {
      buffer: e.white,
      start: t + d,
      duration: long,
      filter: "bandpass",
      freq: 900,
      freqEnd: 2300,
      q: 1.4,
      gain: 0.3,
      attack: long * 0.6,
    });
};

/** His head comes up: three bones of his neck, each a little higher. */
export const PERK: Recipe = (e, t) => {
  [430, 560, 760].forEach((f, i) => clack(e, t + i * 0.055, f, 0.2));
};

/** Hm? By a dog with no throat. */
export const HM: Recipe = (e, t) => {
  tone(e, {
    type: "triangle",
    start: t,
    duration: 0.3,
    freq: 250,
    freqEnd: 470,
    gain: 0.2,
    attack: 0.05,
  });
  clack(e, t + 0.24, 820, 0.12);
};

/** His tail on the boards, because all is well. */
export const THUMP: Recipe = (e, t) => {
  for (let i = 0; i < 5; i += 1) {
    const at = t + i * 0.26;
    tone(e, {
      type: "sine",
      start: at,
      duration: 0.12,
      freq: 120,
      freqEnd: 66,
      gain: 0.4,
      attack: 0.003,
    });
    clack(e, at + 0.012, rnd(300, 380), 0.1);
  }
};

/** Up you go, in his mouth. */
export const SCOOP: Recipe = (e, t) => {
  clack(e, t, 360, 0.26);
  tone(e, {
    type: "sine",
    start: t + 0.05,
    duration: 0.34,
    freq: 260,
    freqEnd: 720,
    gain: 0.18,
    attack: 0.04,
  });
};

/** Stone on stone, as quiet as you can. */
export const SCRAPE: Recipe = (e, t) =>
  noise(e, {
    buffer: e.white,
    start: t,
    duration: 0.13,
    filter: "bandpass",
    freq: rnd(520, 700),
    q: 1.2,
    gain: 0.16,
    attack: 0.05,
  });

/** And not so quiet. */
export const PATTER: Recipe = (e, t) => {
  clack(e, t, rnd(620, 760), 0.24);
  clack(e, t + 0.07, rnd(820, 960), 0.16);
};
