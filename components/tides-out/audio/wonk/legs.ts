import { about, another, fall, rungOf } from "../kit";
import type { WonkVoice } from "./types";

/** Big trainers on wet sand, and somebody puffing. */
export const legs: WonkVoice = {
  gaps: { step: 0.08, oof: 0.4 },
  sounds: {
    // Slap, slap, slap; and now and then one of them squeaks.
    step: (k, n) => {
      k.low(0, 0.09, about(420, 0.2), 0.34 * (0.5 + n));
      k.wet(0, 0.05, about(1500, 0.3), 700, 0.2 * (0.4 + n));
      k.bend(
        0,
        0.07,
        (x) => about(210, 0.02) * (1 - 0.4 * x),
        0.13,
        "triangle",
        fall
      );
      if (Math.random() < 0.22) {
        const f = about(1250, 0.15);
        k.bend(0.03, 0.09, (x) => f * (1 + 0.5 * x), 0.05, "triangle");
      }
    },
    // Hnnng... wheee!
    leap: (k) => {
      k.mouth(
        0,
        0.2,
        [150, 260, 300],
        [
          [400, 1100],
          [700, 1300],
        ],
        0.3,
        0.04
      );
      k.crowd(0.04, 0.6, 400, 2100, 0.3);
      const top = about(1050, 0.12);
      k.bend(
        0.08,
        1.1,
        (x) => 330 + (top - 330) * Math.sin(Math.PI * (0.1 + 0.62 * x)),
        0.15,
        "sine",
        (x) => Math.min(1, x * 9) * (1 - x)
      );
    },
    // Both feet, and the judges like it.
    tada: (k, _n, key) => {
      k.low(0, 0.3, 460, 0.65);
      k.wet(0, 0.12, 1800, 600, 0.3);
      for (const [at, long] of [
        [0.1, 0.12],
        [0.27, 0.62],
      ])
        for (const up of at < 0.2 ? [3, 5] : [4, 5, 7])
          k.bend(at, long, () => rungOf(key, up, 64), 0.07, "sawtooth");
      k.ring(0.3, 0.7, rungOf(key, 9, 76), 0.07);
    },
    // Hup! And a knee that has done this before.
    squat: (k) => {
      another("squat", [
        () =>
          k.mouth(
            0,
            0.16,
            [180, 235, 150],
            [
              [500, 1000],
              [650, 1100],
            ],
            0.34,
            0.05
          ),
        () =>
          k.mouth(
            0,
            0.22,
            [150, 175, 130],
            [
              [350, 800],
              [450, 900],
            ],
            0.36,
            0.07
          ),
        () => {
          for (let i = 0; i < 5; i += 1)
            k.note(i * 0.035, 0.03, 700 + 90 * i, 600, 0.12, "triangle");
        },
      ])();
    },
    oof: (k) => {
      k.low(0, 0.16, 420, 0.5);
      k.mouth(
        0.02,
        0.26,
        [240, 190, 120],
        [
          [420, 800],
          [520, 900],
          [300, 600],
        ],
        0.4,
        0.06
      );
    },
  },
};
