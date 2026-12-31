import { about, fall, rungOf } from "../kit";
import type { WonkVoice } from "./types";

export const long: WonkVoice = {
  hasMotor: true,
  sounds: {
    // Gulp, down it goes; higher the longer she is.
    grow: (k, n, key) => {
      const f = rungOf(key, Math.round(n * 12), 64);
      k.bend(0, 0.14, (x) => 230 + 500 * x * x, 0.24, "sine", fall);
      k.ring(0.1, 0.3, f, 0.13);
      k.ring(0.17, 0.4, f * 1.5, 0.1);
    },
    // A wave going down her: whhhhip...
    whip: (k, n) => {
      k.wet(0, 0.5, 420, 3400, 0.36);
      k.bend(0, 0.48, (x) => 220 + (700 + 500 * n) * x * x, 0.13, "sawtooth");
      const many = 3 + Math.round(6 * n);
      for (let i = 0; i < many; i += 1)
        k.ring((0.45 * i) / many, 0.08, about(760 + 60 * i, 0.05), 0.07);
    },
    // ...CRACK.
    crack: (k, n) => {
      k.wet(0, 0.035, 5200, 3000, 0.9);
      k.wet(0.012, 0.12, 2600, 900, 0.5);
      k.low(0, 0.3, 560, 0.5 + 0.3 * n);
      k.wet(0.16, 0.05, 3600, 2200, 0.16);
    },
    hit: (k) => {
      k.bend(0, 0.12, () => about(420, 0.2), 0.24, "triangle", fall);
      k.low(0, 0.12, 520, 0.4);
    },
  },
  gaps: { grow: 0.12, whip: 0.4, crack: 0.4, hit: 0.09 },
};
