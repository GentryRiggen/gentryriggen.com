import { STEP } from "../../drive";
import { clamp, dice, smooth, TURN } from "../../math";
import { SETS, type SetPlan } from "../../toysets";
import { about, times } from "../spin";
import type { LandRun, LandWorld, LevelArch, Put } from "../types";
import { PLACE } from "./words";
import { here, place, type MatchWorld, type Park } from "./world";

/**
 * The sports park: a pitch in the middle, a running track round it, and
 * everything else in the grass outside that, under one enormous stand. It is
 * open towards the sun, which is where the door is.
 */
export const EDGE = 150;
/** The stands go round from here to here. */
export const STANDS = { from: -2.5, to: 1.72 } as const;
export const PITCH_AT = { x: 8, z: 0, long: 88, wide: 66 } as const;
/** Two straights and two bends; `r` is to the middle of it. */
export const LANES = { x: 8, half: 40, r: 54, wide: 16 } as const;
export const TROPHY = { x: 132, z: -32, r: 12 } as const;
export const ALLEY = { x0: 72, x1: -24, z: -104, wide: 17 } as const;
export const GREEN = { x: 99, z: 73, r: 24 } as const;
export const MILL = { x: 108, z: 84 } as const;
export const BOARD = { x: 20, z: 116, high: 76 } as const;
export const POOL = { x: 53, z: 113, r: 10 } as const;
export const RING = { x: -72, z: 95, r: 17 } as const;
/** The end of the race, and how far off it the snail starts. */
export const RACE = { x0: 27, x1: -13, z: 54 } as const;
export const MATS: readonly (readonly [number, number])[] = [
  [-8, 104],
  [-28, 118],
  [-30, 98],
];
/** Practice ones, on the far straight. */
export const PRACTICE: readonly number[] = [-34, -14, 6];
export const FOOTBALL_R = 6;

const ARCHES: readonly LevelArch[] = [
  { n: 1, x: -58, z: -17, yaw: -0.4 },
  { n: 2, x: 32, z: -54, yaw: 0 },
  { n: 3, x: 86, z: -104, yaw: Math.PI },
  { n: 4, x: 105, z: 38, yaw: TURN / 4 },
  { n: 5, x: 30, z: 84, yaw: 2.3 },
  { n: 6, x: -46, z: 76, yaw: 2.5 },
];

/** Ten pins, for whoever comes down the lane. */
const pins: SetPlan = {
  kind: "pile",
  r: 18,
  toys: [0, 1, 2, 3].flatMap((row) =>
    Array.from({ length: row + 1 }, (_, i) => ({
      toy: "pin" as const,
      x: -row * 4.6,
      z: (i - row / 2) * 5,
      up: 0,
      yaw: 0,
    }))
  ),
};

/** Grass up a bank, outside, where there is no stand. */
export function parkShape(x: number, z: number): number {
  const far = Math.hypot(x, z);
  if (far < EDGE - 4) return 0;
  const a = Math.atan2(z, x);
  const round = a < STANDS.from ? a + TURN : a;
  const isOpen =
    smooth(STANDS.to - 0.02, STANDS.to + 0.12, round) *
    smooth(STANDS.from + TURN + 0.02, STANDS.from + TURN - 0.12, round);
  return isOpen * smooth(EDGE - 4, EDGE + 46, far) * 13;
}

