import { about, another, fall, rungOf } from "../kit";
import type { WonkVoice } from "./types";

/** Wet, slow and sticky; and then a pinball table. */
export const snail: WonkVoice = {
  gaps: { squelch: 0.25, ping: 0.06, whirr: 0.1 },
  sounds: {
    squelch: (k) => {
      const f = about(1, 0.15);
      another("squelch", [
        () => {
          k.wet(0, 0.28, 420 * f, 1500 * f, 0.34, undefined, 4);
          k.bend(
            0.05,
            0.22,
            (x) => f * (190 + 170 * x * x),
            0.14,
            "sine",
            fall
          );
        },
        () => {
          k.wet(0, 0.22, 1300 * f, 380 * f, 0.34, undefined, 4);
          for (let i = 0; i < 3; i += 1)
            k.bend(
              0.04 + 0.07 * i,
              0.06,
              (x) => f * (260 + 90 * i) * (1 + x),
              0.13
            );
        },
        () => {
          k.mouth(
            0,
            0.3,
            [90, 120, 85],
            [
              [300, 700],
              [600, 1000],
              [260, 700],
            ],
            0.22,
            0.1
          );
          k.wet(0.06, 0.2, 600 * f, 1200 * f, 0.26, undefined, 5);
        },
      ])();
    },
    // Shloop. Clop.
    in: (k) => {
      k.wet(0, 0.2, 500, 2600, 0.42, undefined, 5);
      k.bend(0, 0.19, (x) => 240 + 900 * x * x, 0.24, "sine");
      k.low(0.19, 0.1, 480, 0.5);
      k.bend(0.19, 0.1, (x) => 420 * (1 - 0.3 * x), 0.26, "triangle", fall);
    },
    go: (k) => {
      k.low(0, 0.3, 460, 0.6);
      k.crowd(0, 0.8, 700, 2700, 0.4);
      k.bend(
        0,
        0.9,
        (x) => (300 + 900 * x) * (1 + 0.12 * Math.sin(x * 130)),
        0.16,
        "triangle",
        (x) => Math.min(1, x * 9) * (1 - x)
      );
    },
    // Up the ladder, one for every bumper in a row.
    ping: (k, n, key) => {
      const f = rungOf(key, Math.round(n * 8) + 2, 76);
      k.ring(0, 0.5, f, 0.2);
      k.ring(0.05, 0.4, f * 1.5, 0.1);
      k.bend(0, 0.09, (x) => 340 * (1 - 0.4 * x), 0.26, "triangle", fall);
      k.wet(0, 0.05, 3000, 1800, 0.16);
    },
    // Where am I?
    out: (k) => {
      k.bend(0, 0.12, (x) => 300 + 700 * x, 0.24, "sine", fall);
      k.wet(0, 0.12, 900, 2200, 0.3);
      k.bend(
        0.15,
        1.1,
        (x) => 620 * (1 - 0.35 * x) * (1 + 0.16 * Math.sin(x * 34)),
        0.12,
        "triangle",
        (x) => Math.min(1, x * 8) * (1 - x)
      );
      k.mouth(
        0.2,
        0.8,
        [170, 230, 180, 140],
        [
          [400, 900],
          [650, 1050],
          [380, 800],
        ],
        0.2,
        0.06
      );
    },
  },
};
