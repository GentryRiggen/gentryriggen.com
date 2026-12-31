import type { Track } from "./drive";
import type { Ground } from "./ground";
import type { SecretId } from "./ids";
import { FOOTPRINTS, type LandmarkId } from "./landmarks";
import { ZOO_R, type Mark, type SeaSpec, type ZooId } from "./seas";
import type { OpenBits } from "./open";
import type { Loose, Ramp, Solid } from "./shapes";

/** Laid out to drive on: the open sea bed (open.ts), or a land behind the
 *  door (lands/place.ts). */
export interface World extends Track {
  sea: SeaSpec;
  land: Ground;
  marks: readonly PlacedMark[];
  props: readonly PlacedProp[];
  /** The loose ramps, as they are drawn. */
  kickers: readonly { x: number; z: number; yaw: number; isSteep: boolean }[];
  secrets: readonly { id: SecretId; x: number; z: number }[];
  home: { x: number; z: number; r: number };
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
