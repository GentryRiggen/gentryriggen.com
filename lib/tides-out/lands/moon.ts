import { dice, fbm, lerp, smooth, TURN, type Dice } from "../math";
import { SETS } from "../toysets";
import { makePlace } from "./place";
import { MOON_LEVELS } from "./moonLevels";
import type { Land, LandRun, LevelArch, Put } from "./types";

/**
 * The Moon: grey dust, black sky, hardly any weight. A crater three hundred
 * across with a rover museum, a car park for flying saucers, and cheese.
 */
export const MOON_EDGE = 150;

/** [x, z, how wide, how deep] */
export const CRATERS: readonly (readonly [number, number, number, number])[] = [
  [4, 0, 30, 7],
  [-72, 64, 22, 6],
  [70, -4, 17, 5],
  [-20, -88, 19, 5],
  [118, 66, 18, 6],
  [-6, 116, 15, 4],
  [104, -88, 16, 5],
];
/** Rounds of cheese to bounce on. */
export const CHEESES: readonly (readonly [number, number])[] = [
  [-48, 104],
  [-26, 116],
  [-34, 88],
];
/** Where flying saucers are left, and the one space nobody is in. */
export const PARKING = { x: 42, z: -102, yaw: 0.35, gap: 20 } as const;
export const FREE_BAY = 2;
export const bayAt = (i: number) => {
  const off = (i - 2) * PARKING.gap;
  return {
    x: PARKING.x + Math.cos(PARKING.yaw) * off,
    z: PARKING.z + Math.sin(PARKING.yaw) * off,
  };
};
/** The very first moon car: do not touch. */
export const MUSEUM = { x: -62, z: -78, yaw: 0.9 } as const;
/** It never stops. There is no wind. */
export const LONELY_FLAG = { x: 24, z: 104 } as const;

export function moonShape(x: number, z: number): number {
  const r = Math.hypot(x, z);
  let y = 3.4 * (fbm(x / 46 + 3, z / 46) - 0.5);
  for (const [cx, cz, wide, deep] of CRATERS) {
    const d = Math.hypot(x - cx, z - cz) / wide;
    if (d > 1.7) continue;
    // A bowl, with a lip that throws her up.
    y +=
      -deep * smooth(1, 0.35, d) + 2.6 * smooth(0.62, 1, d) * smooth(1.6, 1, d);
  }
  const wall = smooth(MOON_EDGE - 14, MOON_EDGE + 26, r);
  y += wall * (24 + 26 * fbm(x / 24, z / 24));
  return y;
}
/** Level where something stands. */
const flatten =
  (list: readonly { x: number; z: number; r: number }[]) =>
  (x: number, z: number) => {
    let y = moonShape(x, z);
    for (const p of list) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < p.r * 1.6 + 6)
        y = lerp(moonShape(p.x, p.z), y, smooth(p.r, p.r * 1.6 + 6, d));
    }
    return y;
  };

const ARCHES: readonly LevelArch[] = [
  { n: 1, x: -44, z: -36, yaw: -0.7 },
  { n: 2, x: 22, z: -58, yaw: -1.35 },
  { n: 3, x: 76, z: -52, yaw: -0.65 },
  { n: 4, x: 92, z: 30, yaw: 0.3 },
  { n: 5, x: 46, z: 62, yaw: 0.95 },
  { n: 6, x: -30, z: 46, yaw: 1.7 },
];
const HOME_DOOR = { to: "home", x: -128, z: 0, yaw: Math.PI } as const;
const NEXT_DOOR = { to: "next", x: 130, z: -14, yaw: -0.1 } as const;

const TICKET = "Parking ticket! That will be one banana, please.";
const TOUCHED = "Please do not touch the museum. Oh. You touched the museum.";
const WINDY = "Why is that flag waving? There is no wind on the Moon!";

