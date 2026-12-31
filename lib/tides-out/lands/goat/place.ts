import { dice, fbm, lerp, smooth, TURN } from "../../math";
import { SETS } from "../../toysets";
import { makePlace } from "../place";
import type { LandRun, LevelArch, Put } from "../types";
import {
  flyHer,
  goat,
  NECK,
  throwHer,
  withGoats,
  type GoatWorld,
} from "./herd";
import { PLACE } from "./words";
import { STEP } from "../../drive";

/**
 * Goat Mountain: a village in the snow at the foot of one great peak, all of
 * it over the clouds. A road winds twice round the peak to the top, where the
 * stone goat stands; every way down is a slide.
 */
export const EDGE = 150;
export const PEAK_AT = {
  x: 52,
  z: 0,
  foot: 92,
  high: 50,
  top: 18,
  /** Where the road starts, and how far in it comes each time round. */
  from: -2.2,
  pitch: 40,
  half: 9.5,
} as const;
/** The first part of the road is where the levels are. */
export const roadAt = (on: number) => {
  const r = PEAK_AT.foot - (PEAK_AT.pitch * on) / TURN;
  const a = PEAK_AT.from + on;
  return {
    x: PEAK_AT.x + Math.cos(a) * r,
    z: PEAK_AT.z + Math.sin(a) * r,
    yaw: a + Math.PI / 2,
  };
};
const cone = (r: number) =>
  PEAK_AT.high *
  Math.min(
    1,
    Math.max(0, 1 - (r - PEAK_AT.top) / (PEAK_AT.foot - PEAK_AT.top))
  );
/** Straight in the middle, rounded at both lips. */
const lip = (u: number) => lerp(u, smooth(0, 1, u), 0.6);

/** The road round the peak at a place: how high the mountain is there, and
 *  how much of a slope it is (0 on the road, 1 between). */
export function onPeak(x: number, z: number): { y: number; steep: number } {
  const dx = x - PEAK_AT.x;
  const dz = z - PEAK_AT.z;
  const r = Math.hypot(dx, dz);
  if (r > PEAK_AT.foot + 40) return { y: 0, steep: 0 };
  const on = (((Math.atan2(dz, dx) - PEAK_AT.from) % TURN) + TURN) % TURN;
  const first = PEAK_AT.foot - (PEAK_AT.pitch * on) / TURN;
  const u = (first - r) / PEAK_AT.pitch;
  const k = Math.floor(u);
  const half = PEAK_AT.half / PEAK_AT.pitch;
  const out = k < 0 ? 0 : cone(first - k * PEAK_AT.pitch);
  const into = cone(first - (k + 1) * PEAK_AT.pitch);
  const f = Math.min(1, Math.max(0, (u - k - half) / (1 - 2 * half)));
  const y = lerp(out, into, lip(f));
  const top = smooth(PEAK_AT.top + 8, PEAK_AT.top, r);
  return {
    y: lerp(y, PEAK_AT.high, top),
    steep: k < -1 ? 0 : smooth(0, 0.12, f) * smooth(1, 0.88, f) * (1 - top),
  };
}

/** The stone goat: this many times a goat. */
const STONE = 6;

export const POND = { x: -70, z: 78, r: 24 } as const;
export const LIFT = {
  from: { x: -72, y: 13, z: 40 },
  to: { x: 38, y: 64, z: 11 },
  chairs: 10,
} as const;
export const liftAt = (u: number) => ({
  x: lerp(LIFT.from.x, LIFT.to.x, u),
  y: lerp(LIFT.from.y, LIFT.to.y, u) - 5 * Math.sin(u * Math.PI),
  z: lerp(LIFT.from.z, LIFT.to.z, u),
});

export function goatShape(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const { y, steep } = onPeak(x, z);
  const pond = smooth(POND.r + 12, POND.r, Math.hypot(x - POND.x, z - POND.z));
  const lumps =
    2.8 * (fbm(x / 34 + 7, z / 34) - 0.5) * (1 - pond) +
    3 * steep * (fbm(x / 13, z / 13 + 4) - 0.5);
  // A bank of snow round the edge, and then nothing at all.
  const bank = 5 * smooth(EDGE - 9, EDGE + 2, r);
  const off = -120 * smooth(EDGE + 3, EDGE + 38, r) ** 0.8;
  return y + lumps - 1.6 * pond + bank + off;
}

