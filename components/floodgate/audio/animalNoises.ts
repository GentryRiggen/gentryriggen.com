import { add, between, finished, type Luck, RATE, silence, swept } from "./dsp";
import type { Recipe } from "./matter";

/** Ducks, sheep, goats, pigs and gulls: a reed, and a mouth that opens and closes. */
type Mouth = readonly (readonly [f: number, q: number, level: number])[];

interface Cry {
  /** How long, in seconds, and its pitch along the way (0 to 1). */
  long: number;
  pitch: (x: number) => number;
  /** How far the mouth is open along the way, 0 to 1. */
  open: (x: number) => number;
  mouth: Mouth;
  /** How much the throat shakes, and how fast. */
  shake?: number;
  fast?: number;
  rough: number;
}

function cry(out: Float32Array, luck: Luck, at: number, c: Cry) {
  const mouth = c.mouth.map(([f, q, level]) => ({
    f,
    q,
    level,
    filter: swept(),
  }));
  let phase = 0;
  const from = 6 * luck();
  add(out, at, c.long, (t) => {
    const x = t / c.long;
    const shake = Math.sin(2 * Math.PI * (c.fast ?? 0) * t + from);
    phase +=
      (c.pitch(x) * (1 + 0.04 * (c.shake ?? 0) * shake + c.rough * luck())) /
      RATE;
    const reed = 2 * (phase % 1) - 1 + 2 * c.rough * (luck() - 0.5);
    const open = c.open(x);
    let v = 0;
    for (const m of mouth)
      v += m.level * m.filter(reed, m.f * (0.75 + 0.35 * open), m.q).band;
    return (
      v *
      (1 - 0.5 * (c.shake ?? 0) * (0.5 + 0.5 * shake)) *
      Math.min(1, t / 0.012) *
      Math.min(1, (1 - x) * 5) *
      (1 - 0.35 * x)
    );
  });
}

const DUCK: Mouth = [
  [620, 3, 0.7],
  [1250, 5, 1],
  [2350, 6, 0.6],
];
const SHEEP: Mouth = [
  [640, 4, 1],
  [1050, 5, 0.8],
  [2300, 6, 0.25],
];
const GOAT: Mouth = [
  [820, 4, 1],
  [1500, 5, 0.8],
  [2500, 6, 0.3],
];
const PIG: Mouth = [
  [430, 2.5, 1],
  [980, 3, 0.8],
  [1900, 4, 0.2],
];
const GULL: Mouth = [
  [1150, 2.5, 1],
  [2300, 3, 0.7],
];

/** Somebody small, talking behind a door: no words in it. */
const FOLK: Mouth = [
  [520, 4, 1],
  [1150, 5, 0.7],
  [2500, 6, 0.2],
];

