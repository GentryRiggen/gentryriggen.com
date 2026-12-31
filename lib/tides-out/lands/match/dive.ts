import { paceOf, STEP } from "../../drive";
import { clamp, dice, smooth, TURN } from "../../math";
import { VOID } from "../place";
import type { Level, LandRun } from "../types";
import { DIVE, saidIn } from "./words";
import { fling, here, place, type Dive, type MatchWorld } from "./world";

/**
 * Up an absurd tower, watched from outside it: hold that way, and the whole
 * thing goes by. Then a long board, a very long way down, and a paddling pool
 * with other plans.
 */
export const TOWER = {
  /** From the middle to the middle of the road, at the foot; in this much
   *  each time round; and how wide the road is. */
  r: 47,
  step: 14.6,
  wide: 13,
  /** All the way up is this far round (radians), and this high. */
  round: 2.25 * TURN,
  high: 118,
  /** How far out the board goes. */
  board: 70,
  boardWide: 10,
  pool: 15,
} as const;
/** She comes to the top facing along the picture. */
const END = TURN / 4;
const angleAt = (round: number) => END + TOWER.round - round;
export const roadR = (round: number) => TOWER.r - (TOWER.step * round) / TURN;
export const roadY = (round: number) =>
  round <= 0 ? 0 : (TOWER.high * Math.min(round, TOWER.round)) / TOWER.round;
export const roadAtRound = (round: number) => {
  const a = angleAt(round);
  return {
    x: Math.cos(a) * roadR(round),
    y: roadY(round),
    z: Math.sin(a) * roadR(round),
    a,
  };
};
/** The nearest way round to `near` for a place: which turn of it this is. */
function roundOf(x: number, z: number, near: number): number {
  const at = angleAt(Math.atan2(z, x));
  // angleAt is its own way back: end + round - angle.
  return at + Math.round((near - at) / TURN) * TURN;
}

/** The road up, then the board, then the grass a long way below. */
function groundOf(v: Dive) {
  return (x: number, z: number) => {
    if (v.mode === 0) {
      const far = Math.hypot(x, z);
      if (far > TOWER.r + TOWER.step) return 0;
      const round = roundOf(x, z, v.round);
      return roadY(clamp(round, 0, TOWER.round));
    }
    if (v.mode > 1) return 0;
    if (x < TOWER.board && x > -14 && Math.abs(z) < 11) {
      const u = Math.max(0, x / TOWER.board);
      return TOWER.high - v.bend * u * u;
    }
    return VOID;
  };
}

export const dive: Level = {
  id: "match-5",
  name: "In at the deep end",
  line: DIVE.line,
  won: DIVE.won,
  says: saidIn(DIVE),
  wonk: null,
  quick: 18,
  world(seed) {
    const roll = dice(seed);
    const from = roadAtRound(-0.42);
    const bits: Dive = {
      ...{ mode: 0, round: -0.42, t: 0, bend: 0 },
      pool: { x: 104, z: 0, lift: 0, pace: 0, yaw: 0 },
    };
    const ground = groundOf(bits);
    const w = place(
      {
        start: { x: from.x, z: from.z, yaw: from.a - TURN / 4 },
        half: 500,
        flat: 0,
        flag: { x: 104, z: 0 },
        // Down there on the grass: a good diver could land on it.
        gnome: {
          x: 92 + 40 * roll(),
          z: (roll() < 0.5 ? -1 : 1) * (22 + 18 * roll()),
        },
      },
      { dive: bits },
      {
        ground,
        slope: (x, z, cx, cz) =>
          clamp(
            (ground(x + cx * 2, z + cz * 2) - ground(x - cx * 2, z - cz * 2)) /
              4,
            -1,
            1
          ),
      }
    );
    return w;
  },
  cam({ d, world, tall }) {
    const v = (world as MatchWorld).dive!;
    if (v.mode < 2) {
      // Outside it, and round it goes; along the board, straight on.
      const a = v.mode === 0 ? Math.atan2(d.z, d.x) : END;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const out = v.mode === 0 ? 0 : d.x;
      const far = 66 + 40 * tall + (v.mode === 0 ? Math.hypot(d.x, d.z) : 34);
      return {
        eye: [c * far + s * 9 + out, d.y + 17, s * far - c * 9],
        at: [
          c * 8 + s * 9 + out,
          d.y + (v.mode === 0 ? 4 : -2) - 5 * tall,
          s * 8 - c * 9,
        ],
        fov: 44 + 8 * tall,
        quick: 6,
      };
    }
    // Over her shoulder, and all the way down.
    const near = smooth(8, 60, d.y);
    return {
      eye: [
        Math.max(d.x - 8, 83) - 15 * (1 - near),
        d.y + 30 + 14 * tall,
        d.z + 0.01,
      ],
      at: [Math.max(d.x - 8, 83) + 12, Math.min(d.y - 20, 0), d.z],
      fov: 58 + 8 * tall,
      quick: 7,
    };
  },
  step(r) {
    const v = (r.world as MatchWorld).dive!;
    const w = here(r);
    const { q, d } = r;
    const { flag } = q;
    if (!flag) return;
    v.t += STEP;
    if (v.mode === 0) climb(r, v);
    else if (v.mode === 1) along(r, v);
    else fall(r, v);
    if (v.mode < 2) v.pool.yaw = 0;
    flag.isOn = false;
    flag.x = v.pool.x;
    flag.z = v.pool.z;
    flag.y = v.pool.lift + 0.8;
    flag.size = 0.62;
    if (v.mode === 2 && d.y < 60) w.cheer = 1;
  },
  bot({ q, d, world }) {
    const v = (world as MatchWorld).dive!;
    if (v.mode === 0) {
      const a = Math.atan2(d.z, d.x) - 0.5;
      const far = roadR(v.round);
      return { x: Math.cos(a) * far, z: Math.sin(a) * far };
    }
    if (v.mode === 1) return { x: 200, z: 0 };
    return { x: d.x + 1, z: d.z, gas: 0, isHonk: q.t < 0 };
  },
};

