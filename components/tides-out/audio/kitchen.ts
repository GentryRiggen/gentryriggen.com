import { about, along, another, type Effect, fall, type Kit } from "./kit";

/** What there is to hear on a giant's breakfast table. */
export type KitchenSoundId =
  | "k-rumble"
  | "k-boop"
  | "k-plug"
  | "k-crack"
  | "k-hatch"
  | "k-click"
  | "k-ding"
  | "k-creak"
  | "k-fall"
  | "k-flop"
  | "k-chop"
  | "k-boing"
  | "k-tada"
  | "k-slurp"
  | "k-gurgle"
  | "k-splash"
  | "k-mew"
  | "k-purr"
  | "k-eye"
  | "k-sniff"
  | "k-sneeze"
  | "k-paw"
  | "k-snore"
  | "k-blow"
  | "k-spoon"
  | "k-squelch";

/** Rubber, plucked. */
const twang = (k: Kit, at: number, long: number, f: number, gain: number) =>
  k.bend(
    at,
    long,
    (x) => f * (1 + 0.35 * (1 - x) ** 2 * Math.sin(x * long * 80)),
    gain,
    "triangle",
    fall
  );
const EE: [number, number] = [380, 2300];
const OW: [number, number] = [620, 1050];
const AH: [number, number] = [820, 1350];

