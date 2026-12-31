import type { WonkVoice } from "./types";

/** Wind in the cloth, and a lamp-seller's tune when it starts. */
export const carpet: WonkVoice = {
  sounds: {
    on: (k) => {
      k.crowd(0, 0.5, 500, 1500, 0.28);
      // Up the scale a snake is charmed with.
      [0, 1, 4, 5, 7, 8, 7].forEach((step, i) => {
        const f = 392 * 2 ** (step / 12);
        k.bend(
          0.12 + i * 0.095,
          i === 6 ? 0.5 : 0.12,
          (x) => f * (1 + 0.02 * Math.sin(x * (i === 6 ? 34 : 9))),
          0.15,
          "triangle"
        );
      });
    },
    climb: (k) => {
      k.wet(0, 0.75, 420, 1500, 0.2, undefined, 1.4);
      k.bend(0, 0.7, (x) => 300 + 420 * x * x, 0.1, "triangle");
    },
    dive: (k, hard) => {
      const long = 0.5 + 0.6 * hard;
      k.bend(
        0,
        long,
        (x) => (1250 - 820 * x) * (1 + 0.02 * Math.sin(x * 60)),
        0.15
      );
      k.wet(0, long, 700, 2400, 0.16, undefined, 1.2);
    },
    // Whoosh, and the cloth cracks like a sheet on the line.
    swoop: (k, hard) => {
      k.wet(0, 0.7, 2600, 500, 0.24 + 0.2 * hard, undefined, 0.8);
      for (let i = 0; i < 4; i += 1) {
        k.low(0.04 + i * 0.085, 0.07, 700 - 90 * i, 0.4 * (1 - i * 0.2));
        k.wet(0.04 + i * 0.085, 0.05, 1500, 700, 0.18 * (1 - i * 0.2));
      }
    },
  },
};