const HOME_DOOR = { to: "middle", x: -128, z: 0, yaw: Math.PI } as const;
const arch = (n: 3 | 4 | 5 | 6, on: number): LevelArch => ({
  n,
  ...roadAt(on),
});
const ARCHES: readonly LevelArch[] = [
  { n: 1, x: -88, z: -30, yaw: -0.75 },
  { n: 2, x: -40, z: -72, yaw: -0.45 },
  arch(3, 0.32),
  arch(4, 0.92),
  arch(5, 1.56),
  arch(6, 2.24),
];
const FLATS = [
  ...ARCHES.map((a) => ({ x: a.x, z: a.z, r: 11 })),
  { x: HOME_DOOR.x, z: HOME_DOOR.z, r: 13 },
];
const ground = (x: number, z: number) => {
  let y = goatShape(x, z);
  for (const p of FLATS) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r + 6)
      y = lerp(goatShape(p.x, p.z), y, smooth(p.r - 2, p.r + 6, d));
  }
  return y;
};

/** [x, z, yaw, size]: wooden, with snow on. */
const CHALETS = [
  [-104, -52, 0.7, 1],
  [-72, -84, 1.1, 1.1],
  [-58, -34, 2.5, 0.92],
  [-82, 18, 2.9, 1.05],
  [-116, 34, -0.3, 0.95],
  [-34, 92, -1.9, 1.05],
  [-14, -112, 1.7, 0.95],
] as const;
export const RIDGE = 14.4;
const CHURCH = { x: -106, z: 62, yaw: -0.8 } as const;
const HATS = [
  [-30, 118],
  [-8, 104],
  [-4, 126],
] as const;
/** Somebody has put a signpost up. Somebody else is on it. */
const SIGN = { x: -94, z: -9 } as const;

