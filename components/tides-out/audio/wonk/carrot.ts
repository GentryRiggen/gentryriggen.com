import { about, fall } from "../kit";
import type { WonkVoice } from "./types";

export const carrot: WonkVoice = {
  sounds: {
    // Boip. Boip. Boip.
    hop: (k, n) => {
      const f = about(250 + 120 * n, 0.07);
      k.bend(0, 0.13, (x) => f * (1 + 1.1 * x * x), 0.2, "sine", fall);
      k.wet(0, 0.05, 1300, 800, 0.12);
    },
    // Head first: a crunch, and gone.
    dive: (k) => {
      for (let i = 0; i < 4; i += 1)
        k.wet(i * 0.035, 0.04, about(2600, 0.3), 1200, 0.42);
      k.low(0.04, 0.5, 520, 0.6);
      k.bend(0.05, 0.4, (x) => 620 * (1 - 0.75 * x), 0.2, "triangle", fall);
    },
    // Something the size of a bus going along under the floor.
    dig: (k, n) => {
      k.low(0, 0.26, about(330 + 150 * n, 0.2), 0.42);
      k.wet(0, 0.16, about(700, 0.25), about(480, 0.2), 0.14);
      k.note(0, 0.1, about(150 + 60 * n, 0.12), 110, 0.13, "triangle");
    },
    tip: (k) => {
      k.bend(0, 0.16, (x) => about(330) + 420 * x, 0.2, "triangle", fall);
      k.low(0, 0.12, 480, 0.4);
    },
    // POP, like a cork, and sand raining down after.
    burst: (k, n) => {
      k.low(0, 0.7, 540, 0.75);
      k.bend(0, 0.16, (x) => 190 + 900 * x ** 1.5, 0.42, "sine", fall);
      k.wet(0, 0.4, 700, 2800, 0.4);
      k.bend(
        0.08,
        0.75,
        (x) => (330 + 950 * n * Math.sqrt(x)) * (1 + 0.03 * Math.sin(x * 60)),
        0.15,
        "triangle"
      );
      for (let i = 0; i < 9; i += 1)
        k.wet(0.35 + i * 0.07, 0.05, about(2300, 0.3), 1500, 0.1);
    },
  },
  gaps: { dig: 0.14, tip: 0.12, burst: 0.3, dive: 0.25 },
};
