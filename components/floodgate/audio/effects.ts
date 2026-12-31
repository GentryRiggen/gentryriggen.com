import {
  add,
  atOnce,
  between,
  bubble,
  finished,
  hit,
  hush,
  line,
  type Luck,
  luckOf,
  RATE,
  ringing,
  silence,
  type Slowly,
  struck,
  swept,
  thud,
  wander,
} from "./dsp";
import type { SoundId } from "./types";

/**
 * Every noise in the game, a few versions of each, worked out before they are
 * needed. The ones with notes in them (a goal, a find) are in stings.ts.
 */
const TAU = 2 * Math.PI;

/** A long one is made a layer at a time. */
type Make = (
  luck: Luck,
  version: number
) => Float32Array | Slowly<Float32Array>;
interface Recipe {
  /** How many versions there are; the one heard last never comes next. */
  versions: number;
  /** Loudness of the smallest and the biggest. */
  level: readonly [number, number];
  /** Played slower the bigger it is: from this speed to this one. */
  speed: readonly [number, number];
  /** The shortest time between two of them. */
  gap: number;
  make: Make;
}

/** Bits of earth, falling where they like. */
function crumbs(
  out: Float32Array,
  luck: Luck,
  at: number,
  seconds: number,
  many: number,
  level: number,
  from = 500,
  to = 2600
) {
  for (let i = 0; i < many; i += 1) {
    const f = between(luck, from, to);
    const tau = 1.6 / f + 0.0012;
    const when = at + seconds * luck() ** 1.4;
    const much = level * (0.15 + 0.85 * luck() ** 2);
    const filter = swept();
    add(
      out,
      when,
      tau * 6,
      (t) => much * 2.4 * filter((luck() * 2 - 1) * hit(t, tau), f, 2.2).band
    );
  }
}

/** Water thrown up: a sheet, then the drops of it. */
function spray(
  out: Float32Array,
  luck: Luck,
  at: number,
  seconds: number,
  level: number,
  drops: number
) {
  hush(
    out,
    at,
    seconds,
    luck,
    (t) => level * 1.5 * hit(t, seconds * 0.2, 0.012),
    (t) => 700 + 1500 * Math.exp(-t / (seconds * 0.25)),
    0.7
  );
  for (let i = 0; i < drops; i += 1) {
    const x = luck() ** 1.5;
    bubble(
      [out],
      at + 0.02 + seconds * 0.9 * x,
      between(luck, 420, 2400),
      level * (0.14 + 0.5 * luck() ** 3) * (1 - 0.6 * x),
      0.3 * luck()
    );
  }
}

/** One iron tooth falling into the next: short, dark, heavy. */
function clank(
  out: Float32Array,
  luck: Luck,
  at: number,
  level: number,
  f: number,
  ring: number
) {
  struck(out, at, level, [
    [f * (1 + 0.02 * luck()), 1, 0.045 * ring],
    [f * 1.83, 0.7, 0.06 * ring],
    [f * 2.74, 0.55, 0.05 * ring],
    [f * 4.21, 0.32, 0.028 * ring],
    [f * 5.93, 0.16, 0.016 * ring],
  ]);
  hush(
    out,
    at,
    0.03,
    luck,
    (t) => level * 0.8 * hit(t, 0.005, 0.0004),
    () => 1700,
    0.7
  );
}

/** Wood or packed earth giving way in little jerks, faster and faster. */
function creak(
  out: Float32Array,
  luck: Luck,
  at: number,
  seconds: number,
  level: number
) {
  let when = 0;
  const hollow = [between(luck, 330, 420), between(luck, 720, 900), 1500];
  while (when < seconds) {
    const x = when / seconds;
    struck(
      out,
      at + when,
      level * (0.35 + 0.65 * x) * (0.6 + 0.4 * luck()),
      hollow.map(
        (f, i) => [f * (1 + 0.16 * x), [1, 0.7, 0.3][i], 0.007] as const
      )
    );
    when += (0.021 - 0.012 * x) * (0.7 + 0.6 * luck());
  }
}

/** Something splitting. */
function crack(out: Float32Array, luck: Luck, at: number, level: number) {
  for (let i = 0; i < 4; i += 1) {
    const f = between(luck, 700, 2600);
    hush(
      out,
      at + i * 0.011 * (0.4 + luck()),
      0.09,
      luck,
      (t) => level * (1 - 0.18 * i) * 2.4 * hit(t, 0.009, 0.0003),
      () => f,
      1.2
    );
  }
  struck(out, at, level * 0.6, [
    [between(luck, 380, 520), 1, 0.02],
    [between(luck, 900, 1200), 0.6, 0.012],
  ]);
}

