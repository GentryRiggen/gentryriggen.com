import { about, another, fall } from "../kit";
import type { WonkVoice } from "./types";

/** Hics, a very long raspberry, and a splat. */
export const balloon: WonkVoice = {
  sounds: {
    // Blown up: pff, pff, pfff, and it squeaks as it stretches.
    on: (k) => {
      for (let i = 0; i < 4; i += 1) {
        k.wet(i * 0.3, 0.22, 700 + 250 * i, 1400 + 350 * i, 0.26);
        k.bend(
          i * 0.3 + 0.04,
          0.2,
          (x) => (330 + 130 * i) * (1 + 0.35 * x),
          0.12,
          "triangle"
        );
      }
    },
    hic: (k) => {
      const up = about(1, 0.16);
      another("hic", [
        () => {
          k.mouth(
            0,
            0.15,
            [260 * up, 640 * up],
            [
              [500, 1900],
              [900, 2500],
            ],
            0.85
          );
          k.bend(
            0.13,
            0.1,
            (x) => up * (700 + 900 * x),
            0.17,
            "triangle",
            fall
          );
        },
        () => {
          k.mouth(0, 0.1, [330 * up, 520 * up], [[420, 2100]], 0.8);
          k.mouth(0.13, 0.13, [420 * up, 880 * up], [[600, 2300]], 0.7);
        },
        () => {
          k.mouth(
            0,
            0.2,
            [150 * up, 420 * up, 300 * up],
            [
              [400, 1000],
              [700, 1500],
            ],
            0.95
          );
          k.bend(0.2, 0.09, (x) => up * (500 + 700 * x), 0.14, "sine", fall);
        },
      ])();
    },
    // Pffffrrrrrrrt. It wanders about, and goes up as she runs out.
    whizz: (k) => {
      const long = 2.35;
      const wander = Array.from({ length: 12 }, (_, i) =>
        about(105 + 13 * i, 0.22)
      );
      k.mouth(
        0,
        long,
        wander,
        [
          [420, 1100],
          [700, 1500],
          [500, 1250],
          [900, 1900],
          [800, 2300],
        ],
        1.1,
        0.2
      );
      k.wet(0, long, 1000, 3600, 0.22, 0.032, 1.1);
      k.bend(
        0.1,
        long - 0.1,
        (x) => (500 + 700 * x) * (1 + 0.24 * Math.sin(x * 48)),
        0.09,
        "triangle"
      );
    },
    empty: (k) => {
      // One last little one.
      k.mouth(0.05, 0.14, [230, 190], [[500, 1500]], 0.7, 0.2);
      k.bend(0.25, 0.7, (x) => 900 - 640 * x, 0.13);
    },
    splat: (k) => {
      k.low(0, 0.25, 520, 0.6);
      k.wet(0, 0.2, 900, 260, 0.45, undefined, 1.3);
      k.bend(0.02, 0.24, (x) => 330 - 210 * x, 0.25, "triangle", fall);
    },
    pop: (k) => {
      k.bend(0, 0.13, (x) => 240 + 1100 * x * x, 0.34, "sine", fall);
      k.wet(0.05, 0.3, 700, 1700, 0.24);
      k.bend(0.12, 0.35, (x) => 380 + 420 * x, 0.12, "triangle");
    },
  },
};