export function goatPlace(seed: number): GoatWorld {
  const roll = dice(seed);
  const things: Put[] = [];
  for (const [x, z, yaw, size] of CHALETS)
    things.push({ id: "chalet", x, z, yaw, size, r: 8.6 * size, h: 13 });
  things.push(
    { id: "church", ...CHURCH, r: 8, h: 30 },
    { id: "signpost", ...SIGN, yaw: 0.4, r: 1, h: 9 },
    { id: "stonebody", x: PEAK_AT.x, z: PEAK_AT.z, yaw: Math.PI, size: STONE },
    { id: "liftend", ...pick(LIFT.from), yaw: liftYaw, r: 4, h: 12 },
    { id: "liftend", ...pick(LIFT.to), yaw: liftYaw + Math.PI, r: 3, h: 12 }
  );
  for (const [x, z] of HATS) things.push({ id: "bobblehat", x, z, yaw: x });
  // Poles with orange tops down the outside of the road.
  for (let on = 0.1; on < TURN * 1.86; on += 0.34) {
    const p = roadAt(on);
    const k = PEAK_AT.half - 0.6;
    const r = Math.hypot(p.x - PEAK_AT.x, p.z - PEAK_AT.z);
    const x = PEAK_AT.x + ((p.x - PEAK_AT.x) * (r + k)) / r;
    const z = PEAK_AT.z + ((p.z - PEAK_AT.z) * (r + k)) / r;
    if (ARCHES.some((a) => Math.hypot(a.x - x, a.z - z) < 15)) continue;
    if (Math.hypot(x - JUMP.x, z - JUMP.z) < 16) continue;
    things.push({ id: "pole", x, z });
  }
  const isClear = (x: number, z: number, d: number) =>
    things.every((t) => Math.hypot(t.x - x, t.z - z) > (t.r ?? 2) + d) &&
    ARCHES.every((a) => Math.hypot(a.x - x, a.z - z) > 24 + d) &&
    ARCHES.every((a, i) => {
      const b = i ? ARCHES[i - 1] : HOME_DOOR;
      return offLine(b, a, x, z) > 11 + d;
    }) &&
    Math.hypot(x + 112, z) > 22 + d &&
    Math.hypot(x - POND.x, z - POND.z) > POND.r + d &&
    TOYS.every(([, a, b]) => Math.hypot(a - x, b - z) > 17 + d) &&
    RAMPS.every((a) => Math.hypot(a.x - x, a.z - z) > 26 + d) &&
    Math.hypot(PLINTH.x - x, PLINTH.z - z) > 16 + d;
  // Pines: thick round the edge, a few on the slopes and in the village.
  for (let i = 0; i < 130; i += 1) {
    const isRim = i < 86;
    const a = roll() * TURN;
    const far = isRim ? EDGE - 16 * roll() ** 1.6 : 20 + 110 * roll();
    const x = Math.cos(a) * far;
    const z = Math.sin(a) * far;
    const { y, steep } = onPeak(x, z);
    const size = 0.75 + 0.65 * roll();
    if (!isClear(x, z, 5)) continue;
    if (y > 0.5 && (steep < 0.9 || y > 38)) continue;
    if (!isRim && y <= 0.5 && roll() < 0.35) continue;
    things.push({
      id: roll() < 0.55 ? "pine" : "pine2",
      x,
      z,
      yaw: roll() * TURN,
      size,
      r: 2.1 * size,
      h: 15,
    });
  }
  const { from } = LIFT;
  const at = (x: number, z: number) => ground(x, z);
  const w = makePlace({
    start: { x: -112, z: 0, yaw: 0 },
    shape: ground,
    edge: EDGE,
    tune: "ice",
    things,
    solids: STONE_LEGS,
    movers: [
      {
        id: "stonehead",
        x: PEAK_AT.x - NECK.x * STONE,
        y: PEAK_AT.high + NECK.y * STONE,
        z: PEAK_AT.z,
        yaw: Math.PI,
        size: STONE,
      },
      ...Array.from({ length: LIFT.chairs }, (_, i) => ({
        id: "chair",
        x: from.x,
        y: from.y,
        z: from.z,
        yaw: 0,
        n: i,
      })),
      { id: "villager", x: 0, y: 0, z: 0, size: 0.9 },
      { id: "villager", x: 0, y: 0, z: 0, size: 0.9 },
    ],
    ice: (x, z) =>
      Math.hypot(x - POND.x, z - POND.z) < POND.r
        ? 1
        : 0.8 * onPeak(x, z).steep,
    arches: ARCHES,
    doors: [HOME_DOOR],
    plinth: PLINTH,
    ramps: RAMPS,
    tramps: HATS.map(([x, z]) => ({ x, z, high: 5, r: 8 })),
    sets: TOYS.map(([name, x, z, yaw]) => ({
      set: SETS[name](roll),
      x,
      z,
      yaw,
    })),
  });
  const on = (i: number, u: number) => {
    const [x, z, yaw, size] = CHALETS[i];
    return [
      x + Math.cos(yaw) * u * size,
      at(x, z) + RIDGE * size,
      z + Math.sin(yaw) * u * size,
    ] as const;
  };
  return withGoats(w, [
    goat(...on(0, 3), 2.2, 1, 0),
    goat(...on(1, -2), 0.4, 1.1, 1),
    goat(...on(1, 4), 3.4, 0.7, 0),
    goat(...on(2, 0), 1.2, 1, 2),
    goat(...on(3, -4), 2.7, 1.1, 0),
    goat(...on(4, 2), -0.4, 1, 1),
    goat(...on(5, 0), -2.2, 1.1, 2),
    goat(...on(6, 3), 2, 1, 0),
    // On top of the church, where the cockerel should be.
    goat(CHURCH.x, at(CHURCH.x, CHURCH.z) + 33.4, CHURCH.z, 0.4, 0.8, 1, {
      pose: "leg",
    }),
    goat(SIGN.x, at(SIGN.x, SIGN.z) + 9.3, SIGN.z, 2.8, 0.95, 0, {
      pose: "leg",
    }),
    goat(POND.x + 5, at(POND.x, POND.z), POND.z - 3, 2.4, 1, 2),
    // Sitting on the lift, going up, coming down.
    ...[1, 4, 8].map((i) =>
      goat(0, 0, 0, 0, 0.9, (i % 3) as 0 | 1 | 2, { pose: "sit" })
    ),
    ...STANDING.map(([x, z, yaw, size, coat]) =>
      goat(x, at(x, z), z, yaw, size, coat)
    ),
  ]);
}
const pick = ({ x, z }: { x: number; z: number }) => ({ x, z });
export const liftYaw = Math.atan2(
  LIFT.to.z - LIFT.from.z,
  LIFT.to.x - LIFT.from.x
);
const PLINTH = { x: -108, z: -88 } as const;
/** Off the road at the top of the slide, over the roofs. */
const JUMP = { x: PEAK_AT.x - 58, z: 6, yaw: Math.PI } as const;
const RAMPS = [
  { ...JUMP, long: 17, wide: 14, high: 6.5 },
  { x: -108, z: -26, yaw: -1.7, long: 20, wide: 13, high: 6.5 },
  { x: -38, z: 62, yaw: 2.6, long: 20, wide: 13, high: 7 },
];
const TOYS = [
  ["cows", 4, 118, 0.2],
  ["gnomes", -132, 60, 0],
  ["football", -70, 78, 0],
  ["barrels", -62, 112, 0.7],
  ["cones", -126, -48, 0.3],
] as const;
/** On the ground, in the way: these are the ones that butt. */
const STANDING: readonly (readonly [
  number,
  number,
  number,
  number,
  0 | 1 | 2,
])[] = [
  [-96, -70, 0.6, 1.1, 0],
  [-48, 16, 2.9, 1.2, 1],
  [-100, 14, 0.2, 1, 2],
  [PEAK_AT.x - 10, 12, 2.6, 1, 0],
];
/** The stone goat's four legs, with room to drive between them. */
const STONE_LEGS = [-9, 9].flatMap((x) =>
  [-7, 7].map((z) => ({ x: PEAK_AT.x + x, z: PEAK_AT.z + z, r: 2.2, h: 14 }))
);
function offLine(
  a: { x: number; z: number },
  b: { x: number; z: number },
  x: number,
  z: number
): number {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const u = Math.min(
    1,
    Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz))
  );
  return Math.hypot(x - a.x - dx * u, z - a.z - dz * u);
}