const QUACK_MOUTH = [
  [620, 3, 0.7],
  [1250, 5, 1],
  [2350, 6, 0.6],
] as const;

function quack(out: Float32Array, luck: Luck, at: number, long: number) {
  const pitch = between(luck, 215, 265);
  const mouth = QUACK_MOUTH.map(([f, q, level]) => ({
    f,
    q,
    level,
    filter: swept(),
  }));
  let phase = 0;
  add(out, at, long, (t) => {
    const x = t / long;
    phase += (pitch * (1.12 - 0.34 * x) * (1 + 0.03 * luck())) / RATE;
    const reed = 2 * (phase % 1) - 1 + 0.25 * (luck() - 0.5);
    const open = Math.sin(Math.PI * Math.min(1, x * 2.6 + 0.12));
    let v = 0;
    for (const m of mouth)
      v +=
        m.level *
        m.filter(reed, m.f * (0.8 + 0.3 * Math.max(open, 1 - x)), m.q).band;
    return (
      v * Math.min(1, t / 0.008) * Math.min(1, (1 - x) * 5) * (1 - 0.4 * x)
    );
  });
}

/** The surge behind a broken dam: a wall of water, then what follows it. */
function* surge(
  out: Float32Array,
  luck: Luck,
  at: number,
  seconds: number,
  level: number
): Slowly<void> {
  const swell = line([
    [0, 0],
    [0.14, 0.75],
    [0.42, 1],
    [0.9, 0.7],
    [seconds, 0],
  ]);
  // It comes in lumps, not in one breath.
  const lumps = wander(Math.floor(luck() * 9999), seconds, 5);
  const env = (t: number) =>
    level * swell(t) * Math.max(0.15, 0.75 + 0.55 * lumps(t));
  const up = line([
    [0, 900],
    [0.1, 420],
    [0.45, 640],
    [1.1, 400],
    [seconds, 210],
  ]);
  hush(out, at, seconds, luck, (t) => 3.4 * env(t), up, 0.7);
  yield;
  hush(
    out,
    at,
    seconds,
    luck,
    (t) => 1.7 * env(t),
    (t) => up(t) * 2.9,
    0.8
  );
  yield;
  hush(
    out,
    at,
    seconds,
    luck,
    (t) => 0.3 * env(t),
    (t) => up(t) * 6,
    0.7
  );
  yield;
  for (let i = 0; i < 260; i += 1) {
    const when = (seconds - 0.2) * luck() ** 1.25;
    bubble(
      [out],
      at + 0.1 + when,
      between(luck, 170, 1500),
      level * (0.12 + 0.9 * luck() ** 3) * swell(when),
      0.35 * luck()
    );
  }
}

export type Noise = Exclude<
  SoundId,
  "goal" | "awake" | "find" | "held" | "over" | "best"
>;

