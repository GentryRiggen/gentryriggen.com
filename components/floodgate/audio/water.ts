import {
  between,
  bubble,
  hit,
  levelled,
  looped,
  luckOf,
  RATE,
  silence,
  type Slowly,
  swept,
  wander,
} from "./dsp";

/**
 * The river, and the lava and the sea: loops of different lengths, so that
 * together they never come round again. A brook is thousands of bubbles, each
 * a tiny bell; only a flood is a roar, and even that is kept low and moving,
 * for plain noise sounds like a radio between stations.
 */
export const BEDS = [
  "trickle",
  "babble",
  "rush",
  "roar",
  "lava",
  "surf",
  // The river leaning on the shut gate.
  "press",
  // Over dry ground, and later through what has grown on it.
  "wind",
  "leaves",
] as const;
export type Bed = (typeof BEDS)[number];

const SECONDS: Record<Bed, number> = {
  trickle: 9,
  babble: 8,
  rush: 7,
  roar: 10,
  lava: 11,
  surf: 19,
  press: 9,
  wind: 13,
  leaves: 11,
};

interface Brook {
  /** Bubbles a second, their pitch, and how many of them come in flurries. */
  many: number;
  from: number;
  to: number;
  flurry: number;
}

function* brook(sides: Float32Array[], seed: number, b: Brook): Slowly<void> {
  const seconds = sides[0].length / RATE;
  const luck = luckOf(seed);
  const crowd = wander(seed + 1, seconds, 1.6);
  const count = Math.round(b.many * seconds);
  for (let i = 0; i < count; i += 1) {
    if (i % 40 === 39) yield;
    const at = luck() * seconds;
    if (luck() < b.flurry * (0.5 - 0.7 * crowd(at))) continue;
    // Low ones are fewer, and louder.
    const f = b.to * (b.from / b.to) ** (luck() * luck());
    const level = (b.from / f) ** 0.7 * (0.1 + 0.9 * luck() ** 3);
    const rise = luck() < 0.4 ? 0.15 + 0.35 * luck() : 0.03;
    bubble(sides, at, f, level, rise, 0.12 + 0.76 * luck(), true);
  }
}

/**
 * Water over stones: noise in hollows that open and close, each cut twice so
 * that nothing hisses over it. `heave`: how much it comes in surges.
 */
function current(
  seed: number,
  seconds: number,
  hollows: readonly (readonly [f: number, much: number, level: number])[],
  q: number,
  heave = 0.3
) {
  const luck = luckOf(seed);
  const surge = wander(seed * 5, seconds, 0.8);
  const parts = hollows.map(([f, much, level], i) => ({
    f,
    much,
    level,
    once: swept(),
    twice: swept(),
    now: f,
    loud: 0,
    pitch: wander(seed * 7 + i, seconds, 0.9),
    swell: wander(seed * 11 + i, seconds, 2.4),
    flutter: wander(seed * 13 + i, seconds, 11),
  }));
  return looped(seconds, (t, n) => {
    if (n % 32 === 0)
      for (const p of parts) {
        const heaving = surge(t);
        p.now = p.f * 2 ** (p.much * (p.pitch(t) + 0.4 * heaving));
        p.loud =
          p.level *
          (1 + heave * heaving) *
          Math.max(0.1, 0.6 + 0.4 * p.swell(t) + 0.22 * p.flutter(t));
      }
    const x = luck() * 2 - 1;
    let v = 0;
    for (const p of parts)
      v += p.loud * p.twice(p.once(x, p.now, q).band, p.now, q).band;
    return v;
  });
}

const mixInto = (to: Float32Array, from: Float32Array, level: number) => {
  for (let n = 0; n < to.length; n += 1) to[n] += level * from[n];
};

