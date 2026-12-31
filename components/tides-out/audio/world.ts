import { CRASH, CRASH_GAP, CRASH_LEVEL, type CrashSoundId } from "./crash";
import {
  about,
  along,
  another,
  type Effect,
  fall,
  hold,
  type Kit,
  rungOf,
  squeaks,
} from "./kit";

/** What there is to hear out on the open sea bed. */
export type WorldSoundId =
  | CrashSoundId
  | "boing"
  | "cannon"
  | "whoosh"
  | "smash"
  | "topple"
  | "strike"
  | "goal"
  | "mystery"
  | "quackrain"
  | "grow"
  | "shrink"
  | "tractor"
  | "bonk"
  | "fireworks"
  | "swap";

/** A spring let go: a note that wobbles wide, then settles. */
const spring = (
  k: Kit,
  at: number,
  seconds: number,
  freq: number,
  gain: number,
  wobble = 11
) =>
  k.bend(
    at,
    seconds,
    (x) =>
      freq *
      (1 +
        0.42 * (1 - x) ** 1.6 * Math.sin(2 * Math.PI * wobble * seconds * x)),
    gain,
    "triangle",
    (x) => Math.min(1, x * 40) * (1 - x) ** 1.3
  );

/** A chord on the band's own ladder, brassy, with bells on. */
function brass(
  k: Kit,
  at: number,
  seconds: number,
  notes: readonly number[],
  gain: number
) {
  for (const f of notes) {
    k.bend(
      at,
      seconds,
      (x) => f * (0.98 + 0.02 * Math.min(1, x * 9)),
      gain,
      "sawtooth"
    );
    k.note(at, seconds, f * 2, f * 2, gain * 0.5, "triangle");
  }
}

/** Something hollow, struck: wood, plastic, a fridge. */
const clonk = (k: Kit, at: number, freq: number, gain: number) =>
  k.bend(at, 0.13, (x) => freq * (1 - 0.32 * x), gain, "triangle", fall);

