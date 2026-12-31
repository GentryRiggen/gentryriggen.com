import { STEP } from "../../drive";
import { clamp, dice } from "../../math";
import { makePlace } from "../place";
import type { LandRun, Level, Put } from "../types";
import {
  glide,
  held,
  HUE,
  outOf,
  stand,
  wanted,
  type ArcadeWorld,
} from "./bits";
import { BRICKS } from "./words";

/** She is the bat. The ball does the rest, and brings its friends. */
export const SIDE = 45;
const COLS = 7;
const ROWS = 5;
const LONG = 12.6;
const DEEP = 7.4;
const FROM = 58;
const BACK = -14;
const END = 122;
const BALLS = 27;
const BALL_R = 3;
const PACE = 66;

interface Ball {
  x: number;
  z: number;
  vx: number;
  vz: number;
  /** Turning over. */
  t: number;
}
export interface BrickWorld extends ArcadeWorld {
  balls: Ball[];
}

function world(seed: number): BrickWorld {
  const roll = dice(seed);
  const bricks: Put[] = [];
  for (let i = 0; i < ROWS; i += 1)
    for (let k = 0; k < COLS; k += 1)
      bricks.push({
        id: `brick${i % 5}`,
        x: FROM + i * DEEP,
        z: (k - (COLS - 1) / 2) * LONG,
        y: 0,
        v: 0,
      });
  const balls: Put[] = Array.from({ length: BALLS }, () => ({
    ...{ id: "ball", x: 0, y: 0, z: 0, isHidden: true },
  }));
  return {
    ...makePlace({
      start: { x: 6, z: 0, yaw: 0 },
      half: 400,
      flat: 0,
      movers: [...bricks, ...balls],
      flag: { x: 110, z: 0 },
      gnome: {
        x: 100 + 16 * roll(),
        z: (roll() < 0.5 ? -1 : 1) * (28 + 10 * roll()),
      },
      tune: "smokers",
    }),
    show: "arcade-5",
    balls: [],
    edge: held,
    mats: [
      {
        x: (BACK + END) / 2,
        z: 0,
        long: END - BACK,
        wide: SIDE * 2,
        kind: "grid",
        hue: HUE.cyan,
      },
    ],
    boxes: [
      { x0: BACK - 4, x1: END + 4, z0: -SIDE - 4, z1: -SIDE },
      { x0: BACK - 4, x1: END + 4, z0: SIDE, z1: SIDE + 4 },
      { x0: END, x1: END + 4, z0: -SIDE, z1: SIDE },
    ].map((b) => ({ ...b, y0: 0, y1: 5, hue: HUE.pink })),
  };
}

const boxOf = (o: { x: number; z: number }) => ({
  x0: o.x - DEEP / 2,
  x1: o.x + DEEP / 2,
  z0: o.z - LONG / 2,
  z1: o.z + LONG / 2,
});