const BUTT_R = 5.6;
export function stepPlace(r: LandRun): void {
  const world = r.world as GoatWorld;
  const { q, d } = r;
  const { n } = q;
  const [head, ...rest] = world.movers;
  const chairs = rest.slice(0, LIFT.chairs);
  const riders = rest.slice(LIFT.chairs);
  const sitting = world.goats.filter((g) => g.pose === "sit");
  chairs.forEach((c, i) => {
    // Up one side and down the other.
    const u = (((q.t * 0.026 + i / LIFT.chairs) % 1) + 1) % 1;
    const isUp = u < 0.5;
    const p = liftAt(isUp ? u * 2 : 2 - u * 2);
    const side = isUp ? 4 : -4;
    c.x = p.x - Math.sin(liftYaw) * side;
    c.z = p.z + Math.cos(liftYaw) * side;
    c.y = p.y;
    c.yaw = liftYaw + (isUp ? 0 : Math.PI);
    c.pitch = 0.05 * Math.sin(q.t * 1.3 + i);
    const g = i === 1 ? 0 : i === 4 ? 1 : i === 8 ? 2 : -1;
    const seat = { x: c.x, y: c.y - 6.4, z: c.z, yaw: c.yaw };
    if (g >= 0) Object.assign(sitting[g], seat);
    if (i === 2) Object.assign(riders[0], seat);
    if (i === 6) Object.assign(riders[1], seat);
  });

  stoneGoat(r, head);
  if (flyHer(r)) return;
  slide(r);

  // Too near a goat: head down, and up in the air.
  for (const [i, g] of world.goats.entries()) {
    if (g.pose || Math.abs(g.y - d.y) > 5) {
      g.cross = 0;
      continue;
    }
    const far = Math.hypot(g.x - d.x, g.z - d.z);
    const key = `butt${i}`;
    n[key] = Math.max(0, (n[key] ?? 0) - STEP);
    g.cross = Math.max(0, (g.cross ?? 0) - STEP * 1.5);
    if (far > BUTT_R || n[key] > 0 || d.isAir) continue;
    n[key] = 1.6;
    g.cross = 1;
    const a = Math.atan2(d.z - g.z, d.x - g.x);
    g.yaw = a;
    d.vx = Math.cos(a) * 34;
    d.vz = Math.sin(a) * 34;
    d.vy = 44;
    d.y += 0.4;
    d.isAir = true;
    d.air = 0;
    r.noise("g-butt");
    r.noise("g-meh", 0.5);
    r.puff("star", d.x, d.y + 3, d.z, 10);
    r.say(PLACE.butted);
  }
}