export function parkWorld(seed: number): LandWorld {
  const roll = dice(seed);
  const bits: Park = {
    ball: {
      ...{ x: PITCH_AT.x, y: FOOTBALL_R, z: 0 },
      ...{ vx: 0, vy: 0, vz: 0, q: [0, 0, 0, 1], netT: 0 },
    },
    goals: 0,
    snail: 0.12,
    snailPace: 0,
    isHome: false,
  };
  const things: Put[] = [
    {
      id: "trophy",
      x: TROPHY.x,
      z: TROPHY.z,
      yaw: Math.PI,
      r: TROPHY.r,
      h: 60,
    },
    { id: "tower", x: BOARD.x, z: BOARD.z, r: 9, h: 80 },
    {
      id: "windmill",
      x: MILL.x,
      z: MILL.z,
      yaw: 3.9,
      size: 0.62,
      r: 6.5,
      h: 24,
    },
    ...[-1, 1].map((k) => ({
      id: "goal",
      x: PITCH_AT.x + k * (PITCH_AT.long / 2),
      z: 0,
      yaw: k > 0 ? Math.PI : 0,
    })),
    ...MATS.map(([x, z], i) => ({ id: "crashmat", x, z, yaw: i * 1.1 })),
    { id: "sulker", x: RING.x, z: RING.z, yaw: 2.2, size: 0.8, r: 9, h: 17 },
    { id: "referee", x: RACE.x1 - 3, z: RACE.z + 12, yaw: -0.6, size: 1.4 },
    { id: "coach", x: -34, z: 46, yaw: -1, size: 1.4 },
  ];
  const wide = LANES.wide / 2 - 1;
  return place(
    {
      start: { x: -76, z: 0, yaw: 0 },
      shape: parkShape,
      half: 212,
      cell: 4,
      edge: EDGE,
      tune: "coral",
      things,
      arches: ARCHES,
      doors: [{ to: "middle", x: -128, z: 0, yaw: Math.PI }],
      plinth: { x: 78, z: 0 },
      ramps: [
        { x: -6, z: -80, yaw: 0, long: 20, wide: 13, high: 6.5 },
        { x: -98, z: -58, yaw: -0.7, long: 20, wide: 13, high: 6.5 },
        { x: 74, z: 104, yaw: 2.9, long: 20, wide: 13, high: 6.5 },
      ],
      tramps: MATS.map(([x, z]) => ({ x, z, high: 3, r: 9 })),
      spouts: [{ x: POOL.x, z: POOL.z, r: POOL.r - 2, up: 58 }],
      sets: [
        { set: pins, x: ALLEY.x1 + 12, z: ALLEY.z },
        { set: SETS.tyres(roll), x: -98, z: 58, yaw: 0.8 },
        { set: SETS.cones(roll), x: 8, z: 30 },
      ],
      movers: PRACTICE.map((x) => ({
        id: "hurdle",
        x,
        z: -54,
        yaw: 0,
        size: (wide * 2) / 14,
        n: 0,
      })),
    },
    { park: bits }
  );
}

/** What goes on there by itself. */
export function parkStep(r: LandRun): void {
  const w = here(r);
  const p = w.park!;
  football(r, w, p);
  race(r, w, p);
  const { d, q } = r;
  for (const o of w.movers) {
    // Over they go; and after a bit, up again.
    if (Math.abs(d.x - o.x) < 4 && Math.abs(d.z - o.z) < 9 && d.y < 4) {
      if (!o.n) r.noise("bonk", 0.4);
      o.n = 4;
      o.v = d.vx < 0 ? 1 : -1;
    }
    o.n = Math.max(0, (o.n ?? 0) - STEP);
    const to = o.n > 0.6 ? 1.5 * (o.v ?? 1) : 0;
    o.pitch = (o.pitch ?? 0) + (to - (o.pitch ?? 0)) * 0.2;
  }
  for (const e of r.driven)
    if (e.kind === "spout") {
      r.say(PLACE.pool);
      r.noise("bigsplash");
      r.puff("splash", POOL.x, 3, POOL.z, 50);
      w.cheer = 1;
    }
  if (d.isAir && d.air > 0.7) w.cheer = Math.max(w.cheer, 0.7);
  if (q.t < 0.1) w.cheer = 1;
}

