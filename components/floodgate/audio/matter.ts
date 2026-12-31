import {
  add,
  between,
  bubble,
  hit,
  hush,
  hushing,
  line,
  type Luck,
  RATE,
  type Slowly,
  struck,
  swept,
  wander,
} from "./dsp";

/** What the noises are made of: earth, water, iron and wood. */
/** A long one is made a layer at a time. */
export type Make = (
  luck: Luck,
  version: number
) => Float32Array | Slowly<Float32Array>;
export interface Recipe {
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
export function crumbs(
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
export function spray(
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
export function clank(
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
export function creak(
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
export function crack(
  out: Float32Array,
  luck: Luck,
  at: number,
  level: number
) {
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

/** The surge behind a broken dam: a wall of water, then what follows it. */
export function* wallOfWater(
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
  yield* hushing(out, at, seconds, luck, (t) => 3.4 * env(t), up, 0.7);
  yield;
  yield* hushing(
    out,
    at,
    seconds,
    luck,
    (t) => 1.7 * env(t),
    (t) => up(t) * 2.9,
    0.8
  );
  yield;
  yield* hushing(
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
    if (i % 20 === 19) yield;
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
