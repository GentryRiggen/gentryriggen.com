import type { Pad, Spout, Track } from "./drive";
import { makeGround, type Ground } from "./ground";
import type { JobKind, SeaId, SecretId } from "./ids";
import { FOOTPRINTS, type LandmarkId } from "./landmarks";
import { clamp, dice, fbm, lerp, noise, smooth, TURN, type Dice } from "./math";
import {
  EDGE_R,
  HOLE_R,
  HOME,
  SEAS,
  ZOO_R,
  type Mark,
  type SeaSpec,
  type ZooId,
} from "./seas";
import type { OpenBits } from "./open";
import type { Loose, Ramp, Solid } from "./shapes";

/** A sea bed laid out to drive on: the open sea, or the long canyon. */
export interface World extends Track {
  sea: SeaSpec;
  isCanyon: boolean;
  land: Ground;
  marks: readonly PlacedMark[];
  props: readonly PlacedProp[];
  /** The loose ramps, as they are drawn. */
  kickers: readonly { x: number; z: number; yaw: number; isSteep: boolean }[];
  posts: readonly { kind: JobKind; x: number; z: number }[];
  secrets: readonly { id: SecretId; x: number; z: number }[];
  home: { x: number; z: number; r: number };
  pool: { x: number; z: number; r: number } | null;
  start: { x: number; z: number; yaw: number };
  /** Room for something `d` wide, clear of everything. */
  isFree(x: number, z: number, d: number): boolean;
  /** What has been smashed, and how long ago (s). */
  broken: { solid: Solid & { foot: number }; t: number }[];
  /** It lies there again, whole. */
  restore(solid: Solid & { foot: number }): void;
  /** Only the open sea bed has these: open.ts. */
  open?: OpenBits;
}
export interface PlacedMark extends Mark {
  foot: number;
  r: number;
}
export interface PlacedProp extends Loose {
  x: number;
  z: number;
  yaw: number;
  size: number;
}

export const DRIFT = { long: 22, wide: 13, high: 7.5 } as const;
export const KICKER = { long: 14, wide: 11, high: 6.5 } as const;

const CELL = 4;
const HALF = 500;

const isZoo = (id: Mark["id"]): id is ZooId => id in ZOO_R;
export const reachOf = (m: Mark) =>
  isZoo(m.id) ? ZOO_R[m.id] : FOOTPRINTS[m.id as LandmarkId].r;

type Based<T> = T & { foot: number };

/** Solids by square, so a step looks at a handful. */
export function squares<T extends { x: number; z: number; r: number }>(
  solids: readonly T[]
) {
  const S = 48;
  const map = new Map<string, T[]>();
  for (const s of solids) {
    const d = s.r + 8;
    for (let i = Math.floor((s.x - d) / S); i <= (s.x + d) / S; i += 1)
      for (let j = Math.floor((s.z - d) / S); j <= (s.z + d) / S; j += 1) {
        const key = `${i},${j}`;
        const list = map.get(key);
        if (list) list.push(s);
        else map.set(key, [s]);
      }
  }
  const none: T[] = [];
  return (x: number, z: number) =>
    map.get(`${Math.floor(x / S)},${Math.floor(z / S)}`) ?? none;
}

/** What is solid, what of it can be smashed, and mending it. */
export function breakable(
  near: World["solidsNear"]
): Pick<World, "solidsNear" | "broken" | "smash" | "restore"> {
  const broken: World["broken"] = [];
  return {
    solidsNear(x, z) {
      const all = near(x, z);
      return broken.length > 0 && all.some((s) => s.loose?.isGone)
        ? all.filter((s) => !s.loose?.isGone)
        : all;
    },
    broken,
    smash(solid) {
      if (!solid.loose || solid.loose.isGone) return;
      solid.loose.isGone = true;
      broken.push({ solid, t: 0 });
    },
    restore(solid) {
      if (solid.loose) solid.loose.isGone = false;
      const i = broken.findIndex((b) => b.solid === solid);
      if (i >= 0) broken.splice(i, 1);
    },
  };
}