function climb(r: LandRun, v: Dive): void {
  const { d } = r;
  const far = Math.hypot(d.x, d.z);
  if (far > TOWER.r + TOWER.step) return;
  v.round = roundOf(d.x, d.z, v.round);
  if (v.round < -2.4) v.round = -2.4;
  // A handrail on both sides: nobody falls off this on the way up.
  const a = angleAt(v.round);
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const mid = roadR(v.round);
  const at = clamp(far, mid - 3, mid + 3);
  d.x = c * at;
  d.z = s * at;
  const on = d.vx * s - d.vz * c;
  d.vx = s * on;
  d.vz = -c * on;
  if (v.round < TOWER.round) return;
  v.mode = 1;
  v.t = 0;
  d.y = TOWER.high;
  d.yaw = 0;
  d.vx = Math.max(16, paceOf(d) * 0.6);
  d.vz = 0;
  r.noise("found");
  r.say(DIVE.top);
}

function along(r: LandRun, v: Dive): void {
  const { d } = r;
  // Narrow, and very bendy.
  d.z = clamp(d.z * 0.9, -2, 2);
  d.vz = 0;
  if (d.x < -8) d.x = -8;
  const u = clamp(d.x / TOWER.board, 0, 1);
  v.bend += (15 * u * u - v.bend) * 0.14;
  if (Math.floor(v.t * 3) !== Math.floor((v.t - STEP) * 3) && d.x > 14)
    r.noise("k-creak");
  if (d.x < TOWER.board - 5) return;
  v.mode = 2;
  v.t = 0;
  Object.assign(r.q.n, { from: d.y });
  fling(d, 40, 0, 44);
  // As light as a feather: it is a long way, and she should enjoy it.
  r.q.stats.weight = 0.5;
  r.noise("boing", 6);
  r.noise("jump");
  r.yell("Wheee!");
}

function fall(r: LandRun, v: Dive): void {
  const { q, d, input } = r;
  const { pool } = v;
  v.bend *= 0.94;
  if (v.mode === 3) {
    pool.lift *= 0.9;
    d.vx *= 0.8;
    d.vz *= 0.8;
    return;
  }
  // She can lean this way and that.
  const go = input.gas > 0.05 ? 34 * input.gas : 0;
  d.vx += (Math.cos(input.yaw) * go - d.vx) * 0.035;
  d.vz += (Math.sin(input.yaw) * go - d.vz) * 0.035;
  if (d.y < TOWER.high - 4) d.x = clamp(d.x, 88, 146);
  d.z = clamp(d.z, -56, 56);
  const isOff = d.vy < -8 && d.y > 34;
  if (isOff) {
    // Somebody has picked it up, and is off with it.
    r.say(DIVE.walk);
    const k = v.t * 1.9;
    const to = { x: 100 + 26 * Math.sin(k), z: 34 * Math.sin(k * 1.4) };
    move(pool, to, 46);
    pool.lift += (4 - pool.lift) * 0.1;
    if (Math.floor(v.t * 5) !== Math.floor((v.t - STEP) * 5))
      r.noise("k-boop", 0.3);
  } else if (d.y <= 34 && d.vy < 0) {
    // Oh no you don't: back under her, just in time.
    move(pool, d, 40 + 400 / Math.max(3, d.y));
    pool.lift += ((d.y < 14 ? 0 : 4) - pool.lift) * 0.2;
  }
  if (d.y > 3 || d.vy > 0) return;
  v.mode = 3;
  v.t = 0;
  pool.x = d.x;
  pool.z = d.z;
  r.noise("bigsplash");
  r.noise("k-splash");
  r.yell("Splash!");
  r.puff("splash", d.x, 2, d.z, 70);
  q.stats.weight = 1;
  r.win();
}
const move = (
  p: Dive["pool"],
  to: { x: number; z: number },
  pace: number
): void => {
  const [dx, dz] = [to.x - p.x, to.z - p.z];
  const far = Math.hypot(dx, dz);
  const by = Math.min(far, pace * STEP);
  if (far < 0.01) return;
  p.x += (dx / far) * by;
  p.z += (dz / far) * by;
  p.pace = by / STEP;
  p.yaw = Math.atan2(dz, dx);
};
