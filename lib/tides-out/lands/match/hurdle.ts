import { paceOf, STEP } from "../../drive";
import { dice, TURN } from "../../math";
import type { Level, LandRun } from "../types";
import { HURDLE, saidIn } from "./words";
import { here, place, type Hurdle, type MatchWorld } from "./world";

/**
 * Athletics, as on television: from the side, one way, and a big jump. Then
 * the hurdles have a go.
 */
export const TRACK = {
  /** Where they stand, and how high. */
  hurdles: [
    [62, 5.4],
    [134, 6.4],
    [206, 9],
  ],
  house: 292,
  /** Where the flag begins, and the smallest hurdle in the world. */
  tape: 444,
  tiny: 532,
} as const;
const GO_X = 330;
const END_X = 566;

const stood = (x: number, high: number, z = 0): Hurdle => ({
  ...{ x, y: 0, z, high, flat: 0, mode: 0 },
  ...{ vx: 0, vy: 0, vz: 0, spin: 0, turn: 0 },
});

export const hurdle: Level = {
  id: "match-2",
  name: "Hurdle-y gurdle-y",
  line: HURDLE.line,
  won: HURDLE.won,
  says: saidIn(HURDLE),
  wonk: "legs",
  weight: 1.9,
  quick: 12.5,
  world(seed) {
    const roll = dice(seed);
    return place(
      {
        start: { x: 0, z: 0, yaw: 0 },
        half: 1200,
        flat: 0,
        flag: { x: TRACK.tape, z: 0 },
        // The other way: whoever runs that way at the start?
        gnome: { x: -30 - 40 * roll(), z: 0 },
      },
      {
        hurdles: {
          list: TRACK.hurdles.map(([x, high]) => stood(x, high)),
          runT: -1,
        },
      }
    );
  },
  cam({ d, tall }) {
    // From the seats, a little behind her and looking on ahead.
    const far = 60 + 44 * tall;
    const x = d.x + 14 - 4 * tall;
    return {
      eye: [x - 17, 20 + 8 * tall, far],
      at: [x + 4, 9.5 - 2 * tall, 0],
      fov: 44 + 6 * tall,
      quick: 8,
    };
  },
  step(r) {
    const { q, d } = r;
    const { n, flag } = q;
    const w = here(r);
    const { list } = w.hurdles!;
    if (!flag) return;
    // Her own lane, and either way along it.
    if (Math.cos(r.input.yaw) < -0.25 && r.input.gas > 0.1) n.isBack = 1;
    else if (r.input.gas > 0.1) n.isBack = 0;
    const way = n.isBack ? -1 : 1;
    const pace = paceOf(d);
    d.yaw = n.isBack ? Math.PI : 0;
    d.vx = pace * way;
    d.vz = 0;
    d.z = 0;
    if (d.x < -84) d.x = -84;
    if (d.x > END_X + 40) d.x = END_X + 40;

    if (w.hurdles!.runT < 0) {
      flag.isOn = false;
      for (const o of list) {
        if (o.flat > 0) o.flat = Math.min(1, o.flat + STEP * 5);
        else if (Math.abs(d.x - o.x) < 3.4 && d.y < o.high * 0.62) {
          // Straight through it.
          o.flat = 0.02;
          d.vx *= 0.42;
          r.noise("bonk", 0.7);
          r.noise("splinter");
          r.puff("star", o.x, 6, 0, 10);
          r.say(HURDLE.bonk);
        } else if (Math.abs(d.x - o.x) < 1.2 && d.isAir && !n[`over${o.x}`]) {
          n[`over${o.x}`] = 1;
          n.row = (n.row ?? 0) + 1;
          r.noise("pearl", 3 + n.row * 2);
          w.cheer = 1;
        }
      }
      if (d.x > TRACK.house - 66) r.say(HURDLE.house);
      if (d.x > GO_X) {
        w.hurdles!.runT = 0;
        r.say(HURDLE.run);
        r.noise("horn");
        list.forEach((o, i) => {
          o.mode = 1;
          o.x = d.x - 74 - i * 17;
          o.z = i % 2 ? 9 : -9;
          o.vx = 70;
        });
      }
      return;
    }
    race(r, w);
    if (d.x < TRACK.tape - 60 && !n.tripT) flag.isOn = false;
  },
  bot({ q, d, world }) {
    const next = (world as MatchWorld).hurdles!.list.find(
      (o) => o.mode === 0 && o.x > d.x
    );
    const gap = next ? next.x - d.x : 99;
    return {
      x: d.x + 40,
      z: 0,
      isTurbo: q.t > 0.5 && gap < 30 && gap > 8,
    };
  },
};

