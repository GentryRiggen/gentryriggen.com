import { about, fall } from "../kit";
import type { WonkVoice } from "./types";

/** A big, light, hollow thing full of air: ponng. */
export const ball: WonkVoice = {
  hasMotor: true,
  sounds: {
    boing: (k, n) => {
      const f = about(150 + 70 * n, 0.06);
      const long = 0.35 + 0.3 * n;
      k.bend(
        0,
        long,
        (x) => f * (1 + 0.55 * Math.exp(-9 * x)),
        0.4,
        "triangle",
        fall
      );
      k.bend(
        0,
        long * 0.8,
        (x) => f * 2.76 * (1 + 0.2 * Math.exp(-9 * x)),
        0.12,
        "sine",
        fall
      );
      k.low(0, 0.14, 520, 0.35 + 0.3 * n);
      k.wet(0, 0.03, 1900, 1100, 0.16);
    },
    hop: (k) => {
      k.bend(
        0,
        0.45,
        (x) => 170 + 460 * x + 60 * (1 - x) * Math.sin(x * 50),
        0.34,
        "triangle",
        fall
      );
      k.low(0, 0.16, 500, 0.4);
    },
    // Rubber, going round.
    squeak: (k, n) => {
      const f = about(720 + 420 * n, 0.12);
      k.bend(
        0,
        0.1,
        (x) => f * (1 + 0.35 * Math.sin(Math.PI * x)),
        0.05,
        "triangle"
      );
    },
  },
  gaps: { boing: 0.09, hop: 0.2, squeak: 0.12 },
};
