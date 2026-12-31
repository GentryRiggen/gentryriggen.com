import { about, type Effect, fall } from "./kit";

/** What there is to hear on Goat Mountain. */
export type GoatSoundId =
  | "g-meh"
  | "g-butt"
  | "g-big"
  | "g-roar"
  | "g-stomp"
  | "g-puff"
  | "g-echo"
  | "g-squish";

const MEH: readonly [number, number][] = [
  [420, 1900],
  [640, 1750],
  [700, 1500],
];
const AAR: readonly [number, number][] = [
  [380, 900],
  [820, 1250],
  [640, 980],
];

/** `n` is how high its voice is, or how hard. */
export const GOAT: Record<GoatSoundId, Effect> = {
  // A goat says one thing, and wobbles.
  "g-meh": (k, n) => {
    const f = (210 + 260 * n) * about(1, 0.08);
    const long = 0.75 - 0.25 * n;
    const wobble = Array.from(
      { length: 17 },
      (_, i) => f * (1.12 - 0.022 * i + (i > 1 ? 0.075 * (i % 2 ? 1 : -1) : 0))
    );
    k.mouth(0, long, wobble, MEH, 0.62, 0.05);
  },
  "g-butt": (k) => {
    k.low(0, 0.24, 520, 0.95);
    k.bend(0, 0.13, (x) => 360 - 210 * x, 0.55, "triangle", fall);
    k.wet(0, 0.05, 2400, 900, 0.4);
    k.bend(
      0.05,
      0.6,
      (x) => 260 * (1 + 1.2 * x) * (1 + 0.2 * Math.sin(x * 44) * (1 - x)),
      0.26,
      "triangle",
      fall
    );
  },
  // The same one word, from something made of stone.
  "g-big": (k) => {
    k.mouth(
      0,
      1.9,
      Array.from({ length: 15 }, (_, i) => 74 + (i % 2 ? 7 : -4) - i * 0.7),
      MEH,
      1,
      0.12
    );
    k.low(0, 1.7, 210, 0.7);
    k.crowd(0, 1.6, 380, 240, 0.2);
  },
  "g-roar": (k, n) => {
    const f = 1 + 0.55 * n;
    k.mouth(0, 1.15, [96 * f, 142 * f, 128 * f, 84 * f], AAR, 0.95, 0.16);
    k.low(0, 0.9, 300, 0.5);
    k.crowd(0.03, 0.9, 600, 420, 0.24);
  },
  "g-stomp": (k) => {
    k.low(0, 0.2, 260, 0.8);
    k.bend(0, 0.14, (x) => 130 - 60 * x, 0.4, "sine", fall);
    k.wet(0.01, 0.12, 1600, 700, 0.12);
  },
  // In, and out. He is not built for running.
  "g-puff": (k) => {
    k.wet(0, 0.17, 700, 1500, 0.34);
    k.crowd(0.18, 0.22, 900, 520, 0.42);
    k.mouth(
      0.18,
      0.2,
      [150, 118],
      [
        [520, 1100],
        [420, 900],
      ],
      0.3,
      0.1
    );
  },
  // Her own horn, a good deal bigger. `n` is how much.
  "g-echo": (k, n) => {
    const g = 0.6 + 0.4 * n;
    const f = n > 0.7 ? 116 : 174;
    for (const [at, k2] of [
      [0, 1],
      [0.26, 0.45],
      [0.5, 0.2],
    ])
      for (const q of [1, 1.26, 1.5])
        k.note(
          at,
          0.42 + 0.5 * n,
          f * q,
          f * q * 0.97,
          0.15 * g * k2,
          "sawtooth"
        );
    k.low(0, 0.8 + 0.6 * n, 240, 0.6 * g);
  },
  "g-squish": (k) => {
    k.wet(0, 0.22, 900, 320, 0.5, 24, 3);
    k.bend(0.03, 0.2, (x) => 170 + 260 * x, 0.26, "sine", fall);
  },
};
export const GOAT_GAP: Partial<Record<GoatSoundId, number>> = {
  "g-meh": 0.12,
  "g-stomp": 0.1,
  "g-puff": 0.2,
};