export function stand(m: Mark, foot: number) {
  const c = Math.cos(m.yaw);
  const s = Math.sin(m.yaw);
  const put = <T extends { x: number; z: number }>(o: T): Based<T> => ({
    ...o,
    x: m.x + o.x * c - o.z * s,
    z: m.z + o.x * s + o.z * c,
    foot,
  });
  if (isZoo(m.id))
    return {
      solids: [
        put({ x: 0, z: 0, r: ZOO_R[m.id] * 0.55, h: ZOO_R[m.id] * 0.6 }),
      ],
      ramps: [] as Based<Ramp>[],
    };
  const f = FOOTPRINTS[m.id as LandmarkId];
  return {
    solids: f.solids.map(put),
    ramps: f.ramps.map((r) => ({ ...put(r), yaw: r.yaw + m.yaw })),
  };
}

/** How far a place is from a line of points, joined up. */
export function offLine(
  line: readonly (readonly [number, number])[],
  x: number,
  z: number,
  isLoop: boolean
): number {
  let best = 1e9;
  const n = isLoop ? line.length : line.length - 1;
  for (let i = 0; i < n; i += 1) {
    const [ax, az] = line[i];
    const [bx, bz] = line[(i + 1) % line.length];
    const dx = bx - ax;
    const dz = bz - az;
    const u = clamp(
      ((x - ax) * dx + (z - az) * dz) / Math.max(1, dx * dx + dz * dz),
      0,
      1
    );
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u));
  }
  return best;
}

