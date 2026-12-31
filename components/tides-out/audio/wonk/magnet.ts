import { about, another, fall } from "../kit";
import type { WonkVoice } from "./types";

export const magnet: WonkVoice = {
  hasMotor: true,
  sounds: {
    // Wommm, wommm: like a fridge that has had an idea.
    hum: (k, n) => {
      const f = 104 + 40 * n;
      k.bend(
        0,
        0.62,
        (x) => f * (1 + 0.06 * Math.sin(x * 19)),
        0.17,
        "sawtooth",
        (x) => Math.sin(Math.PI * x)
      );
      k.bend(
        0,
        0.62,
        (x) => f * 4.02 * (1 + 0.09 * Math.sin(x * 19)),
        0.07,
        "sine",
        (x) => Math.sin(Math.PI * x)
      );
    },
    clang: (k, n) => {
      const f = about(820 - 420 * n, 0.12);
      k.ring(0, 0.34, f, 0.16);
      k.ring(0.012, 0.2, f * 1.48, 0.08);
      k.low(0, 0.1, 520, 0.4);
    },
    // Moo?!
    moo: (k) => {
      const f = about(1, 0.12);
      k.low(0, 0.1, 480, 0.4);
      k.mouth(
        0.03,
        0.62,
        another("moo", [
          [178, 205, 196, 150],
          [165, 240, 225, 190],
          [200, 188, 215, 260],
        ]).map((x) => x * f),
        [
          [260, 640],
          [520, 980],
          [640, 1050],
          [380, 760],
        ],
        0.85,
        0.03
      );
    },
    // A gnome, put out.
    hey: (k) => {
      const f = about(1, 0.14);
      k.low(0, 0.08, 560, 0.3);
      another("hey", [
        () =>
          k.mouth(
            0.02,
            0.2,
            [400 * f, 520 * f, 380 * f],
            [
              [500, 1900],
              [420, 2300],
            ],
            0.7
          ),
        () =>
          k.mouth(
            0.02,
            0.26,
            [520 * f, 430 * f, 300 * f],
            [
              [760, 1300],
              [480, 900],
            ],
            0.7
          ),
        () =>
          [0.02, 0.15].forEach((at) =>
            k.mouth(at, 0.1, [430 * f, 480 * f], [[640, 1700]], 0.7)
          ),
      ])();
    },
    // Everybody off!
    fling: (k, n) => {
      k.low(0, 0.5, 520, 0.6);
      k.wet(0, 0.5, 500, 2600, 0.36);
      k.bend(0, 0.24, (x) => 160 + 620 * x, 0.3, "triangle", fall);
      const many = 3 + Math.round(6 * n);
      for (let i = 0; i < many; i += 1)
        k.ring(0.04 + i * 0.05, 0.22, about(700 + 170 * (i % 4), 0.1), 0.09);
      k.mouth(
        0.12,
        0.55,
        [420, 640, 560, 300],
        [
          [700, 1500],
          [860, 1700],
          [520, 1000],
        ],
        0.45 + 0.4 * n,
        0.04
      );
    },
  },
  gaps: { clang: 0.07, moo: 0.3, hey: 0.18, fling: 0.4 },
};
