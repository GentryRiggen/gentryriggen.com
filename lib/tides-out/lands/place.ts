import { makeGround } from "../ground";
import { clamp } from "../math";
import { SEAS } from "../seas";
import type { ToySet } from "../toybox";
import { breakable, squares } from "../world";
import type { Deck, LandWorld, Plan, Put, Thing } from "./types";

/** Nothing there at all. */
export const VOID = -900;

/** A deck's top at a place, or null off it. */
export function deckTop(k: Deck, x: number, z: number): number | null {
  const yaw = k.yaw ?? 0;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const u = (x - k.x) * c + (z - k.z) * s;
  const w = -(x - k.x) * s + (z - k.z) * c;
  if (k.isRound ? Math.hypot(u, w) > k.long / 2 : Math.abs(u) > k.long / 2)
    return null;
  if (!k.isRound && Math.abs(w) > k.wide / 2) return null;
  return k.y + ((k.rise ?? 0) * u) / k.long;
}

/** Everything a world needs, from the little a land has to say. */
export function makePlace(p: Plan): LandWorld {
  const { shape } = p;
  const half = p.half ?? 200;
  const cell = p.cell ?? 4;
  const n = shape ? Math.round((half * 2) / cell) + 1 : 2;
  const size = shape ? cell : half * 2;
  const land = makeGround(
    { nx: n, nz: n, cell: size, x0: -half, z0: -half },
    shape ?? (() => 0)
  );
  const decks = p.decks ?? [];
  const base = shape ? land.height : () => p.flat ?? VOID;
  const ground = (x: number, z: number) => {
    let y = base(x, z);
    for (const k of decks) {
      const top = deckTop(k, x, z);
      if (top !== null && top > y) y = top;
    }
    return y;
  };
  const stand = (list: readonly Put[]): Thing[] =>
    list.map((t) => ({ ...t, y: t.y ?? ground(t.x, t.z) }));
  const things = stand(p.things ?? []);
  const movers = stand(p.movers ?? []);

  type Based = { x: number; z: number; r: number; h: number; foot: number };
  const solids: Based[] = (p.solids ?? []).map((s) => ({
    ...s,
    foot: ground(s.x, s.z),
  }));
  for (const t of things)
    if (t.r) solids.push({ x: t.x, z: t.z, r: t.r, h: t.h ?? 12, foot: t.y });
  const arches = p.arches ?? [];
  const doors = p.doors ?? [];
  const posts = (x: number, z: number, yaw: number, off: number, h: number) => {
    for (const side of [-off, off]) {
      const at = { x: x - Math.sin(yaw) * side, z: z + Math.cos(yaw) * side };
      solids.push({ ...at, r: 1.3, h, foot: ground(at.x, at.z) });
    }
  };
  for (const a of arches) posts(a.x, a.z, a.yaw, ARCH_HALF, 10);
  for (const d of doors) posts(d.x, d.z, d.yaw, DOOR_HALF, 18);
  const still = squares(solids);
  // The moving ones are asked afresh each time: there are never many.
  const live: Based[] = [];
  const solidsNear = (x: number, z: number): readonly Based[] => {
    const near = still(x, z);
    if (movers.length === 0) return near;
    let k = 0;
    for (const t of movers) {
      if (!t.r || t.isHidden) continue;
      if (Math.abs(t.x - x) > t.r + 12 || Math.abs(t.z - z) > t.r + 12)
        continue;
      const o = (live[k] ??= { x: 0, z: 0, r: 0, h: 0, foot: 0 });
      o.x = t.x;
      o.z = t.z;
      o.r = t.r;
      o.h = t.h ?? 12;
      o.foot = t.y;
      k += 1;
    }
    if (k === 0) return near;
    live.length = k;
    return near.length ? [...near, ...live] : live;
  };

  const sets: ToySet[] = (p.sets ?? []).map(({ set, x, z, yaw = 0 }) => {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    return {
      kind: set.kind,
      x,
      z,
      r: set.r,
      yaw,
      toys: set.toys.map((t) => ({
        ...t,
        x: x + t.x * c - t.z * s,
        z: z + t.x * s + t.z * c,
        yaw: t.yaw + yaw,
      })),
    };
  });
  const ramps = (p.ramps ?? []).map((r) => ({
    ...r,
    foot: ground(
      r.x - (Math.cos(r.yaw) * r.long) / 2,
      r.z - (Math.sin(r.yaw) * r.long) / 2
    ),
  }));
  const floor = p.floor ?? (shape || p.flat !== undefined ? -400 : -18);
  const { edge } = p;
  const gap = (a: { x: number; z: number }, x: number, z: number) =>
    Math.hypot(a.x - x, a.z - z);
  const sea = SEAS[p.tune ?? "trench"];
  return {
    sea,
    isCanyon: false,
    land,
    ground,
    slope: (x, z, cx, cz) => {
      const a = ground(x + cx * 3, z + cz * 3);
      const b = ground(x - cx * 3, z - cz * 3);
      // Over an edge is not a hill.
      return a < floor || b < floor ? 0 : clamp((a - b) / 6, -2, 2);
    },
    ice: p.ice ?? (() => 0),
    ramps,
    ...breakable(solidsNear),
    pads: p.pads ?? [],
    spouts: p.spouts ?? [],
    tramps: p.tramps ?? [],
    hole: null,
    edge(x, z) {
      if (edge === undefined) return null;
      const r = Math.hypot(x, z);
      return r > edge ? { x: (x * edge) / r, z: (z * edge) / r } : null;
    },
    marks: [],
    props: [],
    kickers: [],
    posts: [],
    secrets: [],
    home: { ...p.start, r: 10 },
    pool: null,
    start: p.start,
    isFree: (x, z, d) =>
      (edge === undefined || Math.hypot(x, z) < edge - 6 - d) &&
      ground(x, z) > floor &&
      gap(p.start, x, z) > 14 + d &&
      things.every((t) => gap(t, x, z) > (t.r ?? 2) + d) &&
      movers.every((t) => gap(t, x, z) > (t.r ?? 2) + d) &&
      solids.every((t) => gap(t, x, z) > t.r + d) &&
      ramps.every((t) => gap(t, x, z) > t.long * 0.8 + d) &&
      (p.tramps ?? []).every((t) => gap(t, x, z) > t.r + d) &&
      sets.every((t) => gap(t, x, z) > t.r + d) &&
      arches.every((t) => gap(t, x, z) > 13 + d) &&
      doors.every((t) => gap(t, x, z) > 13 + d),
    flag: p.flag ?? null,
    gnome: p.gnome ?? null,
    floor,
    hasLand: !!shape,
    decks,
    things,
    movers,
    sets,
    arches,
    doors,
    plinth: p.plinth ?? null,
  };
}

/** From the middle of an arch, or a door, to what holds it up. */
export const ARCH_HALF = 10.4;
export const DOOR_HALF = 8.4;
