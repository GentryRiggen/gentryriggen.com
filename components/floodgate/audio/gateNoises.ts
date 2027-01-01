import {
  between,
  finished,
  hushing,
  line,
  type Luck,
  RATE,
  silence,
  type Slowly,
  struck,
  swept,
  add,
  thud,
  hit,
} from "./dsp";
import { clank, crumbs, type Recipe, wallOfWater } from "./matter";

/**
 * The gate with a river leaning on it, and what comes when it is let go. All
 * of it has to be heard on a tablet: the weight is in what lies between 200
 * and 900 Hz, not under it.
 */

/** Worked out this much at a time, so no frame is late. */
const PIECE_S = 0.25;

/**
 * Old timber under a load: it sticks and slips, many times a second, and the
 * planks ring with it. `slips` is how often, along the way (0 to 1).
 */
function* timber(
  out: Float32Array,
  luck: Luck,
  at: number,
  seconds: number,
  slips: (x: number) => number,
  planks: readonly (readonly [f: number, q: number, level: number])[],
  swell: (x: number) => number
): Slowly<void> {
  const rings = planks.map(([f, q, level]) => ({
    f,
    q,
    level,
    filter: swept(),
  }));
  const thin = swept();
  let phase = 1;
  let push = 0;
  let late = 1;
  const slip = (t: number) => {
    const x = t / seconds;
    phase += (slips(x) * late) / RATE;
    if (phase >= 1) {
      phase -= 1;
      // Never quite in time, or it would hum.
      late = 0.9 + 0.2 * luck();
      push = 0.35 + 0.65 * luck();
    }
    // Each slip is a tiny knock.
    const knock = push * (0.7 + 0.6 * (luck() - 0.5));
    push *= 0.955;
    let v = 0;
    for (const r of rings)
      v += r.level * r.filter(knock, r.f * (1 + 0.05 * x), r.q).band;
    // Too low for a tablet: it would only eat the room.
    return thin(v, 170, 0.7).high * swell(x);
  };
  for (let from = 0; from < seconds; from += PIECE_S) {
    add(out, at + from, Math.min(PIECE_S, seconds - from), (t) =>
      slip(from + t)
    );
    yield;
  }
}

const arch = (x: number) => Math.sin(Math.PI * Math.min(1, x)) ** 0.7;

export const GATE = {
  /** Now and then while the tank fills. */
  creak: {
    versions: 7,
    level: [0.1, 0.24],
    speed: [1.14, 0.86],
    gap: 0.4,
    *make(luck, version) {
      const long = 0.32 + 0.5 * luck();
      const out = silence(long + 0.1);
      const low = between(luck, 34, 52);
      const up = version % 2 ? 1.9 : 0.55;
      yield* timber(
        out,
        luck,
        0.01,
        long,
        (x) => low * (1 + (up - 1) * x),
        [
          [between(luck, 330, 430), 9, 1],
          [between(luck, 640, 820), 11, 0.7],
          [between(luck, 1250, 1600), 9, 0.22],
        ],
        arch
      );
      return finished(out, 0.9, 0.06);
    },
  },
  /** When it is nearly full: the whole gate leans. */
  groan: {
    versions: 4,
    level: [0.22, 0.34],
    speed: [1.06, 0.92],
    gap: 1.5,
    *make(luck) {
      const long = 1.5 + 0.5 * luck();
      const out = silence(long + 0.5);
      const low = between(luck, 58, 72);
      yield* timber(
        out,
        luck,
        0.01,
        long,
        (x) => low * (1.3 - 0.7 * x + 0.3 * Math.sin(5 * x)),
        [
          [between(luck, 205, 245), 7, 1.2],
          [between(luck, 380, 450), 9, 1],
          [between(luck, 700, 820), 9, 0.35],
        ],
        (x) => arch(x) * (0.75 + 0.25 * Math.sin(9 * x))
      );
      // Its iron answers.
      struck(out, long * 0.7, 0.05, [
        [between(luck, 290, 330), 1, 0.16],
        [between(luck, 610, 690), 0.5, 0.1],
      ]);
      return finished(out, 0.9, 0.2);
    },
  },
  /** The handle drops into one of its three stops: soft, with weight. */
  stop: {
    versions: 4,
    level: [0.3, 0.5],
    speed: [1.16, 0.84],
    gap: 0.07,
    make(luck) {
      const out = silence(0.3);
      clank(out, luck, 0.002, 0.5, between(luck, 380, 420), 0.55);
      thud(out, 0.004, 0.8, 520, 240, 0.028, 1.8);
      clank(out, luck, 0.034, 0.14, 760, 0.4);
      return finished(out, 0.9, 0.06);
    },
  },
  /**
   * A tank let go. A breath is held, the gate comes up, and for a moment the
   * river is only on its way; then the front of it arrives.
   */
  surge: {
    versions: 2,
    level: [0.55, 1.5],
    speed: [1.18, 0.94],
    gap: 2,
    *make(luck) {
      const out = silence(9);
      const go = 0.5;
      const front = 1.75;
      // The breath: everything is drawn towards the gate.
      yield* hushing(
        out,
        0,
        go,
        luck,
        (t) => 0.5 * (t / go) ** 2.4,
        (t) => 380 + 900 * (t / go) ** 2,
        1.6
      );
      clank(out, luck, go, 0.55, 190, 1.6);
      thud(out, go, 0.8, 520, 200, 0.11, 2.6);
      // Far off, and coming.
      yield* hushing(
        out,
        go + 0.05,
        front - go + 0.4,
        luck,
        line([
          [0, 0],
          [0.4, 0.1],
          [front - go, 1.5],
          [front - go + 0.35, 0],
        ]),
        line([
          [0, 260],
          [front - go, 620],
        ]),
        0.8
      );
      yield;
      // Here.
      thud(out, front, 0.75, 480, 170, 0.2, 3);
      thud(out, front + 0.09, 0.5, 260, 92, 0.24, 2.6);
      yield* wallOfWater(out, luck, front - 0.1, 5.2, 1.05);
      crumbs(out, luck, front, 1.4, 90, 0.35, 300, 1600);
      yield;
      // The long tail of it going down the valley.
      yield* hushing(
        out,
        front + 1.2,
        5.6,
        luck,
        (t) => 1.5 * hit(t, 1.5, 0.9),
        (t) => 420 - 38 * t,
        0.7
      );
      return finished(out, 0.95, 1.2);
    },
  },
} satisfies Record<string, Recipe>;
