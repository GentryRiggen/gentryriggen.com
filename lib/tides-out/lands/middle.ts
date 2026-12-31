import { STEP } from "../drive";
import { clamp, dice, smooth, TURN } from "../math";
import { SETS } from "../toysets";
import { makePlace } from "./place";
import type { Land, LandRun, Put, Way } from "./types";

/**
 * The Middle of Everywhere: the plug she pulled out of the sea, afloat in space
 * on the end of its chain, with every world hanging about it. Take a jump off the edge and she flies to the one
 * it points at. One that is still asleep is as bouncy as a balloon.
 */
export const ISLAND_R = 104;
/** Round the edge, in order: home first, then as they open. */
export const PLANETS: readonly Way[] = [
  "sea",
  "moon",
  "match",
  "kitchen",
  "fair",
  "goat",
  "arcade",
];
export const PLANET_R = 34;
const FAR = 236;
/** Which way a planet is from the middle, and where it hangs. */
export function planetAt(i: number) {
  const a = Math.PI + (i / PLANETS.length) * TURN;
  return {
    a,
    x: Math.cos(a) * FAR,
    y: 30 + (i % 2) * 12,
    z: Math.sin(a) * FAR,
  };
}
/** Seconds in the air on the way there, and back off a sleeping one. */
const FLY_S = 1.45;
const BACK_S = 1.3;

const RAMP_AT = ISLAND_R - 12;
const JUMP = { long: 26, wide: 17, high: 9 };

/** Whether this one is awake; the engine says, from what she has won. */
export const awakeKey = (to: Way): string => `awake-${to}`;

const ASLEEP = "Boing! That one is fast asleep. Win a few more flags first.";
const LINE = "The Middle of Everywhere! Look, it is the plug you pulled out.";
const HOW = "Pick a planet, and jump at it!";
const DUCK = "Yes, that is a rubber duck. No, nobody knows why.";

export const middle: Land = {
  id: "middle",
  name: "The Middle of Everywhere",
  line: LINE,
  weight: 0.7,
  says: [ASLEEP, DUCK, HOW],
  levels: [],
  world(seed) {
    const roll = dice(seed);
    const things: Put[] = [{ id: "ring", x: 0, z: 0, r: 7, h: 40 }];
    PLANETS.forEach((_, i) => {
      const { a } = planetAt(i);
      for (const side of [-1, 1])
        things.push({
          id: "lamp",
          x: Math.cos(a) * (RAMP_AT - 16) - Math.sin(a) * side * 13,
          z: Math.sin(a) * (RAMP_AT - 16) + Math.cos(a) * side * 13,
          r: 1.6,
          h: 16,
        });
    });
    // Between the jumps, on the rim: somewhere for each toy to stand.
    const gap = (i: number, far: number) => {
      const a = Math.PI + ((i + 0.5) / PLANETS.length) * TURN;
      return { x: Math.cos(a) * far, z: Math.sin(a) * far };
    };
    const set = (name: string) => SETS[name](roll);
    return makePlace({
      start: { x: -34, z: 0, yaw: Math.PI },
      floor: -46,
      tune: "coral",
      decks: [{ x: 0, z: 0, y: 0, long: ISLAND_R * 2, wide: 0, isRound: true }],
      things,
      movers: [{ id: "duck", x: 0, y: -14, z: 0, size: 3 }],
      ramps: PLANETS.map((_, i) => {
        const { a } = planetAt(i);
        return {
          x: Math.cos(a) * RAMP_AT,
          z: Math.sin(a) * RAMP_AT,
          yaw: a,
          ...JUMP,
        };
      }),
      pads: PLANETS.map((_, i) => {
        const { a } = planetAt(i);
        return { x: Math.cos(a) * 58, z: Math.sin(a) * 58, yaw: a };
      }),
      tramps: [
        { ...gap(1, 62), high: 3, r: 9 },
        { ...gap(5, 62), high: 3, r: 9 },
      ],
      sets: [
        { set: set("gnomes"), ...gap(3, 66) },
        { set: set("football"), ...gap(6, 50) },
      ],
    });
  },
  step(r) {
    float(r);
    fly(r);
  },
};