function step(r: LandRun): void {
  const { q, d } = r;
  const w = r.world as BrickWorld;
  const { n } = q;
  const { balls } = w;
  const bricks = w.movers.slice(0, ROWS * COLS);
  const drawn = w.movers.slice(ROWS * COLS);
  const isOver = q.wonT >= 0;
  n.clock = (n.clock ?? 0) + STEP;
  n.dinT = Math.max(0, (n.dinT ?? 0) - STEP);
  n.gone ??= 0;

  if (!isOver) {
    const me = glide(r, wanted(r, 64), 10);
    for (const o of bricks)
      if (!o.isHidden && outOf(me, boxOf(o), 4.2)) n.side = 1;
    me.x = clamp(me.x, -6, END - 5);
    me.z = clamp(me.z, 7 - SIDE, SIDE - 7);
    // Broadside on: she is the bat. Through the hole she goes nose first.
    const isThrough = me.x > FROM - 14;
    n.face ??= 1;
    if (me.vz > 12) n.face = 1;
    if (me.vz < -12) n.face = -1;
    const yaw =
      isThrough && Math.hypot(me.vx, me.vz) > 6
        ? Math.atan2(me.vz, me.vx)
        : (n.face * Math.PI) / 2;
    stand(r, me, 0, yaw, 11);
  }

  if (balls.length === 0)
    balls.push({ x: d.x + 13, z: d.z + 2, vx: 0, vz: 0, t: 0 });
  const [first] = balls;
  if (!n.isOff) {
    // It waits on the end of the bat.
    first.x = d.x + 8;
    first.z = d.z + 3;
    if (q.hasMoved && (n.waitT = (n.waitT ?? 0) + STEP) > 0.35) {
      n.isOff = 1;
      first.vx = PACE * 0.9;
      first.vz = PACE * 0.42;
      r.noise("k-boop");
    }
  }
  const half = Math.abs(Math.sin(d.yaw)) * 3.4 + 3.2;
  for (const b of balls) {
    b.x += b.vx * STEP;
    b.z += b.vz * STEP;
    b.t += STEP;
    if (Math.abs(b.z) > SIDE - BALL_R) {
      b.z = clamp(b.z, BALL_R - SIDE, SIDE - BALL_R);
      b.vz = -Math.sign(b.z) * Math.abs(b.vz);
    }
    if (b.x > END - BALL_R) {
      b.x = END - BALL_R;
      b.vx = -Math.abs(b.vx);
    }
    if (b.x < BACK && b.vx < 0) {
      // Past her: off the glass, and back it comes.
      b.vx = Math.abs(b.vx);
      r.noise("clang");
      if (!isOver) r.say(BRICKS.miss);
    }
    // Off the bat; the end of it sends the ball off to that side.
    const dx = b.x - d.x;
    const dz = b.z - d.z;
    if (
      !isOver &&
      b.vx < 0 &&
      Math.abs(dx) < 3.6 + BALL_R &&
      dx > -3 &&
      Math.abs(dz) < half + BALL_R + 1.5
    ) {
      const a = clamp(dz / (half + BALL_R), -1, 1) * 0.95 + d.vz * 0.004;
      b.vx = Math.cos(a) * PACE;
      b.vz = Math.sin(a) * PACE;
      b.x = d.x + 3.6 + BALL_R;
      n.bats = (n.bats ?? 0) + 1;
      if (n.dinT <= 0) r.noise("bonk");
      r.puff("star", b.x, 3, b.z, 5);
    }
    for (const o of bricks) {
      if (o.isHidden) continue;
      const ox = DEEP / 2 + BALL_R - Math.abs(b.x - o.x);
      const oz = LONG / 2 + BALL_R - Math.abs(b.z - o.z);
      if (ox <= 0 || oz <= 0) continue;
      o.isHidden = true;
      if (ox < oz) b.vx = Math.sign(b.x - o.x) * Math.abs(b.vx);
      else b.vz = Math.sign(b.z - o.z) * Math.abs(b.vz);
      n.gone += 1;
      if (n.dinT <= 0) {
        n.dinT = 0.05;
        r.noise("smash", 0.5);
        r.noise("pearl", 1 + (n.gone % 12));
      }
      r.puff("crumb", o.x, 4, o.z, 10);
      break;
    }
    // Never quite sideways, or it would be there all day.
    if (n.isOff && Math.abs(b.vx) < 24) {
      b.vx = 24 * (Math.sign(b.vx) || 1);
      b.vz = Math.sign(b.vz || 1) * Math.sqrt(PACE * PACE - 24 * 24);
    }
  }

  // Friends; and theirs.
  const wants = n.gone >= 9 ? BALLS : n.gone >= 3 ? 3 : 1;
  if (balls.length < wants && !isOver) {
    r.say(wants === 3 ? BRICKS.friends : BRICKS.more);
    r.yell(wants === 3 ? "Hello!" : "Hello! Hello! Hello!");
    r.noise("yahoo");
    const from = [...balls];
    let i = 0;
    while (balls.length < wants) {
      const b = from[i % from.length];
      const a =
        Math.atan2(b.vz, b.vx) +
        0.34 * (1 + Math.floor(i / 2 / from.length)) * (i % 2 ? 1 : -1);
      balls.push({
        ...b,
        vx: Math.cos(a) * PACE,
        vz: Math.sin(a) * PACE,
        t: i,
      });
      i += 1;
    }
    for (const b of from) r.puff("party", b.x, 4, b.z, 16);
  }
  drawn.forEach((o, i) => {
    const b = balls[i];
    o.isHidden = !b;
    if (!b) return;
    o.x = b.x;
    o.z = b.z;
    o.y = n.isOff ? 0.8 + 1.1 * Math.abs(Math.sin(b.t * 7)) : 0.4;
    o.yaw = b.t * 5;
  });
  // Bricks bounce a bit in time with the music.
  bricks.forEach((o, i) => {
    o.y = 0.5 + 0.5 * Math.sin(n.clock * 5 + Math.floor(i / COLS) * 0.9);
  });
}

export const bricks: Level = {
  id: "arcade-5",
  name: "Brick by brick",
  line: BRICKS.line,
  won: BRICKS.won,
  wonk: null,
  quick: 14,
  world,
  step,
  cam: ({ d, tall }) => ({
    eye: [
      -46 - 26 * tall + clamp(d.x - 10, 0, 100) * 0.7,
      42 + 40 * tall,
      d.z * 0.55,
    ],
    at: [40 + clamp(d.x - 10, 0, 100) * 0.5, 0, d.z * 0.4],
    fov: 56 + 8 * tall,
  }),
  bot({ q, d, world: w }) {
    const { balls } = w as BrickWorld;
    const { flag } = q;
    if (!flag) return d;
    // Straight through, if there is a way.
    const rest = w.movers.slice(0, ROWS * COLS).filter((o) => !o.isHidden);
    for (let k = 0; k < COLS; k += 1) {
      const z = (k - (COLS - 1) / 2) * LONG;
      if (rest.some((o) => Math.abs(o.z - z) < 2)) continue;
      const isIn = Math.abs(d.z - z) < 1.6 || d.x > FROM + ROWS * DEEP;
      if (d.x > FROM + (ROWS - 0.2) * DEEP) return { x: flag.x, z: flag.z };
      return isIn ? { x: d.x + 30, z } : { x: Math.min(d.x, 40), z };
    }
    let best = balls[0];
    for (const b of balls)
      if (b.vx < 0 && b.x > d.x && (!best || best.vx >= 0 || b.x < best.x))
        best = b;
    const off = best ? best.z + 1.5 - d.z : 1;
    return {
      x: d.x,
      z: d.z + (off || 1),
      gas: clamp(Math.abs(off) / 7, 0.06, 1),
    };
  },
};