export const RECIPES: Record<Noise, Recipe> = {
  dig: {
    versions: 6,
    level: [0.22, 0.45],
    speed: [1.12, 0.9],
    gap: 0.12,
    make(luck) {
      const out = silence(0.34);
      const turn = 0.06 + 0.04 * luck();
      const top = between(luck, 900, 1300);
      // The blade goes in, and the earth comes away.
      hush(
        out,
        0,
        0.24,
        luck,
        (t) => 1.3 * Math.sin(Math.PI * Math.min(1, t / 0.24)) ** 1.5,
        line([
          [0, 420],
          [turn, top],
          [0.24, 520],
        ]),
        1.1
      );
      crumbs(out, luck, 0.03, 0.24, 42, 0.8);
      thud(out, 0.01, 0.4, 230, 130, 0.03);
      return finished(out);
    },
  },
  pile: {
    versions: 5,
    level: [0.4, 0.7],
    speed: [1.12, 0.88],
    gap: 0.13,
    make(luck) {
      const out = silence(0.3);
      const f = between(luck, 170, 230);
      thud(out, 0.004, 0.8, f * 2, f * 1.2, 0.035, 1.6);
      hush(
        out,
        0,
        0.12,
        luck,
        (t) => 1.2 * hit(t, 0.022, 0.004),
        () => 480,
        0.8
      );
      crumbs(out, luck, 0.02, 0.2, 16, 0.4, 400, 1700);
      return finished(out);
    },
  },
  stone: {
    versions: 6,
    level: [0.42, 0.7],
    speed: [1.14, 0.86],
    gap: 0.14,
    make(luck, version) {
      const out = silence(0.36);
      const f = between(luck, 640, 940);
      const clack = (at: number, level: number, up: number) => {
        struck(out, at, level, [
          [f * up, 1, 0.013],
          [f * up * 1.52, 0.8, 0.011],
          [f * up * 2.37, 0.6, 0.008],
          [f * up * 3.6, 0.25, 0.005],
          [f * up * 0.46, 0.5, 0.02],
        ]);
        hush(
          out,
          at,
          0.02,
          luck,
          (t) => level * 0.9 * hit(t, 0.003, 0.0003),
          () => 2100,
          0.7
        );
      };
      clack(0.002, 1, 1);
      clack(0.05 + 0.05 * luck(), 0.5, 1.13);
      if (version % 2) clack(0.13 + 0.05 * luck(), 0.28, 0.93);
      crumbs(out, luck, 0.02, 0.2, 10, 0.18, 900, 2600);
      return finished(out);
    },
  },
  boom: {
    versions: 3,
    level: [0.8, 1.25],
    speed: [1.15, 0.92],
    gap: 0.18,
    make(luck) {
      const out = silence(2.5);
      crack(out, luck, 0.002, 0.7);
      thud(out, 0.006, 0.85, 190, 52, 0.17, 3.4);
      // What a small speaker can play of it.
      thud(out, 0.006, 1, 560, 215, 0.13, 3);
      const open = (t: number) => 240 + 2300 * Math.exp(-t / 0.16);
      hush(
        out,
        0.004,
        1.5,
        luck,
        (t) => 2.9 * hit(t, 0.24, 0.004),
        open,
        0.6,
        "low"
      );
      hush(
        out,
        0.05,
        2.2,
        luck,
        (t) => 2.6 * hit(t, 0.5, 0.05) * (0.75 + 0.25 * Math.sin(23 * t + 3)),
        (t) => 330 - 90 * t,
        0.7
      );
      // The earth it threw, coming down again.
      for (let i = 0; i < 17; i += 1) {
        const at = 0.42 + 1.4 * luck() ** 1.2;
        const f = between(luck, 150, 330);
        const level = (0.12 + 0.34 * luck()) * (1.25 - 0.5 * at);
        thud(out, at, level, f * 1.8, f, 0.022, 1.5);
        crumbs(out, luck, at, 0.09, 5, level * 0.9, 500, 2000);
      }
      crumbs(out, luck, 0.3, 1.8, 110, 0.22, 500, 2300);
      return finished(out, 0.95, 0.3);
    },
  },
  plop: {
    versions: 5,
    level: [0.34, 0.55],
    speed: [1.25, 0.72],
    gap: 0.09,
    make(luck) {
      const out = silence(0.55);
      const f = between(luck, 300, 420);
      let phase = 0;
      add(out, 0.012, 0.3, (t) => {
        phase += (TAU * f * (0.85 + 1.15 * (t / 0.16) ** 1.4)) / RATE;
        return 1.1 * Math.sin(phase) * hit(t, 0.045, 0.004);
      });
      spray(out, luck, 0, 0.4, 0.34, 14);
      return finished(out);
    },
  },
  splash: {
    versions: 5,
    level: [0.26, 0.65],
    speed: [1.25, 0.76],
    gap: 0.09,
    make(luck) {
      const out = silence(1.1);
      spray(out, luck, 0.02, 0.95, 0.75, 85);
      hush(
        out,
        0,
        0.4,
        luck,
        (t) => 2 * hit(t, 0.07, 0.008),
        (t) => 300 + 500 * Math.exp(-t / 0.05),
        0.8
      );
      thud(out, 0, 0.35, 300, 140, 0.04);
      return finished(out, 0.9, 0.2);
    },
  },
  burst: {
    versions: 4,
    level: [0.75, 1.25],
    speed: [1.12, 0.92],
    gap: 0.5,
    *make(luck, version) {
      const out = silence(3.6);
      const strain = 0.3 + 0.1 * luck();
      creak(out, luck, 0, strain, 0.55);
      crack(out, luck, strain * 0.62, 0.45);
      if (version % 2) crack(out, luck, strain * 0.85, 0.35);
      crack(out, luck, strain, 1);
      thud(out, strain, 0.8, 300, 88, 0.12, 2.8);
      thud(out, strain, 0.7, 560, 230, 0.09, 2.4);
      crumbs(out, luck, strain, 0.7, 70, 0.5, 350, 2000);
      yield;
      yield* surge(out, luck, strain + 0.03, 3, 0.72);
      // Lumps of the wall going with it.
      for (let i = 0; i < 9; i += 1) {
        const f = between(luck, 140, 300);
        thud(out, strain + 0.12 + 1.2 * luck(), 0.3 * luck(), f * 1.7, f, 0.03);
      }
      return finished(out, 0.95, 0.5);
    },
  },
  steam: {
    versions: 4,
    level: [0.16, 0.34],
    speed: [1.12, 0.86],
    gap: 0.28,
    make(luck) {
      const out = silence(1.6);
      const body = between(luck, 2300, 3100);
      const env = (t: number) =>
        hit(t, 0.38, 0.035) * (0.8 + 0.2 * Math.sin(31 * t + 5 * luck()));
      hush(
        out,
        0,
        1.6,
        luck,
        (t) => 1.1 * env(t),
        (t) => body * (1 - 0.35 * t),
        0.9
      );
      hush(
        out,
        0,
        1.6,
        luck,
        (t) => 0.9 * env(t),
        () => 900,
        0.8
      );
      // Spitting.
      for (let i = 0; i < 26; i += 1)
        bubble(
          [out],
          1.1 * luck() ** 1.3,
          between(luck, 500, 1900),
          0.35 * luck(),
          0.8 * luck()
        );
      return finished(out, 0.9, 0.4);
    },
  },
  "gate-up": {
    versions: 3,
    level: [0.8, 0.85],
    speed: [1.04, 0.96],
    gap: 0.25,
    make(luck) {
      const out = silence(1.7);
      const teeth = 6;
      let at = 0.03;
      for (let i = 0; i < teeth; i += 1) {
        clank(
          out,
          luck,
          at,
          0.4 + 0.05 * i,
          (i % 2 ? 205 : 182) * (1 + 0.02 * i),
          0.8
        );
        // The pawl behind the wheel.
        clank(out, luck, at + 0.045, 0.16, 520, 0.4);
        at += 0.15 - 0.009 * i;
      }
      // The door drags in its slot, then comes home.
      hush(
        out,
        0,
        at,
        luck,
        (t) => 0.75 * Math.min(1, t / 0.1) * (0.6 + 0.4 * Math.sin(43 * t)),
        (t) => 260 + 120 * (t / at),
        1.6
      );
      clank(out, luck, at + 0.03, 1, 196, 2.2);
      thud(out, at + 0.03, 0.6, 420, 190, 0.07, 2.2);
      return finished(out, 0.9, 0.3);
    },
  },
  "gate-down": {
    versions: 3,
    level: [0.85, 0.9],
    speed: [1.04, 0.96],
    gap: 0.25,
    make(luck) {
      const out = silence(1.5);
      let at = 0.01;
      // The chain runs out, faster and faster.
      for (let i = 0; i < 9; i += 1) {
        clank(out, luck, at, 0.2 + 0.03 * i, between(luck, 300, 420), 0.45);
        at += 0.075 - 0.005 * i;
      }
      hush(
        out,
        0,
        at,
        luck,
        (t) => (0.7 * t) / at,
        (t) => 420 - 180 * (t / at),
        1.4
      );
      clank(out, luck, at, 1.1, 178, 2);
      thud(out, at, 0.9, 430, 165, 0.09, 2.6);
      // And the last of the water under it.
      hush(
        out,
        at,
        0.7,
        luck,
        (t) => 0.7 * hit(t, 0.16, 0.02),
        (t) => 900 - 700 * t,
        0.9
      );
      return finished(out, 0.9, 0.3);
    },
  },
  wave: {
    versions: 3,
    level: [0.24, 0.5],
    speed: [1.12, 0.86],
    gap: 1.2,
    make(luck) {
      const out = silence(3.4);
      const top = 0.75 + 0.2 * luck();
      const env = (t: number) =>
        t < top ? (t / top) ** 2.2 : Math.exp(-(t - top) / 0.55);
      hush(
        out,
        0,
        3.4,
        luck,
        (t) => 2.4 * env(t),
        (t) => 230 + 520 * env(t),
        0.6
      );
      hush(
        out,
        top - 0.1,
        2.7,
        luck,
        (t) => 0.75 * hit(t, 0.6, 0.12),
        (t) => 2100 - 480 * t,
        0.7
      );
      for (let i = 0; i < 90; i += 1)
        bubble(
          [out],
          top + 1.7 * luck() ** 1.3,
          between(luck, 380, 1900),
          0.3 * luck() ** 2,
          0.3 * luck()
        );
      return finished(out, 0.9, 0.6);
    },
  },
  tap: {
    versions: 4,
    level: [0.42, 0.42],
    speed: [1.05, 0.95],
    gap: 0.05,
    make(luck) {
      const out = silence(0.1);
      const f = between(luck, 780, 900);
      struck(out, 0.002, 1, [
        [f, 1, 0.012],
        [f * 2.6, 0.35, 0.006],
        [f * 0.5, 0.4, 0.014],
      ]);
      return finished(out, 0.9, 0.02);
    },
  },
  gone: {
    versions: 3,
    level: [0.16, 0.2],
    speed: [1.08, 0.9],
    gap: 0.5,
    make(luck) {
      const out = silence(1.7);
      const from = between(luck, 900, 1150);
      let phase = 0;
      // A long way down, and a small splash at the bottom.
      add(out, 0, 0.85, (t) => {
        const x = t / 0.85;
        const f = from * (1 - 0.68 * x ** 1.3) * (1 + 0.012 * Math.sin(38 * t));
        phase += (TAU * f) / RATE;
        return (
          0.5 *
          (Math.sin(phase) + 0.22 * Math.sin(2 * phase)) *
          Math.min(1, t / 0.03) *
          (1 - x) ** 0.9
        );
      });
      spray(out, luck, 0.98, 0.6, 0.42, 34);
      return finished(out, 0.9, 0.2);
    },
  },
  "no-earth": {
    versions: 3,
    level: [0.5, 0.5],
    speed: [1.03, 0.97],
    gap: 0.4,
    make(luck) {
      const out = silence(0.4);
      // An empty bucket.
      const f = between(luck, 300, 340);
      for (const [at, down] of [
        [0.002, 1],
        [0.13, 0.84],
      ])
        struck(out, at, 1, [
          [f * down, 1, 0.03],
          [f * down * 2.1, 0.5, 0.02],
          [f * down * 3.4, 0.3, 0.01],
        ]);
      crumbs(out, luck, 0.14, 0.2, 9, 0.14);
      return finished(out);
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
        quack(out, luck, at, long);
        at += long + 0.05 + 0.04 * luck();
      }
      return finished(out);
    },
  },
  piano: {
    versions: 3,
    level: [0.8, 0.95],
    speed: [1.06, 0.94],
    gap: 0.5,
    make(luck) {
      const out = silence(2.8);
      thud(out, 0.004, 0.9, 340, 150, 0.08, 2.4);
      crack(out, luck, 0.004, 0.4);
      // Every string at once, with the lid shut.
      for (let i = 0; i < 26; i += 1) {
        const f = between(luck, 130, 900);
        const tau = 0.5 + 0.7 * luck() * (300 / (f + 200));
        const at = 0.004 + 0.05 * luck() + (i % 5 === 0 ? 0.35 * luck() : 0);
        const level = 0.13 * (0.4 + 0.6 * luck());
        const off = 1 + 0.004 * luck();
        for (const [up, much, long] of [
          [1, 1, 1],
          [off, 0.7, 1],
          [2.003, 0.45, 0.4],
          [3.01, 0.25, 0.2],
        ])
          ringing(out, at, f * up, level * much, tau * long);
      }
      spray(out, luck, 0.05, 0.8, 0.3, 30);
      return finished(out, 0.92, 0.6);
    },
  },
};

export const NOISES = Object.keys(RECIPES) as Noise[];
export const isNoise = (id: SoundId): id is Noise => id in RECIPES;

export function* makeNoise(id: Noise, version: number): Slowly<Float32Array> {
  const luck = luckOf(NOISES.indexOf(id) * 131 + version * 17 + 5);
  const made = RECIPES[id].make(luck, version);
  return made instanceof Float32Array ? made : yield* made;
}
export const renderNoise = (id: Noise, version: number): Float32Array =>
  atOnce(makeNoise(id, version));