/** The bath duck goes round and round, for reasons of its own. */
function float({ q, d, world, say }: LandRun): void {
  const duck = world.movers[0];
  const a = q.t * 0.1;
  duck.x = Math.cos(a) * 148;
  duck.z = Math.sin(a) * 148;
  duck.y = 6 + 5 * Math.sin(q.t * 0.7);
  duck.yaw = a + TURN / 4;
  duck.roll = 0.18 * Math.sin(q.t * 1.1);
  if (Math.hypot(d.x - duck.x, d.z - duck.z) < 40) say(DUCK);
  if (q.t > 5 && q.hasMoved) say(HOW);
}

/** Off a jump: along to the planet, or to it and back. */
function fly(r: LandRun): void {
  const { q, d } = r;
  const { n } = q;
  if (!n.fly) {
    const far = Math.hypot(d.x, d.z);
    if (!d.isAir || far < ISLAND_R - 1 || d.y < 0) return;
    const i = headedFor(d.x, d.z);
    if (i < 0) return;
    Object.assign(n, { fly: i + 1, u: 0, fx: d.x, fy: d.y, fz: d.z });
    n.isBack = 0;
    r.noise("whoosh");
  }
  const i = n.fly - 1;
  const to = PLANETS[i];
  const p = planetAt(i);
  const isAwake = to === "sea" || n[awakeKey(to)] === 1;
  // In at the near side of it.
  const near = FAR - PLANET_R * (isAwake ? 0.7 : 1.12);
  const end = { x: Math.cos(p.a) * near, y: p.y, z: Math.sin(p.a) * near };
  n.u = Math.min(1, n.u + STEP / (n.isBack ? BACK_S : FLY_S));
  const was = { x: d.x, y: d.y, z: d.z };
  const u = n.isBack ? 1 - n.u : n.u;
  const home = { x: Math.cos(p.a) * 46, y: 1, z: Math.sin(p.a) * 46 };
  const from = n.isBack ? home : { x: n.fx, y: n.fy, z: n.fz };
  const k = n.isBack ? u : u * u * (1.6 - 0.6 * u);
  d.x = from.x + (end.x - from.x) * k;
  d.z = from.z + (end.z - from.z) * k;
  d.y = from.y + (end.y - from.y) * k + 16 * Math.sin(Math.PI * u);
  d.vx = (d.x - was.x) / STEP;
  d.vz = (d.z - was.z) / STEP;
  d.vy = 0;
  if (!n.isBack) d.yaw = p.a;
  d.isAir = true;
  // The nearer, the smaller: it is a whole world.
  q.stats.size = isAwake ? 1 - 0.72 * smooth(0.25, 1, n.u) : 1;
  if (r.roll() < 0.5) r.puff("star", d.x, d.y, d.z, 1);
  if (n.u < 1) return;
  if (n.isBack) {
    // Down on her wheels, and off she goes again.
    n.fly = 0;
    q.stats = {};
    d.vx = d.vz = 0;
    d.vy = -6;
    return;
  }
  if (isAwake) {
    n.u = 1;
    if (n.isGone) return;
    n.isGone = 1;
    r.go(to);
    return;
  }
  n.isBack = 1;
  n.u = 0;
  r.noise("boing", 2);
  r.puff("zed", d.x, d.y + 4, d.z, 12);
  r.say(ASLEEP, true);
}

/** Which jump she has just come off, or -1: only over the edge. */
export function headedFor(x: number, z: number): number {
  const a = Math.atan2(z, x);
  for (let i = 0; i < PLANETS.length; i += 1) {
    const off = a - planetAt(i).a;
    const by = Math.abs(Math.atan2(Math.sin(off), Math.cos(off)));
    if (by < clamp(JUMP.wide / 2 / ISLAND_R, 0, 1) + 0.05) return i;
  }
  return -1;
}