export const moon: Land = {
  id: "moon",
  name: "The Moon",
  line: "The Moon! Everything is as light as a feather, even you.",
  weight: 0.36,
  says: [TICKET, TOUCHED, WINDY],
  levels: MOON_LEVELS,
  world(seed) {
    const roll: Dice = dice(seed);
    const things: Put[] = [];
    for (const [x, z] of CHEESES) things.push({ id: "cheeseround", x, z });
    for (let i = 0; i < 5; i += 1) {
      const at = bayAt(i);
      things.push({ id: "bay", ...at, yaw: PARKING.yaw + Math.PI / 2 });
      if (i === FREE_BAY) continue;
      things.push({
        id: "saucer",
        ...at,
        yaw: i * 1.7,
        size: 0.95 + 0.1 * roll(),
        r: 7,
        h: 9,
      });
    }
    const out = bayAt(4);
    things.push(
      { id: "warden", x: out.x + 14, z: out.z + 2, yaw: 2.6, size: 1.5, r: 2 },
      { id: "museum", x: MUSEUM.x, z: MUSEUM.z, yaw: MUSEUM.yaw, r: 9, h: 9 },
      { id: "lonelyflag", ...LONELY_FLAG, yaw: 2, r: 1.2, h: 14 },
      { id: "mooner", x: 30, z: 98, yaw: 2.2, size: 1.3 },
      { id: "mooner", x: MUSEUM.x + 14, z: MUSEUM.z + 8, yaw: 0.7, size: 1.4 }
    );
    // Rocks round the edge, and a few to go round.
    const flats = [
      ...ARCHES.map((a) => ({ x: a.x, z: a.z, r: 13 })),
      { x: HOME_DOOR.x, z: HOME_DOOR.z, r: 14 },
      { x: NEXT_DOOR.x, z: NEXT_DOOR.z, r: 14 },
      { x: MUSEUM.x, z: MUSEUM.z, r: 14 },
      ...[0, 1, 2, 3, 4].map((i) => ({ ...bayAt(i), r: 11 })),
      ...CHEESES.map(([x, z]) => ({ x, z, r: 11 })),
    ];
    for (let i = 0; i < 46; i += 1) {
      const a = roll() * TURN;
      const r = i < 30 ? 124 + 22 * roll() : 40 + 80 * roll();
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const size = i < 30 ? 1 + 2.2 * roll() : 0.5 + 0.7 * roll();
      if (flats.some((f) => Math.hypot(f.x - x, f.z - z) < f.r + 10 + size * 3))
        continue;
      if (Math.hypot(x + 80, z) < 28) continue;
      things.push({
        id: roll() < 0.5 ? "rock" : "rock2",
        x,
        z,
        yaw: roll() * TURN,
        size,
        r: size * 2.5,
        h: size * 3,
      });
    }
    const set = (name: string) => SETS[name](roll);
    return makePlace({
      start: { x: -76, z: 0, yaw: 0 },
      shape: flatten(flats),
      edge: MOON_EDGE,
      tune: "trench",
      things,
      arches: ARCHES,
      doors: [HOME_DOOR, NEXT_DOOR],
      plinth: { x: 4, z: 0 },
      ramps: [
        { x: -50, z: 16, yaw: 0, long: 20, wide: 13, high: 6.5 },
        { x: 58, z: 22, yaw: 2.9, long: 20, wide: 13, high: 6.5 },
        { x: -88, z: -44, yaw: -1.1, long: 20, wide: 13, high: 6.5 },
        { x: 62, z: 98, yaw: 3.7, long: 20, wide: 13, high: 6.5 },
      ],
      tramps: CHEESES.map(([x, z]) => ({ x, z, high: 4, r: 9 })),
      sets: [
        { set: set("cows"), x: -14, z: -122, yaw: 0.1 },
        { set: set("gnomes"), x: 118, z: 6 },
        { set: set("crates"), x: -96, z: 40, yaw: 0.6 },
        { set: set("football"), x: 34, z: -18 },
        { set: set("pizzas"), x: 82, z: 92 },
      ],
    });
  },
  step(r) {
    parking(r);
    const { d } = r;
    if (Math.hypot(d.x - MUSEUM.x, d.z - MUSEUM.z) < 13.6 && !d.isAir)
      r.say(TOUCHED);
    if (Math.hypot(d.x - LONELY_FLAG.x, d.z - LONELY_FLAG.z) < 22) r.say(WINDY);
  },
};

/** Stop in the empty space, and see what it costs. */
function parking({ q, d, ...r }: LandRun): void {
  const at = bayAt(FREE_BAY);
  const isIn = Math.hypot(d.x - at.x, d.z - at.z) < 8 && !d.isAir;
  const isStill = Math.hypot(d.vx, d.vz) < 6;
  q.n.parked = isIn && isStill ? (q.n.parked ?? 0) + 1 / 60 : 0;
  if (!isIn) q.n.ticket = 0;
  if (q.n.parked < 0.8 || q.n.ticket) return;
  q.n.ticket = 1;
  r.noise("tick");
  r.puff("star", d.x, d.y + 6, d.z, 10);
  r.say(TICKET, true);
}