const RENDERS: Record<Bed, (seconds: number) => Slowly<Float32Array[]>> = {
  *trickle(seconds) {
    const sides = [silence(seconds), silence(seconds)];
    yield* brook(sides, 11, { many: 36, from: 460, to: 2300, flurry: 1 });
    for (const i of [0, 1])
      mixInto(
        sides[i],
        yield* current(21 + i, seconds, [[900, 0.6, 1]], 1.6),
        0.05
      );
    return levelled(sides, 0.1);
  },
  *babble(seconds) {
    const sides = [silence(seconds), silence(seconds)];
    yield* brook(sides, 12, { many: 190, from: 330, to: 2300, flurry: 0.8 });
    const hollows = [
      [430, 0.6, 1],
      [980, 0.5, 0.55],
    ] as const;
    for (const i of [0, 1])
      mixInto(sides[i], yield* current(31 + i, seconds, hollows, 2), 0.42);
    return levelled(sides, 0.14);
  },
  *rush(seconds) {
    const sides = [silence(seconds), silence(seconds)];
    yield* brook(sides, 13, { many: 300, from: 210, to: 1500, flurry: 0.6 });
    const hollows = [
      [280, 0.5, 1.5],
      [620, 0.6, 1],
      [1300, 0.5, 0.42],
    ] as const;
    for (const i of [0, 1])
      mixInto(
        sides[i],
        yield* current(41 + i, seconds, hollows, 1.3, 0.5),
        1.5
      );
    return levelled(sides, 0.17);
  },
  *roar(seconds) {
    const sides = [silence(seconds), silence(seconds)];
    yield* brook(sides, 14, { many: 110, from: 130, to: 700, flurry: 0.7 });
    const hollows = [
      [105, 0.4, 2.2],
      [240, 0.6, 2.1],
      [470, 0.7, 1.35],
      [980, 0.7, 0.5],
    ] as const;
    for (const i of [0, 1])
      mixInto(
        sides[i],
        yield* current(51 + i, seconds, hollows, 1.1, 0.75),
        2.3
      );
    return levelled(sides, 0.2);
  },
  *lava(seconds) {
    const sides = [silence(seconds), silence(seconds)];
    const luck = luckOf(15);
    // Slow, thick bubbles that swell and go "blop".
    for (let i = 0; i < seconds * 3.2; i += 1)
      bubble(
        sides,
        luck() * seconds,
        between(luck, 95, 330),
        0.25 + 0.75 * luck() ** 2,
        0.5 + 0.7 * luck(),
        0.15 + 0.7 * luck(),
        true
      );
    // And a crust that cracks.
    for (let i = 0; i < seconds * 9; i += 1) {
      const from = Math.floor(luck() * sides[0].length);
      const tau = 0.0008 + 0.0025 * luck();
      const level = 0.35 * luck() ** 3;
      const side = sides[luck() < 0.5 ? 0 : 1];
      for (let n = 0; n < tau * 6 * RATE; n += 1)
        side[(from + n) % side.length] +=
          level * (luck() * 2 - 1) * hit(n / RATE, tau, 0.0002);
    }
    for (const i of [0, 1])
      mixInto(
        sides[i],
        yield* current(61 + i, seconds, [[210, 0.5, 1]], 0.9),
        0.5
      );
    return levelled(sides, 0.12);
  },
  *surf(seconds) {
    const sides = [silence(seconds), silence(seconds)];
    // Two waves to a round, neither like the other.
    const waves = [
      { at: 1.2, long: 7.4, big: 1 },
      { at: 10.4, long: 8, big: 0.72 },
    ];
    for (const i of [0, 1]) {
      const side = sides[i];
      const luck = luckOf(71 + i);
      const body = [swept(), swept()];
      const foam = [swept(), swept()];
      const both = (pair: typeof body, x: number, f: number) =>
        1.6 * pair[1](pair[0](x, f, 0.75).band, f, 0.75).band;
      for (const w of waves) {
        const late = i * 0.12;
        for (let n = 0; n < w.long * RATE; n += 1) {
          if (n % 4096 === 4095) yield;
          const x = n / RATE / w.long;
          const swell = Math.min(1, (x / 0.3) ** 2) * (1 - x) ** 1.6;
          const fizz =
            Math.max(0, Math.min(1, (x - 0.24) / 0.1)) * (1 - x) ** 2.2;
          const noise = luck() * 2 - 1;
          const to = Math.round((w.at + late) * RATE) + n;
          side[to % side.length] +=
            w.big *
            (2.6 *
              swell *
              both(body, noise, Math.round((260 + 420 * swell) / 8) * 8) +
              0.6 *
                fizz *
                both(foam, noise, Math.round((1900 - 1100 * x) / 16) * 16));
        }
      }
      mixInto(
        side,
        yield* current(73 + i, seconds, [[330, 0.4, 1]], 0.7),
        0.12
      );
    }
    // The foam goes out in bubbles.
    const luck = luckOf(75);
    for (const w of waves)
      for (let i = 0; i < 420; i += 1)
        bubble(
          sides,
          w.at + w.long * (0.3 + 0.55 * luck() ** 1.4),
          between(luck, 500, 2200),
          0.34 * w.big * luck() ** 3,
          0.3 * luck(),
          luck(),
          true
        );
    return levelled(sides, 0.1);
  },
  *press(seconds) {
    const sides = [silence(seconds), silence(seconds)];
    // Hollow, as heard through planks; a leak or two spits through them.
    const hollows = [
      [215, 0.12, 1.3],
      [325, 0.15, 1],
      [505, 0.2, 0.45],
    ] as const;
    for (const i of [0, 1])
      mixInto(sides[i], yield* current(81 + i, seconds, hollows, 5, 0.6), 1);
    yield* brook(sides, 83, { many: 14, from: 600, to: 2000, flurry: 1.2 });
    return levelled(sides, 0.12);
  },
  *wind(seconds) {
    const sides = [silence(seconds), silence(seconds)];
    const hollows = [
      [360, 0.7, 1],
      [760, 0.6, 0.35],
    ] as const;
    for (const i of [0, 1])
      mixInto(sides[i], yield* current(91 + i, seconds, hollows, 2.6, 0.9), 1);
    return levelled(sides, 0.1);
  },
  *leaves(seconds) {
    const sides = [silence(seconds), silence(seconds)];
    // Many small dry touches; more of them when the wind leans in.
    const luck = luckOf(95);
    const gust = wander(96, seconds, 0.5);
    for (let i = 0; i < seconds * 420; i += 1) {
      if (i % 200 === 199) yield;
      const at = luck() * seconds;
      if (luck() > 0.45 + 0.5 * gust(at)) continue;
      const tau = 0.002 + 0.006 * luck();
      const f = between(luck, 900, 2600);
      const level = 0.5 * luck() ** 2;
      const side = sides[luck() < 0.5 ? 0 : 1];
      const from = Math.floor(at * RATE);
      const filter = swept();
      for (let n = 0; n < tau * 6 * RATE; n += 1)
        side[(from + n) % side.length] +=
          level *
          filter((luck() * 2 - 1) * hit(n / RATE, tau, 0.001), f, 1.4).band;
    }
    for (const i of [0, 1])
      mixInto(
        sides[i],
        yield* current(97 + i, seconds, [[620, 0.5, 1]], 1, 0.8),
        0.06
      );
    return levelled(sides, 0.08);
  },
};