/** `n` is how hard, 0 to 1. */
export const KITCHEN: Record<KitchenSoundId, Effect> = {
  // Something very round is coming.
  "k-rumble": (k) => {
    k.low(0, 1.8, 260, 0.6);
    for (let i = 0; i < 9; i += 1)
      k.bend(
        i * 0.19 * 0.96 ** i,
        0.16,
        (x) => (150 + 14 * i) * (1 - 0.4 * x),
        0.2,
        "triangle",
        fall
      );
  },
  "k-boop": (k) => {
    const f = about(1, 0.12);
    k.bend(0, 0.15, (x) => f * (240 + 420 * x), 0.3, "triangle", fall);
    k.low(0, 0.1, 420, 0.2);
  },
  // A cork, going the other way.
  "k-plug": (k) => {
    k.low(0, 0.5, 380, 0.7);
    k.bend(0, 0.2, (x) => 620 - 470 * x, 0.42, "sine", fall);
    k.wet(0.02, 0.18, 1800, 500, 0.24);
    twang(k, 0.2, 0.8, 175, 0.24);
    // And a very small complaint.
    k.mouth(0.55, 0.45, [560, 700, 500], [EE, OW], 0.2, 0.01);
  },
  "k-crack": (k, n) => {
    for (let i = 0; i < 5; i += 1) {
      const at = i * 0.045 + 0.02 * Math.random();
      k.wet(at, 0.035, 3600 - 300 * i, 1500, 0.3 + 0.2 * n);
      k.note(at, 0.03, 1500 - 160 * i, 700, 0.1, "triangle");
    }
  },
  "k-hatch": (k) => {
    for (let i = 0; i < 7; i += 1)
      k.wet(i * 0.03, 0.05, 4200 - 300 * i, 1300, 0.36);
    k.bend(0.1, 0.12, (x) => 200 + 700 * x, 0.3, "sine", fall);
    [0.34, 0.5, 0.62, 0.8].forEach((at, i) =>
      k.bend(
        at,
        0.1,
        (x) => (2100 + 180 * (i % 2)) * (1 + 0.4 * Math.sin(Math.PI * x)),
        0.13,
        "triangle",
        fall
      )
    );
  },
  // The lever, down; then it warms up.
  "k-click": (k) => {
    k.wet(0, 0.04, 2600, 900, 0.5);
    k.low(0, 0.14, 420, 0.5);
    k.ring(0.02, 0.2, 640, 0.1);
    k.crowd(0.1, 1.1, 300, 900, 0.07);
  },
  "k-ding": (k) => {
    k.ring(0, 1.3, 2093, 0.2);
    twang(k, 0.02, 0.6, 210, 0.3);
    k.low(0, 0.3, 480, 0.5);
    k.bend(0.04, 0.7, (x) => 300 + 1300 * x, 0.1, "triangle", fall);
  },
  // Nothing happens, slowly.
  "k-creak": (k) => {
    k.bend(
      0,
      0.7,
      (x) => 240 + 170 * x + 26 * Math.sin(x * 90),
      0.09,
      "sawtooth"
    );
    k.bend(
      0.85,
      0.4,
      (x) => 420 - 130 * x + 20 * Math.sin(x * 70),
      0.07,
      "sawtooth"
    );
  },
  "k-fall": (k) =>
    k.bend(
      0,
      1.7,
      (x) => 1900 - 1450 * x,
      0.12,
      "sine",
      (x) => Math.min(1, x * 8, (1 - x) * 5)
    ),
  // Butter side up, for once.
  "k-flop": (k) => {
    k.low(0, 0.2, 520, 0.5);
    k.wet(0, 0.12, 900, 420, 0.4);
    k.bend(0.03, 0.12, (x) => 190 - 60 * x, 0.2, "sine", fall);
  },
  "k-chop": (k, n) => {
    const g = 0.35 + 0.65 * n;
    k.low(0, 0.16, 640, 0.75 * g);
    k.bend(0, 0.09, (x) => 420 - 220 * x, 0.4 * g, "triangle", fall);
    k.wet(0, 0.03, 3600, 1800, 0.3 * g);
    k.ring(0.01, 0.5, 1660, 0.05 * g);
  },
  "k-boing": (k) => {
    twang(k, 0, 0.75, about(250, 0.08), 0.4);
    k.ring(0, 0.5, 1240, 0.08);
  },
  "k-tada": (k) => {
    [523, 659, 784].forEach((f) => {
      k.note(0, 0.14, f, f, 0.09, "sawtooth");
      k.note(0.19, 0.95, f * 1.335, f * 1.335, 0.09, "sawtooth");
    });
    k.ring(0.19, 1.2, 2794, 0.12);
    k.wet(0.17, 0.9, 5200, 8000, 0.1);
  },
  // The end of the milk, through a straw. Everybody knows it.
  "k-slurp": (k) => {
    k.wet(0, 3.9, 500, 1900, 0.4, 17, 3);
    k.crowd(0.1, 3.6, 420, 1500, 0.2);
    for (let i = 0; i < 16; i += 1)
      k.bend(
        2.3 + i * 0.1 + 0.05 * Math.random(),
        0.07,
        (x) => 260 + 90 * (i % 4) + 520 * x,
        0.17,
        "sine",
        fall
      );
  },
  "k-gurgle": (k) => {
    for (let i = 0; i < 12; i += 1)
      k.bend(
        i * 0.09,
        0.1,
        (x) => 210 + 60 * (i % 3) + (300 + 20 * i) * x,
        0.24,
        "sine",
        fall
      );
    k.mouth(
      1.3,
      0.8,
      [104, 122, 96],
      [
        [420, 900],
        [600, 1050],
        [340, 760],
      ],
      0.5,
      0.1
    );
  },
  "k-splash": (k, n) => {
    k.wet(0, 0.4, 800, 2300, 0.5 * (0.5 + n));
    k.low(0, 0.22, 460, 0.4);
    k.note(0.06, 0.12, 300, 640, 0.14);
    k.note(0.15, 0.1, 440, 900, 0.09);
  },
  "k-mew": (k) => {
    const f = about(1, 0.14);
    const tune = another("k-mew", [
      [620, 900, 820, 560],
      [700, 1020, 700, 640],
      [540, 760, 960, 700],
    ]);
    k.mouth(
      0,
      0.5,
      tune.map((x) => x * f),
      [EE, AH, OW],
      0.5,
      0.008
    );
  },
  "k-purr": (k) => {
    k.mouth(
      0,
      2.2,
      [58, 62, 57, 60],
      [
        [330, 800],
        [420, 900],
        [330, 760],
      ],
      0.9,
      0.12
    );
    k.crowd(0, 2.2, 300, 520, 0.14);
  },
  // Ah.
  "k-eye": (k) => {
    k.bend(0, 0.5, (x) => 320 + 260 * x ** 2, 0.18, "triangle");
    [0.52, 0.56, 0.6].forEach((at, i) =>
      k.note(at, 0.9, 311 * 1.19 ** i, 311 * 1.19 ** i, 0.07, "sawtooth")
    );
  },
  "k-sniff": (k) => {
    [0, 0.32, 0.62].forEach((at, i) =>
      k.wet(at, 0.24 + 0.25 * (i > 1 ? 1 : 0), 900, 2600 + 500 * i, 0.36)
    );
    k.mouth(1.1, 0.75, [380, 520, 700], [OW, AH, AH], 0.34, 0.02);
  },
  "k-sneeze": (k) => {
    k.wet(0, 0.75, 4200, 700, 0.8);
    k.low(0, 0.5, 620, 0.7);
    k.mouth(0, 0.42, [760, 540, 320], [EE, OW, OW], 0.6, 0.05);
    k.bend(
      0.1,
      1.2,
      (x) => 400 + 1200 * Math.sin(Math.PI * x * 0.8),
      0.1,
      "triangle",
      fall
    );
  },
  "k-paw": (k) => {
    k.low(0, 0.9, 360, 0.9);
    k.bend(0, 0.24, (x) => 230 - 130 * x, 0.5, "sine", fall);
    k.wet(0, 0.1, 900, 400, 0.3);
    // The plates have a word to say about it.
    for (let i = 0; i < 6; i += 1)
      k.ring(0.1 + i * 0.07, 0.16, 1700 + 330 * (i % 3), 0.05 * 0.85 ** i);
  },
  "k-snore": (k, n) => {
    const g = 0.4 + 0.6 * n;
    k.mouth(
      0,
      2.7,
      [82, 96, 104, 112],
      [
        [340, 820],
        [460, 1000],
        [560, 1300],
      ],
      0.9 * g,
      0.16
    );
    k.wet(0, 2.7, 420, 1100, 0.18 * g, 26, 2);
  },
  // Out again, through a moustache.
  "k-blow": (k, n) => {
    const g = 0.4 + 0.6 * n;
    k.crowd(0, 2, 900, 480, 0.4 * g);
    k.bend(0.1, 1.9, (x) => along([880, 1240, 990, 620], x), 0.07 * g, "sine");
    k.wet(0, 1.6, 380, 300, 0.3 * g, 21, 2);
  },
  "k-spoon": (k) => {
    twang(k, 0, 0.9, 330, 0.36);
    k.ring(0, 0.8, 1480, 0.12);
    k.bend(
      0.05,
      1,
      (x) => 420 + 1400 * Math.sin(Math.PI * x * 0.75),
      0.12,
      "triangle",
      fall
    );
  },
  "k-squelch": (k) => {
    k.wet(0, 0.3, 700, 300, 0.5, 30, 3);
    k.bend(0.05, 0.2, (x) => 340 - 200 * x, 0.24, "sine", fall);
    k.bend(0.24, 0.12, (x) => 160 + 480 * x, 0.2, "sine", fall);
  },
};

/** At least this long between two of the same, s. */
export const KITCHEN_GAP: Partial<Record<KitchenSoundId, number>> = {
  "k-boop": 0.12,
  "k-chop": 0.08,
  "k-flop": 0.09,
  "k-mew": 0.2,
  "k-splash": 0.25,
};
/** Set by measuring them, as in effects.ts. */
export const KITCHEN_LEVEL: Partial<Record<KitchenSoundId, number>> = {
  "k-rumble": 1.7,
  "k-boop": 1.7,
  "k-plug": 1.2,
  "k-crack": 1.7,
  "k-hatch": 1.6,
  "k-click": 2.6,
  "k-ding": 1.15,
  "k-creak": 1.4,
  "k-fall": 0.7,
  "k-flop": 2.4,
  "k-chop": 1.6,
  "k-tada": 1.6,
  "k-slurp": 2.3,
  "k-gurgle": 1.5,
  "k-splash": 1.7,
  "k-mew": 0.65,
  "k-sneeze": 0.85,
  "k-paw": 1.4,
  "k-snore": 0.8,
  "k-blow": 1.2,
  "k-squelch": 1.6,
};