export const WORLD: Record<WorldSoundId, Effect> = {
  ...CRASH,
  // Canvas, then springs; higher with every bounce, and giddy at the top.
  boing: (k, n) => {
    const up = Math.min(6, Math.max(0, n));
    const f = about(236 * 1.15 ** up, 0.03);
    k.low(0, 0.16, 480, 0.4);
    clonk(k, 0, 300, 0.16);
    spring(k, 0.03, 0.6 + 0.05 * up, f, 0.36 - 0.02 * up, about(11, 0.15));
    squeaks(k, 0.05, 2, 0.05);
    if (up >= 4)
      k.bend(
        0.16,
        0.55,
        (x) => f * (1.5 + 1.5 * x) * (1 + 0.03 * Math.sin(x * 60)),
        0.07
      );
  },
  // Whoomph, and away you go.
  cannon: (k) => {
    const top = about(1500, 0.12);
    k.low(0, 0.75, 520, 0.7);
    k.bend(0, 0.3, (x) => 330 - 230 * x, 0.36, "triangle", fall);
    k.wet(0, 0.5, 1500, 380, 0.42);
    k.wet(0.05, 1.1, 700, 1900, 0.1);
    const flight = another("cannon", [
      // Up and over.
      (x: number) => 0.5 + 0.5 * Math.sin(Math.PI * (0.15 + 0.75 * x)),
      // Still going up.
      (x: number) => 0.42 + 0.58 * x ** 0.6,
      // Out of sight.
      (x: number) => 1 - 0.55 * x ** 1.4,
    ]);
    k.bend(
      0.2,
      1.45,
      (x) => top * flight(x) * (1 + 0.012 * Math.sin(x * 75)),
      0.13,
      "sine",
      (x) => Math.min(1, x * 6) * (1 - x) ** 0.8
    );
  },
  // Round and round the inside of a very big pipe.
  whoosh: (k) => {
    const f = about(1, 0.1);
    const sweep = another("whoosh", [
      [420, 1500, 700, 2300, 600],
      [600, 2200, 1200, 2700, 900, 420],
      [380, 900, 2400, 1700, 520],
    ]);
    const half = Math.ceil(sweep.length / 2);
    k.crowd(0, 1.05, sweep[0] * f, Math.max(...sweep.slice(0, half)) * f, 0.42);
    k.crowd(0.6, 1.15, Math.max(...sweep) * f, sweep[sweep.length - 1], 0.46);
    k.bend(
      0,
      1.7,
      (x) => (170 + 0.22 * along(sweep, x)) * f,
      0.11,
      "triangle",
      (x) => Math.sin(Math.PI * x)
    );
  },
  // One toy, knocked. There may be thirty, so each is hardly anything.
  smash: (k, n) => {
    const hard = Math.min(1, Math.max(0, n));
    const gain = 0.45 + 0.55 * hard;
    const f = about(420, 0.4);
    clonk(k, 0, f, 0.3 * gain);
    k.wet(0, 0.05 + 0.06 * hard, about(1900, 0.3), 800, 0.16 * gain);
    if (hard > 0.55) k.low(0, 0.14, 520, 0.28 * gain);
    another("smash", [
      () => clonk(k, about(0.07, 0.3), f * 1.34, 0.17 * gain),
      () => k.ring(0.02, 0.14, about(1050, 0.3), 0.07 * gain),
      () =>
        k.bend(
          0.02,
          0.12,
          (x) => about(880, 0.03) * (1 + 0.4 * Math.sin(Math.PI * x)),
          0.09 * gain,
          "triangle"
        ),
      () => {
        clonk(k, about(0.05, 0.3), f * 0.8, 0.15 * gain);
        clonk(k, about(0.11, 0.2), f * 1.18, 0.1 * gain);
      },
    ])();
  },
  // Tick, tick, tick: up the ladder, and round its top for a long row.
  topple: (k, n, key) => {
    const at = Math.max(0, Math.floor(n));
    const f = about(rungOf(key, at > 14 ? 10 + (at % 5) : at), 0.006);
    k.note(0, 0.09, f, f * 0.96, 0.2, "triangle");
    k.note(0, 0.03, f * 2.7, f * 2.4, 0.07);
    k.wet(0, 0.02, about(2500, 0.2), 1500, 0.2);
  },
  // All ten, a fanfare for it, and one that couldn't make up its mind.
  strike: (k, _n, key) => {
    k.low(0, 0.5, 520, 0.42);
    k.wet(0, 0.28, 2300, 700, 0.3);
    for (let i = 0; i < 10; i += 1)
      clonk(
        k,
        0.02 + 0.5 * (i / 10) ** 1.4 + 0.03 * Math.random(),
        about(620, 0.42),
        0.24 * (1 - i / 14)
      );
    const beats = another("strike", [
      [0.5, 0.62, 0.74, 0.98],
      [0.5, 0.74, 0.86, 0.98],
      [0.5, 0.66, 0.82, 0.98],
    ]);
    beats.forEach((at, i) =>
      brass(
        k,
        at,
        i === 3 ? 0.75 : 0.11,
        [2, 3, 5].map((up) => rungOf(key, up + [0, 0, 1, 2][i], 64)),
        0.045
      )
    );
    k.crowd(0.75, 1.1, 800, 1300, 0.2);
    clonk(k, about(1.55, 0.06), about(560, 0.1), 0.12);
  },
  // The whole ground, and the man with the horn.
  goal: (k) => {
    k.crowd(0, 2.3, 650, 1250, 0.4);
    k.crowd(0.12, 2, 1700, 2500, 0.17);
    const f = about(233, 0.04);
    const parps = another("goal", [
      [[0.1, 1.15]],
      [
        [0.1, 0.2],
        [0.38, 0.2],
        [0.66, 0.85],
      ],
      [
        [0.1, 0.5],
        [0.7, 0.75],
      ],
    ]);
    for (const [at, seconds] of parps)
      for (const up of [1, 1.26, 1.5])
        k.bend(at, seconds, () => f * up, 0.055, "sawtooth");
    for (let i = 0; i < 12; i += 1)
      k.wet(
        0.7 + i * 0.11 + 0.06 * Math.random(),
        0.03,
        about(1700, 0.25),
        1100,
        0.15 * (1 - i / 15)
      );
  },
  // What is it... what is it... ta-daaa!
  mystery: (k, _n, key) => {
    const home = rungOf(key, 5, 64);
    another("mystery", [
      [0, 4, 8, 12],
      [0, 3, 6, 9],
      [0, 2, 6, 11],
    ]).forEach((up, i) => {
      const f = home * 2 ** ((up + 2) / 12);
      k.bend(
        i * 0.17,
        i === 3 ? 0.36 : 0.15,
        // The last one asks.
        (x) =>
          f * (i === 3 ? 1 + 0.3 * x * x : 1) * (1 + 0.02 * Math.sin(x * 40)),
        0.17,
        "triangle"
      );
    });
    for (let i = 0; i < 12; i += 1)
      k.wet(0.1 + i * 0.065, 0.03, 1700, 1300, 0.04 + 0.012 * i);
    brass(
      k,
      1,
      0.13,
      [2, 4, 5].map((up) => rungOf(key, up, 64)),
      0.055
    );
    brass(
      k,
      1.18,
      0.75,
      [4, 5, 7].map((up) => rungOf(key, up, 64)),
      0.06
    );
    k.wet(1.18, 0.5, 2600, 5200, 0.07);
    for (let i = 0; i < 6; i += 1)
      k.ring(1.3 + i * 0.07, 0.35, rungOf(key, 5 + ((i * 2) % 7)), 0.05);
  },
  // Forecast: ducks.
  quackrain: (k) => {
    for (let i = 0; i < 13; i += 1) {
      const at = 0.02 + i * 0.13 + 0.09 * Math.random();
      const f = 1.05 + 0.95 * Math.random();
      k.mouth(
        at,
        0.1 + 0.08 * Math.random(),
        [250 * f, 290 * f, 205 * f],
        [
          [780, 1800],
          [1050, 2300],
          [680, 1600],
        ],
        0.3 + 0.2 * Math.random(),
        0.06
      );
      if (i % 2) clonk(k, at + 0.12, about(420, 0.35), 0.1);
    }
  },
  // Pumped up, puff by puff, until the ground notices.
  grow: (k) => {
    const f = about(1, 0.06);
    const puffs = another("grow", [3, 4]);
    for (let i = 0; i < puffs; i += 1) {
      const at = i * 0.18;
      const from = 210 * f * 1.28 ** i;
      k.wet(at, 0.13, 900 + 250 * i, 1900 + 300 * i, 0.12);
      k.bend(
        at,
        0.17,
        (x) => from * (1 + 0.42 * x),
        0.15 + 0.03 * i,
        "triangle"
      );
    }
    const at = puffs * 0.18 + 0.04;
    k.low(at, 0.7, 480, 0.5);
    k.bend(at, 0.6, (x) => 330 * f * (1 - 0.45 * x), 0.22, "sawtooth", fall);
    spring(k, at, 0.7, 220 * f, 0.24, 6);
  },
  // Down the plughole of yourself, and: meep.
  shrink: (k) => {
    const f = about(1, 0.06);
    k.bend(
      0,
      0.62,
      (x) => f * (260 + 1050 * (1 - x) ** 1.5) * (1 + 0.05 * Math.sin(x * 55)),
      0.18,
      "triangle"
    );
    k.wet(0, 0.5, 2600, 600, 0.09);
    const meep = (at: number, seconds: number, up: number) =>
      k.mouth(
        at,
        seconds,
        [860 * up * f, 980 * up * f, 930 * up * f],
        [[1100, 2700]],
        0.6,
        0.01
      );
    another("shrink", [
      () => meep(0.72, 0.16, 1),
      () => {
        meep(0.7, 0.09, 1);
        meep(0.84, 0.13, 1.12);
      },
      () => meep(0.76, 0.24, 0.9),
    ])();
  },
  // They come in peace, and they'd like the cow.
  tractor: (k) => {
    const f = about(1, 0.07);
    const rate = about(9, 0.25);
    const seconds = 1.9;
    const climb = another("tractor", [
      (x: number) => 330 + 420 * x,
      (x: number) => 330 + 300 * x + 130 * Math.sin(x * Math.PI * 3),
      (x: number) => 760 - 380 * Math.sin(Math.PI * x),
    ]);
    const warble = (x: number) =>
      f * climb(x) * (1 + 0.09 * Math.sin(2 * Math.PI * rate * seconds * x));
    const swell = (x: number) =>
      hold(x) *
      (0.72 + 0.28 * Math.sin(2 * Math.PI * rate * 1.5 * seconds * x));
    k.bend(0, seconds, warble, 0.2, "sine", swell);
    k.bend(0, seconds, (x) => warble(x) * 1.502, 0.08, "triangle", swell);
    k.bend(0, seconds, (x) => warble(x) * 0.5, 0.07, "sawtooth", swell);
    k.wet(0, seconds, 2600, 4200, 0.03, 0.05);
  },
  // Bumper cars: all rubber, and somebody's spring.
  bonk: (k) => {
    const f = about(1, 0.1);
    k.low(0, 0.16, 520, 0.38);
    clonk(k, 0, 460 * f, 0.34);
    clonk(k, 0.012, 690 * f, 0.16);
    another("bonk", [
      () => spring(k, 0.06, 0.34, 330 * f, 0.13, 14),
      () => squeaks(k, 0.09, 2, 0.12),
      () => {
        clonk(k, 0.13, 540 * f, 0.15);
        k.ring(0.24, 0.2, about(1100, 0.15), 0.07);
      },
      () => parpLet(k, 0.12, f),
    ])();
  },
  // Three go up. Three go off.
  fireworks: (k) => {
    for (const i of [0, 1, 2]) {
      const at = i * about(0.42, 0.2);
      const top = about(1500, 0.25);
      const bang = at + 0.5;
      k.bend(
        at,
        0.46,
        (x) => 500 + top * x ** 0.7,
        0.05,
        "sine",
        (x) => Math.min(1, x * 8) * (1 - x * 0.7) * Math.min(1, (1 - x) * 14)
      );
      k.low(bang, 0.55, 520, 0.6);
      k.bend(bang, 0.2, (x) => 300 - 170 * x, 0.2, "triangle", fall);
      k.wet(bang, 0.32, 1500, 500, 0.24);
      if (another(`fireworks${i}`, [true, false, true]))
        k.wet(bang + 0.14, 0.75, 3200, 4600, 0.16, 0.024);
      else
        for (let s = 0; s < 4; s += 1)
          k.bend(
            bang + 0.12 + 0.09 * s,
            0.24,
            (x) => about(1900, 0.02) * (1 - 0.45 * x),
            0.05,
            "sine",
            fall
          );
    }
  },
  // Dropped in from a height: clunk, and up and down on her springs.
  swap: (k) => {
    const f = about(1, 0.08);
    k.low(0, 0.26, 520, 0.6);
    clonk(k, 0, 340 * f, 0.34);
    k.ring(0.01, 0.16, 760 * f, 0.1);
    k.ring(0.05, 0.14, 1180 * f, 0.06);
    spring(k, 0.07, 0.6, 250 * f, 0.24, about(9, 0.2));
    another("swap", [
      () => squeaks(k, 0.22, 3, 0.08),
      () => clonk(k, 0.3, 420 * f, 0.13),
      () => k.ring(0.42, 0.4, 1560 * f, 0.07),
    ])();
  },
};

/** A small, cross toot, not meant. */
function parpLet(k: Kit, at: number, f: number) {
  k.mouth(at, 0.13, [520 * f, 500 * f], [[950, 2200]], 0.5, 0.01);
}

/** At least this long between two of the same, s. */
export const WORLD_GAP: Partial<Record<WorldSoundId, number>> = {
  ...CRASH_GAP,
  boing: 0.12,
  cannon: 0.3,
  whoosh: 0.8,
  smash: 0.07,
  strike: 0.8,
  goal: 1,
  mystery: 1,
  quackrain: 1,
  grow: 0.4,
  shrink: 0.4,
  tractor: 1.2,
  bonk: 0.15,
  fireworks: 0.6,
  swap: 0.15,
};

/** Set by measuring them, as in effects.ts. */
export const WORLD_LEVEL: Partial<Record<WorldSoundId, number>> = {
  ...CRASH_LEVEL,
  cannon: 1.5,
  smash: 1.4,
  topple: 2.4,
  strike: 1.65,
  goal: 1.4,
  mystery: 1.3,
  shrink: 0.9,
  tractor: 0.8,
  bonk: 1.25,
  fireworks: 1.7,
  swap: 1.25,
};