/** Past her they go, off with the flag, and over the tiniest one of all. */
function race(r: LandRun, w: MatchWorld): void {
  const { q, d } = r;
  const { n, flag } = q;
  const { list } = w.hurdles!;
  if (!flag) return;
  w.hurdles!.runT += STEP;
  const t = w.hurdles!.runT;
  const pace = Math.abs(d.vx);
  list.forEach((o, i) => {
    o.flat = Math.max(0, o.flat - STEP * 4);
    if (o.mode === 1) {
      // Always by her before the tape, however quick she is.
      const lead = ((d.x - GO_X) / (TRACK.tape - 24 - GO_X)) * 104 - 74;
      o.vx = Math.max(66, pace + 16);
      o.x = Math.max(o.x + o.vx * STEP, d.x + Math.min(34, lead) - i * 15);
      o.y = 2.6 * Math.abs(Math.sin(t * 12 + i));
      if (Math.floor(t * 6) !== Math.floor((t - STEP) * 6) && i === 0)
        r.noise("k-boop", 0.5);
      if (o.x < TRACK.tiny - 3) return;
      o.mode = 2;
      o.x = TRACK.tiny - 3;
      o.vx = 26 + 7 * i;
      o.vy = 34 - 5 * i;
      o.vz = i % 2 ? -7 : 7;
      o.spin = -(9 - 1.6 * i);
      r.noise("bonk", 1);
      r.noise(i === 0 ? "k-fall" : "splinter");
      r.puff("star", o.x, 5, o.z, 14);
      if (i > 0) return;
      n.tripT = STEP;
      r.say(HURDLE.trip);
      r.yell("Oof!");
      w.cheer = 1;
      return;
    }
    // Head over heels, and in a heap.
    if (o.y <= 0 && o.vy <= 0) return;
    o.vy -= 80 * STEP;
    o.x += o.vx * STEP;
    o.y += o.vy * STEP;
    o.z += o.vz * STEP;
    o.turn += o.spin * STEP;
    if (o.y > 0) return;
    o.y = 0;
    o.vy = 0;
    o.turn = -TURN / 4;
    r.noise("smash", 0.8);
    r.puff("dust", o.x, 0.5, o.z, 14);
  });
  const [first] = list;
  if (!n.tripT) {
    // Under its arm, as it were.
    if (first.x > TRACK.tape) {
      n.isTaken ||= 1;
      flag.x = first.x + 1;
      flag.z = first.z;
      flag.y = first.y + 7;
      flag.yaw = Math.PI;
    }
    return;
  }
  n.tripT += STEP;
  const u = Math.min(1, n.tripT / 1.1);
  const x0 = TRACK.tiny - 2;
  flag.x = x0 + (END_X - x0) * u;
  flag.z = -9 * (1 - u);
  flag.y = 7 * (1 - u) + 30 * 4 * u * (1 - u);
  const a = -TURN * 2 * u;
  // Over and over, across the picture.
  flag.q = u < 1 ? [0, 0, Math.sin(a / 2), Math.cos(a / 2)] : undefined;
  flag.yaw = 0;
  if (u < 1) return;
  if (!flag.isOn) {
    r.noise("boing", 1);
    r.puff("dust", flag.x, 0.5, 0, 12);
  }
  flag.isOn = true;
}