/** Takes a while: a little at each tick. */
export const renderBed = (bed: Bed): Slowly<Float32Array[]> =>
  RENDERS[bed](SECONDS[bed]);

const smooth = (from: number, to: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

export interface Weather {
  readonly rush: number;
  readonly lava: number;
  readonly isBeach: boolean;
  readonly tank: number;
  readonly surge: number;
  readonly green: number;
}

/** How loud each bed is when the water runs this hard. */
export function bedsAt(w: Weather): Record<Bed, number> {
  const { lava, isBeach, tank, surge, green } = w;
  const rush = Math.max(w.rush, 0.95 * smooth(0, 0.5, surge));
  // Nobody hears a breeze by a river in flood.
  const air = 1 - 0.85 * smooth(0.25, 0.6, rush);
  return {
    trickle: smooth(0.01, 0.1, rush) * (1 - 0.75 * smooth(0.3, 0.6, rush)),
    babble:
      0.85 * smooth(0.1, 0.36, rush) * (1 - 0.65 * smooth(0.55, 0.9, rush)),
    rush: 0.95 * smooth(0.34, 0.75, rush) * (1 - 0.35 * smooth(0.75, 1, rush)),
    roar: 1.3 * smooth(0.55, 1, rush),
    lava: 1.1 * Math.sqrt(Math.min(1, Math.max(0, lava))),
    surf: isBeach ? 1 - 0.4 * smooth(0.5, 1, rush) : 0,
    press: 0.9 * tank ** 1.6,
    wind: isBeach ? 0 : 0.34 * (1 - 0.8 * green) * air,
    leaves: 0.4 * smooth(0.15, 0.8, green) * air,
  };
}

/** The same water runs a little faster as it swells; a flood is a dark thing. */
export const paceAt = (rush: number): number => 0.93 + 0.14 * rush;
export const brightAt = (rush: number): number =>
  3600 + 1500 * rush * (1 - rush) * 4 - 900 * rush;
