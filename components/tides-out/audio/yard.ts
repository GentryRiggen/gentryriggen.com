import { about, type Effect, fall, hold, type Kit } from "./kit";

/** The shipyard, and what the Titanic's lost parts answer a honk with. */
export type YardSoundId =
  | "partclang"
  | "partding"
  | "parttoot"
  | "parttick"
  | "partknock"
  | "chainon"
  | "crane"
  | "rivets"
  | "steam"
  | "shipwhistle";

/** Quieter from further off, and never silent. */
const by = (near: number) => 0.55 + 0.45 * Math.min(1, Math.max(0, near));

const clank = (k: Kit, at: number, f: number, gain: number) => {
  k.note(at, 0.5, f, f * 0.995, gain, "triangle");
  k.note(at, 0.32, f * 1.52, f * 1.5, gain * 0.7);
  k.note(at, 0.2, f * 2.73, f * 2.7, gain * 0.5);
  k.wet(at, 0.03, 3000, 1800, gain * 0.8);
};
/** Three pipes that don't quite agree, as hers never did. */
const chime = (
  k: Kit,
  at: number,
  seconds: number,
  f: number,
  gain: number
) => {
  for (const [up, loud] of [
    [1, 1],
    [1.26, 0.8],
    [1.5, 0.7],
    [2.01, 0.3],
  ])
    k.bend(
      at,
      seconds,
      (x) =>
        f *
        up *
        (0.93 + 0.07 * Math.min(1, x * 9)) *
        (1 + 0.006 * Math.sin(x * seconds * 38)),
      gain * loud,
      "triangle",
      hold
    );
  k.wet(at, seconds, 2100, 2500, gain * 0.5);
};

export const YARD_SOUNDS: Record<YardSoundId, Effect> = {
  partclang: (k, n) => {
    const f = about(330, 0.06);
    clank(k, 0, f, 0.3 * by(n));
    if (n > 0.5) clank(k, 0.22, f * 1.06, 0.2 * by(n));
  },
  partding: (k, n) =>
    [0, 0.26].forEach((at) => {
      k.ring(at, 1.2, 880, 0.3 * by(n));
      k.ring(at, 0.7, 1326, 0.12 * by(n));
    }),
  parttoot: (k, n) => {
    chime(k, 0, 0.22, 392, 0.13 * by(n));
    chime(k, 0.3, 0.5, 392, 0.13 * by(n));
  },
  parttick: (k, n) =>
    [0, 0.22, 0.44, 0.66].forEach((at, i) => {
      const f = i % 2 ? 900 : 1250;
      k.note(at, 0.07, f, f * 0.9, 0.3 * by(n), "triangle");
      k.wet(at, 0.02, 3400, 2500, 0.2 * by(n));
    }),
  partknock: (k, n) =>
    [0, 0.15, 0.3].forEach((at, i) => {
      const f = about(290 + 40 * i, 0.04);
      k.bend(
        at,
        0.12,
        (x) => f * (1 - 0.3 * x),
        0.34 * by(n),
        "triangle",
        fall
      );
      k.wet(at, 0.03, 1400, 800, 0.2 * by(n));
    }),
  chainon: (k) => {
    for (let i = 0; i < 9; i += 1) {
      const f = about(1500 + 90 * i, 0.12);
      k.note(i * 0.045, 0.09, f, f * 0.9, 0.13, "triangle");
      k.wet(i * 0.045, 0.03, 3600, 2200, 0.14);
    }
    clank(k, 0.44, 420, 0.3);
  },
  crane: (k) => {
    k.bend(
      0,
      2.7,
      (x) =>
        (190 + 90 * Math.min(1, x * 3) - 50 * Math.max(0, x - 0.8) * 5) *
        (1 + 0.02 * Math.sin(x * 190)),
      0.12,
      "sawtooth"
    );
    for (let i = 0; i < 12; i += 1)
      k.wet(0.15 + i * 0.2, 0.03, 2400, 1700, 0.12);
  },
  rivets: (k) => {
    for (let i = 0; i < 7; i += 1) clank(k, i * 0.085, about(620, 0.05), 0.2);
    clank(k, 0.75, 300, 0.36);
    k.low(0.75, 0.3, 420, 0.4);
  },
  steam: (k) => {
    k.wet(0, 2.2, 3200, 1900, 0.3);
    k.crowd(0, 2.2, 1500, 2600, 0.24);
  },
  shipwhistle: (k) => {
    chime(k, 0, 2.3, about(233, 0.01), 0.17);
    k.low(0, 2, 320, 0.12);
    k.crowd(0, 2.2, 1600, 2200, 0.08);
  },
};

export const YARD_GAP: Partial<Record<YardSoundId, number>> = {
  partclang: 0.12,
  chainon: 0.3,
  crane: 2,
  rivets: 0.5,
  steam: 1,
  shipwhistle: 0.9,
};
export const YARD_LEVEL: Partial<Record<YardSoundId, number>> = {
  partclang: 1.3,
  partding: 1.3,
  parttoot: 1.3,
  parttick: 2,
  partknock: 1.7,
  chainon: 1.5,
};