export const ANIMALS = {
  /** Two to four syllables, and the last goes up or down. */
  folk: {
    versions: 7,
    level: [0.2, 0.26],
    speed: [1.3, 0.85],
    gap: 0.25,
    make(luck, version) {
      const out = silence(1);
      const home = between(luck, 185, 235);
      const times = 2 + (version % 3);
      const end = version % 2 ? 0.35 : -0.25;
      let at = 0.005;
      for (let i = 0; i < times; i += 1) {
        const isLast = i === times - 1;
        const long = (isLast ? 0.2 : 0.11) * (0.9 + 0.25 * luck());
        const from = home * between(luck, 0.92, 1.2);
        cry(out, luck, at, {
          long,
          pitch: (x) => from * (1 + (isLast ? end : 0.08) * x),
          open: (x) => 0.15 + 0.85 * Math.sin(Math.PI * x ** 0.7),
          mouth: FOLK,
          rough: 0.015,
        });
        at += long + 0.015 + 0.03 * luck();
      }
      return finished(out, 0.9, 0.05);
    },
  },
  quack: {
    versions: 5,
    level: [0.3, 0.36],
    speed: [1.12, 0.92],
    gap: 0.35,
    make(luck, version) {
      const out = silence(1);
      const times = [1, 2, 3, 2, 1][version];
      let at = 0.005;
      for (let i = 0; i < times; i += 1) {
        const long = (times === 1 ? 0.24 : 0.15) * (0.9 + 0.2 * luck());
        const home = between(luck, 215, 265);
        cry(out, luck, at, {
          long,
          pitch: (x) => home * (1.12 - 0.34 * x),
          open: (x) =>
            Math.max(Math.sin(Math.PI * Math.min(1, x * 2.6)), 1 - x),
          mouth: DUCK,
          rough: 0.03,
        });
        at += long + 0.05 + 0.04 * luck();
      }
      return finished(out);
    },
  },
  // A field away, not in the room.
  sheep: {
    versions: 4,
    level: [0.1, 0.16],
    speed: [1.12, 0.9],
    gap: 2,
    make(luck) {
      const out = silence(1.2);
      const home = between(luck, 250, 330);
      cry(out, luck, 0.01, {
        long: 0.75 + 0.35 * luck(),
        pitch: (x) => home * (0.94 + 0.2 * Math.sin(Math.PI * x ** 0.6)),
        open: (x) => Math.sin(Math.PI * Math.min(1, 0.1 + x) ** 0.55),
        mouth: SHEEP,
        shake: 0.9,
        fast: 8 + 2 * luck(),
        rough: 0.02,
      });
      return finished(out, 0.9, 0.1);
    },
  },
  goat: {
    versions: 4,
    level: [0.09, 0.14],
    speed: [1.12, 0.92],
    gap: 2,
    make(luck) {
      const out = silence(1);
      const home = between(luck, 380, 470);
      cry(out, luck, 0.01, {
        long: 0.5 + 0.3 * luck(),
        pitch: (x) => home * (1.08 - 0.22 * x),
        open: (x) => Math.sin(Math.PI * Math.min(1, 0.15 + x) ** 0.6),
        mouth: GOAT,
        shake: 1,
        fast: 11 + 2 * luck(),
        rough: 0.03,
      });
      return finished(out, 0.9, 0.1);
    },
  },
  /** Two or three grunts, to itself. */
  pig: {
    versions: 4,
    level: [0.1, 0.16],
    speed: [1.12, 0.9],
    gap: 2,
    make(luck, version) {
      const out = silence(1.2);
      let at = 0.01;
      for (let i = 0; i < 2 + (version % 2); i += 1) {
        const home = between(luck, 105, 135);
        const long = 0.14 + 0.1 * luck();
        cry(out, luck, at, {
          long,
          pitch: (x) => home * (1.2 - 0.35 * x),
          open: (x) => 1 - 0.7 * x,
          mouth: PIG,
          rough: 0.16,
        });
        at += long + 0.09 + 0.12 * luck();
      }
      return finished(out, 0.9, 0.1);
    },
  },
  gull: {
    versions: 4,
    level: [0.06, 0.11],
    speed: [1.08, 0.92],
    gap: 2,
    make(luck, version) {
      const out = silence(2.2);
      const home = between(luck, 640, 760);
      let at = 0.01;
      // A long call, then shorter ones: it is telling somebody off.
      for (let i = 0; i < 2 + version; i += 1) {
        const long = (i === 0 ? 0.42 : 0.24) * (0.9 + 0.2 * luck());
        cry(out, luck, at, {
          long,
          pitch: (x) => home * (1 + 0.55 * Math.sin(Math.PI * x ** 0.55)),
          open: (x) => Math.sin(Math.PI * x ** 0.7),
          mouth: GULL,
          rough: 0.015,
        });
        at += long + 0.07 + 0.05 * luck();
        if (at > 1.75) break;
      }
      return finished(out, 0.9, 0.1);
    },
  },
} satisfies Record<string, Recipe>;