/** Off the road it is all downhill, and there is no holding her. */
function slide({ d, world }: LandRun): void {
  if (d.isAir) return;
  const { steep } = onPeak(d.x, d.z);
  if (steep < 0.4) return;
  const gx = (world.ground(d.x + 3, d.z) - world.ground(d.x - 3, d.z)) / 6;
  const gz = (world.ground(d.x, d.z + 3) - world.ground(d.x, d.z - 3)) / 6;
  const pull = 46 * steep * STEP;
  d.vx -= gx * pull;
  d.vz -= gz * pull;
  const pace = Math.hypot(d.vx, d.vz);
  const most = 118;
  if (pace > most) {
    d.vx *= most / pace;
    d.vz *= most / pace;
  }
}

/** It chews when nobody looks. Honked at, it looks down; and then it does
 *  what goats do. */
function stoneGoat(r: LandRun, head: { yaw?: number; pitch?: number }): void {
  const { q, d } = r;
  const { n } = q;
  const far = Math.hypot(d.x - PEAK_AT.x, d.z - PEAK_AT.z);
  const isUp = d.y > PEAK_AT.high - 7;
  const chew = Math.max(0, Math.sin(q.t * 0.9)) * Math.sin(q.t * 9);
  if (!n.stoneT) {
    head.pitch = 0.02 * chew;
    head.yaw = Math.PI;
    if (far < 34 && isUp && !d.isAir) {
      if (chew > 0.5) r.say(PLACE.chew);
      if (r.isHonk) {
        n.stoneT = STEP;
        r.noise("rumble");
      }
    }
    return;
  }
  const was = n.stoneT;
  n.stoneT += STEP;
  const t = n.stoneT;
  const look = Math.atan2(d.z - PEAK_AT.z, d.x - PEAK_AT.x);
  if (t < 3.1) {
    const to = Math.PI + Math.max(-1, Math.min(1, turn(look - Math.PI)));
    n.stoneYaw = to;
    const u = smooth(0, 1.1, t);
    head.yaw = lerp(Math.PI, to, u);
    head.pitch = -0.5 * u + 0.03 * Math.sin(t * 9) + 0.4 * smooth(2.7, 3, t);
  } else {
    const back = smooth(3.1, 4.6, t);
    head.yaw = lerp(n.stoneYaw, Math.PI, back);
    head.pitch = lerp(0.45, 0, back);
  }
  if (was < 0.5 && t >= 0.5)
    r.puff("dust", PEAK_AT.x, PEAK_AT.high + 26, 0, 30);
  if (was < 1.2 && t >= 1.2) {
    r.yell("Meh.");
    r.noise("g-big");
  }
  if (was < 1.7 && t >= 1.7) r.say(PLACE.alive);
  if (was < 2.95 && t >= 2.95 && far < 46 && isUp) {
    r.noise("cannon");
    r.noise("g-butt");
    r.puff("dust", d.x, d.y + 2, d.z, 30);
    const [x, z] = [-96, -14];
    throwHer(r, { x, y: r.world.ground(x, z), z }, 46, 3, 3);
  }
  if (t > 6) n.stoneT = 0;
}
const turn = (a: number) => {
  const b = ((a % TURN) + TURN) % TURN;
  return b > Math.PI ? b - TURN : b;
};