export function makeSea(id: SeaId, seed: number): World {
  const sea = SEAS[id];
  const roll = dice(seed);
  const homeMark: Mark = {
    id: "lighthouse",
    x: HOME.x,
    z: HOME.z,
    yaw: Math.PI,
  };
  const marks: Mark[] = [homeMark, ...sea.marks];

  const bare = (x: number, z: number) => {
    const r = Math.hypot(x, z);
    const far = Math.hypot(x - HOME.x, z - HOME.z);
    const wall =
      smooth(EDGE_R - 85, EDGE_R + 30, r) * (52 + 34 * fbm(x / 60, z / 60));
    // The way home: a long slope up from the middle of the bay.
    const up = smooth(HOME.flat + 115, HOME.flat, far);
    return lerp(sea.shape(x, z, r) + wall, HOME.high, up);
  };
  // Whatever stands there stands level.
  const levels = [
    ...marks.map((m) => ({ x: m.x, z: m.z, r: reachOf(m) })),
    ...sea.ramps.map(([x, z]) => ({ x, z, r: 13 })),
    ...sea.pads.map(([x, z]) => ({ x, z, r: 8 })),
  ].map((p) => ({ ...p, y: bare(p.x, p.z) }));
  const n = (HALF * 2) / CELL + 1;
  const land = makeGround(
    { nx: n, nz: n, cell: CELL, x0: -HALF, z0: -HALF },
    (x, z) => {
      let y = bare(x, z);
      for (const p of levels) {
        const d = Math.hypot(x - p.x, z - p.z);
        if (d < p.r * 1.7 + 8)
          y = lerp(p.y, y, smooth(p.r * 1.02, p.r * 1.7 + 8, d));
      }
      const r = Math.hypot(x, z);
      if (r < HOLE_R + 2) return Math.min(y, 0) - 70 * smooth(17, 13, r);
      return y;
    }
  );

  const ramps: Based<Ramp>[] = [];
  const solids: Based<Solid>[] = [];
  const placed: PlacedMark[] = marks.map((m) => {
    const foot = land.height(m.x, m.z);
    const f = stand(m, foot);
    ramps.push(...f.ramps);
    solids.push(...f.solids);
    return { ...m, foot, r: reachOf(m) };
  });
  const kickers = sea.ramps.map(([x, z, yaw, isSteep]) => {
    ramps.push({
      x,
      z,
      yaw,
      ...(isSteep ? KICKER : DRIFT),
      foot: land.height(x, z),
    });
    return { x, z, yaw, isSteep: !!isSteep };
  });
  const posts = (Object.keys(sea.posts) as JobKind[]).map((kind) => {
    const [x, z] = sea.posts[kind]!;
    return { kind, x, z };
  });
  const { gates } = sea.race;

  /** Clear of what was put there by hand. */
  const isFree = (x: number, z: number, d: number) =>
    Math.hypot(x, z) > HOLE_R + 9 + d &&
    Math.hypot(x, z) < EDGE_R - 40 &&
    placed.every((m) => Math.hypot(x - m.x, z - m.z) > m.r + d) &&
    sea.ramps.every(([rx, rz, yaw]) => {
      // The ramp, the run up to it and where she comes down.
      const u = (x - rx) * Math.cos(yaw) + (z - rz) * Math.sin(yaw);
      const w = -(x - rx) * Math.sin(yaw) + (z - rz) * Math.cos(yaw);
      return u < -52 - d || u > 78 + d || Math.abs(w) > 8 + d;
    }) &&
    sea.pads.every(([px, pz]) => Math.hypot(x - px, z - pz) > 13 + d) &&
    sea.spouts.every(([px, pz]) => Math.hypot(x - px, z - pz) > 11 + d) &&
    posts.every((p) => Math.hypot(x - p.x, z - p.z) > 11 + d);

  const props: PlacedProp[] = [];
  for (const lot of sea.lots)
    for (let i = 0; i < lot.n; i += 1) {
      const size = lerp(lot.size[0], lot.size[1], roll() ** 2);
      const wide = lot.solid ? lot.solid * size : 1;
      for (let k = 0; k < 24; k += 1) {
        const a = roll() * TURN;
        const r = 40 + (EDGE_R - 60) * Math.sqrt(roll());
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        if (!isFree(x, z, wide + 2)) continue;
        if (lot.solid && offLine(gates, x, z, true) < wide + 13) continue;
        const prop: PlacedProp = {
          id: lot.id,
          x,
          z,
          yaw: roll() * TURN,
          size,
        };
        props.push(prop);
        if (lot.solid)
          solids.push({
            loose: prop,
            x,
            z,
            r: wide,
            h: wide * 1.3,
            foot: land.height(x, z),
          });
        break;
      }
    }

  const near = squares(solids);
  const isClear = (x: number, z: number, d: number) =>
    isFree(x, z, d) &&
    near(x, z).every((s) => Math.hypot(x - s.x, z - s.z) > s.r + d);

  // Never in the same place twice, but always by what the clue says.
  const secrets = sea.secrets.map((h) => {
    const m = placed[h.by + 1];
    let x = m.x + m.r + 12;
    let { z } = m;
    for (let k = 0; k < 60; k += 1) {
      const a = roll() * TURN;
      const r = m.r + 9 + 16 * roll();
      const tx = m.x + Math.cos(a) * r;
      const tz = m.z + Math.sin(a) * r;
      if (!isClear(tx, tz, 5)) continue;
      x = tx;
      z = tz;
      break;
    }
    return { id: h.id, x, z };
  });

  const pool = placed.find((m) => m.id === "deeppool");
  return {
    sea,
    isCanyon: false,
    land,
    ground: land.height,
    slope: land.slope,
    ice: sea.ice,
    ramps,
    ...breakable(near),
    pads: sea.pads.map(([x, z, yaw]): Pad => ({ x, z, yaw })),
    spouts: sea.spouts.map(([x, z]): Spout => ({ x, z, r: 8, up: 50 })),
    hole: { x: 0, z: 0, r: HOLE_R },
    edge(x, z) {
      const r = Math.hypot(x, z);
      return r > EDGE_R ? { x: (x * EDGE_R) / r, z: (z * EDGE_R) / r } : null;
    },
    marks: placed,
    props,
    kickers,
    posts,
    secrets,
    home: { x: HOME.x - 14, z: HOME.z, r: 34 },
    pool: pool ? { x: pool.x, z: pool.z, r: 15 } : null,
    start: { x: HOME.x - 34, z: HOME.z, yaw: Math.PI },
    isFree: isClear,
  };
}

