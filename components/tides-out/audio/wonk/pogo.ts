import { about, type Kit, squeaks } from "../kit";
import type { WonkVoice } from "./types";

/** Boi-oi-oing, as low and as long as it was hard. */
function boing(k: Kit, hard: number, gain: number) {
  const long = 0.35 + 0.8 * hard;
  const from = about(330 - 150 * hard, 0.06);
  k.bend(
    0,
    long,
    (x) =>
      from *
      (1 + (0.7 + hard) * Math.sqrt(x)) *
      (1 + 0.32 * (1 - x) * Math.sin(2 * Math.PI * (4 + 7 * hard) * x)),
    gain,
    "triangle",
    (x) => Math.min(1, x * 40) * (1 - x) ** 1.3
  );
  k.ring(0, 0.16, about(1450, 0.08), 0.05);
}

export const pogo: WonkVoice = {
  sounds: {
    boing: (k, hard) => boing(k, hard, 0.24),
    launch: (k, hard) => {
      boing(k, hard, 0.36);
      k.wet(0.05, 1.1, 500, 3000, 0.24);
      k.bend(0.1, 1.2, (x) => 420 + 1500 * x * (1.4 - x), 0.13);
    },
    land: (k, hard) => {
      k.low(0, 0.16, 420, 0.3 + 0.4 * hard);
      k.bend(0, 0.12, (x) => 300 - 150 * x, 0.18, "triangle");
      if (hard > 0.5) squeaks(k, 0.05, 3, 0.09);
    },
    // Eeeeeerrrrk: any moment now.
    wind: (k) => {
      for (let i = 0; i < 9; i += 1)
        k.ring(i * 0.085, 0.08, 520 + 105 * i, 0.07);
      k.bend(
        0,
        0.85,
        (x) => (240 + 420 * x) * (1 + 0.05 * Math.sin(x * 130)),
        0.12,
        "sawtooth"
      );
    },
    // Honk, off somebody's roof.
    head: (k) => {
      boing(k, 0.5, 0.26);
      k.mouth(0, 0.22, [330, 300], [[700, 1500]], 0.7, 0.05);
      k.ring(0.02, 0.3, 860, 0.12);
    },
  },
  gaps: { wind: 0.4, head: 0.15 },
};