/** One enormous football. It really goes in. */
function football({ d, ...r }: LandRun, w: MatchWorld, p: Park): void {
  const b = p.ball;
  const [dx, dz] = [b.x - d.x, b.z - d.z];
  const far = Math.hypot(dx, dz) || 1;
  const reach = FOOTBALL_R + 3.6;
  if (b.netT <= 0 && far < reach && Math.abs(b.y - 2 - d.y) < 8) {
    const [cx, cz] = [dx / far, dz / far];
    const into = (d.vx - b.vx) * cx + (d.vz - b.vz) * cz;
    b.x = d.x + cx * reach;
    b.z = d.z + cz * reach;
    if (into > 0) {
      b.vx += cx * into * 1.45;
      b.vz += cz * into * 1.45;
      b.vy += Math.min(26, into * 0.42);
      if (into > 9) r.noise("bonk", Math.min(1, into / 60));
    }
  }
  b.vy -= 46 * STEP;
  b.x += b.vx * STEP;
  b.y += b.vy * STEP;
  b.z += b.vz * STEP;
  if (b.y < FOOTBALL_R) {
    b.y = FOOTBALL_R;
    b.vy = b.vy < -6 ? -b.vy * 0.62 : 0;
  }
  const drag = b.y > FOOTBALL_R + 0.1 ? 0.999 : 0.988;
  b.vx *= drag;
  b.vz *= drag;
  const pace = Math.hypot(b.vx, b.vz);
  if (pace > 0.05)
    b.q = times(about(b.vz, 0, -b.vx, (pace * STEP) / FOOTBALL_R), b.q);
  // It stays on the pitch side of the track: a low rail.
  const { x, long, wide } = PITCH_AT;
  const [hx, hz] = [long / 2, wide / 2];
  const u = b.x - x;
  if (Math.abs(b.z) > hz + 4) {
    b.z = clamp(b.z, -hz - 4, hz + 4);
    b.vz *= -0.6;
  }
  const isIn = Math.abs(b.z) < 11.5 && b.y < 12;
  if (b.netT > 0) {
    b.netT -= STEP;
    b.vx *= 0.9;
    b.vz *= 0.9;
    if (b.netT > 0) return;
    b.netT = 0;
    Object.assign(b, { x, y: 34, z: 0, vx: 0, vy: 0, vz: 0 });
    return;
  }
  if (Math.abs(u) < hx + 1) return;
  if (isIn) {
    b.netT = 2.6;
    b.vx *= 0.2;
    p.goals += 1;
    w.cheer = 1;
    r.noise("goal");
    r.yell("Goal!");
    r.say(PLACE.goal);
    r.puff("party", b.x, 10, b.z, 60);
  } else if (Math.abs(u) > hx + 5) {
    b.x = x + Math.sign(u) * (hx + 5);
    b.vx *= -0.6;
  }
}

/** The secret: somebody is still running, and very nearly there. */
function race(r: LandRun, w: MatchWorld, p: Park): void {
  const { d, q } = r;
  if (p.isHome) return;
  const x = RACE.x0 + (RACE.x1 - RACE.x0) * p.snail;
  const near = Math.hypot(d.x - x, d.z - RACE.z);
  if (near < 26) {
    r.say(PLACE.snail);
    if (r.isHonk) {
      p.snailPace = Math.min(0.16, p.snailPace + 0.07);
      r.say(PLACE.snailGo);
      r.puff("star", x, 7, RACE.z, 8);
      w.cheer = 0.8;
    }
  }
  p.snailPace = Math.max(0.0012, p.snailPace - STEP * 0.022);
  p.snail += p.snailPace * STEP;
  if (p.snail < 1) return;
  p.snail = 1;
  p.isHome = true;
  q.n.snailT = q.t;
  w.cheer = 1;
  r.yell("Winner!");
  r.say(PLACE.snailWon);
  r.noise("fireworks");
  r.noise("k-tada");
  for (const k of [-10, 0, 10]) r.puff("party", RACE.x1, 10, RACE.z + k, 40);
}