/** The canyon's length, from the start to home. */
export const CANYON_L = 2500;
const LEAD = 160;
const TAIL = 180;
export const CANYON_HALF = 36;

/** Where the middle of the canyon is. */
export const canyonMid = (sea: SeaSpec, x: number) => {
  const w = sea.canyon.wind * smooth(20, 200, x) * smooth(CANYON_L, 2280, x);
  return (
    w * (34 * Math.sin(x / 190) + 20 * Math.sin(x / 83 + 1.3 + sea.canyon.wave))
  );
};

/** How high the canyon's floor has climbed, bumps aside. */
export const canyonFloor = (x: number) => 14 * smooth(0, CANYON_L, x);

export function makeCanyon(id: SeaId, seed: number): World {
  const sea = SEAS[id];
  const c = sea.canyon;
  const roll = dice(seed);
  const mid = (x: number) => canyonMid(sea, x);

  // Something every 130 or so: a ramp over a ditch, a pad, a field of rocks.
  const kickers: World["kickers"][number][] = [];
  const pads: Pad[] = [];
  const spouts: Spout[] = [];
  const ditches: number[] = [];
  const aim = (x: number) => Math.atan2(mid(x + 14) - mid(x - 14), 28);
  for (let x = 210, i = 0; x < CANYON_L - 190; x += 118 + 26 * roll(), i += 1) {
    const off = (roll() - 0.5) * 26;
    const what = i % 4;
    if (what === 0 || what === 2) {
      kickers.push({ x, z: mid(x) + off, yaw: aim(x), isSteep: what === 2 });
      ditches.push(x + 34);
    } else if (what === 1) pads.push({ x, z: mid(x) + off, yaw: aim(x) });
    else if (id === "smokers" || roll() < 0.4)
      spouts.push({ x, z: mid(x) + off, r: 7, up: 40 });
  }
  const bare = (x: number, z: number) => {
    const off = z - mid(x);
    const wide = CANYON_HALF + 7 * (noise(x / 60, 3) - 0.5);
    let y =
      canyonFloor(x) +
      c.bumps * 5 * (fbm(x / 34, z / 34) - 0.45) * smooth(40, 120, x) +
      // The floor curls up at the sides.
      7 * smooth(wide * 0.45, wide, Math.abs(off));
    for (const d of ditches)
      y -= 8 * smooth(15, 4, Math.abs(x - d + 0.12 * off));
    y +=
      smooth(wide - 1, wide + 26, Math.abs(off)) *
      (62 + 26 * fbm(x / 40, z / 40));
    const home = smooth(CANYON_L - 95, CANYON_L - 5, x);
    return y + (HOME.high - 14) * home * smooth(70, 30, Math.abs(off));
  };
  const levels = [
    ...kickers.map((k) => ({ x: k.x, z: k.z, r: k.isSteep ? 8 : 12 })),
    ...pads.map((p) => ({ x: p.x, z: p.z, r: 7 })),
    { x: CANYON_L + 45, z: 0, r: FOOTPRINTS.lighthouse.r },
  ].map((p) => ({ ...p, y: bare(p.x, p.z) }));
  const land = makeGround(
    {
      nx: (CANYON_L + LEAD + TAIL) / CELL + 1,
      nz: 65,
      cell: CELL,
      x0: -LEAD,
      z0: -128,
    },
    (x, z) => {
      let y = bare(x, z);
      for (const p of levels) {
        if (Math.abs(x - p.x) > 90) continue;
        const d = Math.hypot(x - p.x, z - p.z);
        y = lerp(p.y, y, smooth(p.r, p.r * 1.5 + 5, d));
      }
      return y;
    }
  );
  const house: PlacedMark = {
    id: "lighthouse",
    x: CANYON_L + 45,
    z: 0,
    yaw: Math.PI,
    foot: land.height(CANYON_L + 45, 0),
    r: FOOTPRINTS.lighthouse.r,
  };
  const at = stand(house, house.foot);
  const solids: Based<Solid>[] = [...at.solids];
  const ramps: Based<Ramp>[] = [
    ...at.ramps,
    ...kickers.map((k) => ({
      x: k.x,
      z: k.z,
      yaw: k.yaw,
      ...(k.isSteep ? KICKER : DRIFT),
      foot: land.height(k.x, k.z),
    })),
  ];
  const isFree = (x: number, z: number, d: number) =>
    x > 110 &&
    x < CANYON_L - 120 &&
    Math.abs(z - mid(x)) < CANYON_HALF - d * 0.6 &&
    kickers.every(
      (k) => x < k.x - 42 - d || x > k.x + 74 + d || Math.abs(z - k.z) > 8 + d
    ) &&
    pads.every(
      (p) => x < p.x - 16 - d || x > p.x + 55 + d || Math.abs(z - p.z) > 7 + d
    ) &&
    spouts.every((p) => Math.hypot(x - p.x, z - p.z) > 12 + d);
  const props: PlacedProp[] = [];
  const hard = sea.lots.filter((l) => l.solid);
  for (let i = 0; i < c.rocks; i += 1) {
    const lot = hard[i % hard.length];
    const size = lerp(lot.size[0], lot.size[1], 0.25 + 0.5 * roll());
    const wide = lot.solid! * size;
    for (let k = 0; k < 20; k += 1) {
      const x = 150 + ((i + roll()) / c.rocks) * (CANYON_L - 300);
      const z = mid(x) + (roll() - 0.5) * 2 * (CANYON_HALF - 4);
      // There is always a way past.
      if (!isFree(x, z, wide + 1)) continue;
      if (solids.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + wide + 13))
        continue;
      const prop: PlacedProp = {
        id: lot.id,
        x,
        z,
        yaw: roll() * TURN,
        size,
      };
      props.push(prop);
      solids.push({
        loose: prop,
        x,
        z,
        r: wide,
        h: wide * 1.3,
        foot: land.height(x, z),
      });
      break;
    }
  }
  scatterSides(sea, roll, mid, props);
  const near = squares(solids);
  return {
    sea,
    isCanyon: true,
    land,
    ground: land.height,
    slope: land.slope,
    ice: id === "ice" ? (x, z) => sea.ice(x % 160, z + 60) * 0.8 : sea.ice,
    ramps,
    ...breakable(near),
    pads,
    spouts,
    hole: null,
    edge(x, z) {
      const m = mid(x);
      const w = CANYON_HALF + 12;
      const tx = clamp(x, -60, CANYON_L + 30);
      const tz = clamp(z, m - w, m + w);
      return tx === x && tz === z ? null : { x: tx, z: tz };
    },
    marks: [house],
    props,
    kickers,
    posts: [],
    secrets: [],
    home: { x: CANYON_L + 10, z: 0, r: 34 },
    pool: null,
    start: { x: 0, z: 0, yaw: 0 },
    isFree: (x, z, d) =>
      isFree(x, z, d) &&
      near(x, z).every((s) => Math.hypot(x - s.x, z - s.z) > s.r + d),
  };
}

/** Soft things along the canyon's foot, to drive past. */
function scatterSides(
  sea: SeaSpec,
  roll: Dice,
  mid: (x: number) => number,
  props: PlacedProp[]
): void {
  for (const lot of sea.lots) {
    if (lot.solid) continue;
    for (let i = 0; i < lot.n * 0.8; i += 1) {
      const x = -60 + roll() * (CANYON_L + 60);
      const side = roll() < 0.5 ? -1 : 1;
      props.push({
        id: lot.id,
        x,
        z: mid(x) + side * (CANYON_HALF - 12 + 24 * roll()),
        yaw: roll() * TURN,
        size: lerp(lot.size[0], lot.size[1], roll()),
      });
    }
  }
}
