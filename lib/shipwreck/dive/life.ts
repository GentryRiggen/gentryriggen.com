import type { ShipSpec } from "../ships/types";
import { floorAt } from "../sim/seabed";
import type { BodyPose } from "../sim/track";
import { shipToEarth } from "../walk/slope";
import { footprintHalfBreadth, type HullPiece } from "../walk/swim";
import { findsFor } from "./finds";
import {
  arrival,
  arrivalOffM,
  findPosition,
  type LiePart,
  type WreckLie,
} from "./lie";
import { halfBreadthAt, seededRandom } from "./scatter";
import { SUB_RADIUS_M, subOverlapM, subWorld } from "./sub";
import type { DiveLife, DiveSite, LifeKind, V3 } from "./types";

/**
 * Life on the wreck (spec R16, R17, R34): where each fish, creature, lump
 * of growth and net goes, from the site's own lists only. Pure and
 * seeded: the same wreck and seed always give the same spots. Earth
 * frame (x along her first heading, y to port, z up, 0 the sea).
 *
 * - Schools swim slow loops over her upper side (never at the window
 *   fast: the scene also turns them from the lamp).
 * - Floor fish and creatures rest or idle on the floor beside her, never
 *   under her; hull creatures and the encrusting growth sit on her faces
 *   that look up (her side turned up by her heel, her decks, her roofs).
 * - Nets drape from the site's spots over her hull, folding down past her
 *   deck's edge.
 */

/** The scene's shapes (at most two fish shapes: one draw each). */
export type LifeShape = "fish" | "long-fish" | "star" | "lump";

/**
 * Which shape draws each kind. Every kind has one: the eels and the
 * bigger fish are the long fish stretched or fattened, the starfish and
 * brittle stars the five-armed star, the rest low lumps (the shape the
 * encrusting growth shares).
 */
export const LIFE_SHAPE: Record<LifeKind, LifeShape> = {
  "small-fish": "fish",
  pollack: "long-fish",
  rattail: "long-fish",
  sculpin: "long-fish",
  moray: "long-fish",
  grouper: "long-fish",
  conger: "long-fish",
  starfish: "star",
  "brittle-star": "star",
  anemone: "lump",
  "sea-cucumber": "lump",
  crab: "lump",
  "squat-lobster": "lump",
  octopus: "lump",
};

/**
 * Each kind's real size (m: the body's length, or across for a star or a
 * lump), smallest and largest. Rattails grow to about 0.9 m [W, "Wreck of
 * the Titanic"]; the rest are typical adults.
 */
export const LIFE_SIZE_M: Record<LifeKind, readonly [number, number]> = {
  "small-fish": [0.14, 0.24],
  pollack: [0.45, 0.7],
  rattail: [0.5, 0.85],
  sculpin: [0.12, 0.2],
  moray: [0.8, 1.2],
  grouper: [0.6, 1],
  conger: [1, 1.5],
  starfish: [0.18, 0.3],
  "brittle-star": [0.15, 0.25],
  anemone: [0.1, 0.2],
  "sea-cucumber": [0.18, 0.3],
  crab: [0.15, 0.24],
  "squat-lobster": [0.07, 0.11],
  octopus: [0.4, 0.6],
};

/** A school's fish at most at once (the rest make another school). */
const SCHOOL_MAX = 12;
/** The fastest any fish swims (m/s): drifting, never darting at the sub. */
export const FISH_MAX_MS = 0.45;
/** A fish's loop keeps this far clear of her (m, past the sub's sphere). */
const FISH_CLEAR_M = 0.5;
/** A face counts as looking up when its earth normal is this far up. */
const UP_Z = 0.35;
/** The encrusting growth at age 1, by kind (one instanced draw). */
const GROWTH_FULL: Record<DiveSite["growth"], number> = {
  sparse: 440,
  anemones: 480,
  // The seagrass grows on the Giglio floor (the island's, drawn by the
  // scene), not on her: two years under, her hull has a little algae.
  seagrass: 24,
  // A film, no lumps.
  algae: 0,
  none: 0,
};
/** Each kind's lumps this much the size of the general growth's. */
const GROWTH_SIZE: Record<DiveSite["growth"], number> = {
  sparse: 1,
  anemones: 1,
  seagrass: 0.45,
  algae: 1,
  none: 1,
};
/** The most growth lumps the scene draws (its instance buffer). */
export const GROWTH_MAX = 480;
/** Floor things rest this far out from her side at most (m). */
const FLOOR_OUT_M = 14;

/**
 * A fish's slow loop: round its centre (`LifeSpot.pos`) at `radius` m,
 * `rate` rad/s (+ turns to port), starting at `phase`, rising and falling
 * `bob` m every `bobS` seconds.
 */
export interface FishSwim {
  radius: number;
  rate: number;
  phase: number;
  bob: number;
  bobS: number;
  /**
   * How far it may shy off its loop from the lamp (m) and still keep
   * FISH_CLEAR_M off her (`shyRoom`): 0, 0.5 or 1.
   */
  shyM: number;
}

/** One living thing (or lump of growth) on the wreck. */
export interface LifeSpot {
  kind: LifeKind;
  shape: LifeShape;
  where: DiveLife["where"];
  /** Earth: where it rests, or the middle of its loop. */
  pos: V3;
  /** Earth unit normal of what it rests on (straight up for a swimmer). */
  up: V3;
  /** Its turn about `up` while resting (rad). */
  yaw: number;
  /** Its size (m: length, or across). */
  size: number;
  /** A swimmer's loop; null for one that rests. */
  swim: FishSwim | null;
}

/** A lump of the encrusting growth on her (R16: her upward faces). */
export interface GrowthSpot {
  pos: V3;
  /** Her face's outward normal there (earth, unit, looking up). */
  up: V3;
  /** Across (m) and height (m). */
  size: number;
  height: number;
  yaw: number;
  /** 0..1: its shade within the growth's colour. */
  shade: number;
}

/** Where a fish is `tS` seconds in (earth), into `out`. */
export function fishAt(spot: LifeSpot, tS: number, out: V3): V3 {
  const s = spot.swim;
  if (!s) {
    out[0] = spot.pos[0];
    out[1] = spot.pos[1];
    out[2] = spot.pos[2];
    return out;
  }
  const a = s.phase + s.rate * tS;
  out[0] = spot.pos[0] + s.radius * Math.cos(a);
  out[1] = spot.pos[1] + s.radius * Math.sin(a);
  out[2] =
    spot.pos[2] + s.bob * Math.sin((2 * Math.PI * tS) / s.bobS + s.phase);
  return out;
}

/** The way a fish swims `tS` seconds in (yaw about earth z, rad). */
export function fishHeading(spot: LifeSpot, tS: number): number {
  const s = spot.swim;
  if (!s) return spot.yaw;
  const a = s.phase + s.rate * tS;
  return a + (s.rate >= 0 ? Math.PI / 2 : -Math.PI / 2);
}

/** A fish's top speed along its loop (m/s). */
export function fishSpeed(spot: LifeSpot): number {
  const s = spot.swim;
  if (!s) return 0;
  const along = s.radius * Math.abs(s.rate);
  const up = (2 * Math.PI * s.bob) / s.bobS;
  return Math.hypot(along, up);
}

/** The ship x a part holds, clipped to her hull. */
function spanOf(part: LiePart, spec: ShipSpec): [number, number] {
  const st = spec.stations;
  return [
    Math.max(st[0].x, part.fromX),
    Math.min(st[st.length - 1].x, part.toX),
  ];
}

/** A ship-frame direction under the pose, in earth (unit when `d` is). */
function dirToEarth(pose: BodyPose, d: readonly number[]): V3 {
  const o = shipToEarth(pose, [0, 0, 0]);
  const e = shipToEarth(pose, d);
  return [e[0] - o[0], e[1] - o[1], e[2] - o[2]];
}

/** A face of her that may look up, weighted by its area and how far up. */
interface UpFace {
  part: LiePart;
  kind: "side" | "deck";
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  side: 1 | -1;
  normal: V3;
  w: number;
  /** Earth: a sphere holding every spot `upSpot` can pick on it. */
  c: V3;
  rad: number;
}

/**
 * Her faces that look up as she lies (earth normal z > UP_Z): her sides
 * between stations and offset levels (one turned up by her heel), and
 * her deck (sampled points there are lifted onto any superstructure roof
 * over them).
 */
function upFaces(lie: WreckLie, spec: ShipSpec): UpFace[] {
  const st = spec.stations;
  const faces: UpFace[] = [];
  if (st.length < 2) return faces;
  for (const part of lie.parts) {
    const [lo, hi] = spanOf(part, spec);
    if (!(hi > lo)) continue;
    const pose = part.pose;
    const deckUp = dirToEarth(pose, [0, 0, 1]);
    for (let i = 1; i < st.length; i += 1) {
      const x0 = Math.max(lo, st[i - 1].x);
      const x1 = Math.min(hi, st[i].x);
      if (!(x1 > x0)) continue;
      const xm = (x0 + x1) / 2;
      if (deckUp[2] > UP_Z) {
        const half = footprintHalfBreadth(spec, xm);
        const area = (x1 - x0) * 2 * half;
        if (area > 0) {
          // Her deck edge to her highest roof over this stretch.
          const lowZ = Math.min(spec.sheerZ(x0), spec.sheerZ(x1));
          let topZ = Math.max(spec.sheerZ(x0), spec.sheerZ(x1));
          for (const b of spec.superstructure)
            if (b.toX >= x0 && b.fromX <= x1) topZ = Math.max(topZ, b.topZ);
          const halfW = Math.max(
            half,
            footprintHalfBreadth(spec, x0),
            footprintHalfBreadth(spec, x1)
          );
          faces.push({
            part,
            kind: "deck",
            x0,
            x1,
            z0: 0,
            z1: 0,
            side: 1,
            normal: deckUp,
            w: area * (deckUp[2] - UP_Z),
            c: shipToEarth(pose, [xm, 0, (lowZ + topZ) / 2]),
            rad: Math.hypot((x1 - x0) / 2, halfW, (topZ - lowZ) / 2) + 0.5,
          });
        }
      }
      const levels =
        st[i].offsets.length >= st[i - 1].offsets.length ? st[i] : st[i - 1];
      for (let k = 1; k < levels.offsets.length; k += 1) {
        const z0 = levels.offsets[k - 1][0];
        const z1 = levels.offsets[k][0];
        if (!(z1 > z0)) continue;
        const zm = (z0 + z1) / 2;
        if (halfBreadthAt(spec, xm, zm) < 0.05) continue;
        const dhdz =
          (halfBreadthAt(spec, xm, z1) - halfBreadthAt(spec, xm, z0)) /
          (z1 - z0);
        const dhdx =
          (halfBreadthAt(spec, x1, zm) - halfBreadthAt(spec, x0, zm)) /
          (x1 - x0);
        // Its half-breadths at its corners bound where its spots lie.
        const hbs = [
          halfBreadthAt(spec, x0, z0),
          halfBreadthAt(spec, x0, z1),
          halfBreadthAt(spec, x1, z0),
          halfBreadthAt(spec, x1, z1),
        ];
        const hbLo = Math.min(...hbs);
        const hbHi = Math.max(...hbs);
        for (const side of [1, -1] as const) {
          const nx = -dhdx;
          const ny = side;
          const nz = -dhdz;
          const len = Math.hypot(nx, ny, nz);
          const normal = dirToEarth(pose, [nx / len, ny / len, nz / len]);
          if (normal[2] <= UP_Z) continue;
          const w = (normal[2] - UP_Z) * (x1 - x0) * (z1 - z0);
          if (w > 0)
            faces.push({
              part,
              kind: "side",
              x0,
              x1,
              z0,
              z1,
              side,
              normal,
              w,
              c: shipToEarth(pose, [xm, (side * (hbLo + hbHi)) / 2, zm]),
              rad:
                Math.hypot((x1 - x0) / 2, (hbHi - hbLo) / 2, (z1 - z0) / 2) +
                0.5,
            });
        }
      }
    }
  }
  return faces;
}

/** The highest superstructure roof over ship (x, y), else her deck edge. */
function roofAt(spec: ShipSpec, x: number, y: number): number {
  let z = spec.sheerZ(x);
  const boxes = spec.superstructure;
  for (let i = 0; i < boxes.length; i += 1) {
    const b = boxes[i];
    if (x < b.fromX || x > b.toX) continue;
    const w = b.halfBreadthM ?? footprintHalfBreadth(spec, x);
    if (Math.abs(y) <= w && b.topZ > z) z = b.topZ;
  }
  return z;
}

/**
 * A spot on one of her up faces (earth position and normal), or null when
 * it is out of the water or under the floor. Picks a face by weight.
 */
function upSpot(
  faces: readonly UpFace[],
  total: number,
  spec: ShipSpec,
  rand: () => number
): { pos: V3; up: V3 } | null {
  let pick = rand() * total;
  let f = faces[faces.length - 1];
  for (let i = 0; i < faces.length; i += 1) {
    pick -= faces[i].w;
    if (pick <= 0) {
      f = faces[i];
      break;
    }
  }
  const x = f.x0 + (f.x1 - f.x0) * rand();
  let ship: V3;
  if (f.kind === "deck") {
    const w = footprintHalfBreadth(spec, x);
    const y = (rand() * 2 - 1) * w * 0.9;
    ship = [x, y, roofAt(spec, x, y)];
  } else {
    const z = f.z0 + (f.z1 - f.z0) * rand();
    ship = [x, f.side * halfBreadthAt(spec, x, z), z];
  }
  const pos = shipToEarth(f.part.pose, ship);
  if (!(pos[2] < -0.5)) return null;
  if (pos[2] < floorAt(spec, pos[0], pos[1]) + 0.05) return null;
  return { pos, up: f.normal };
}

/**
 * A spot on her up faces within `r` m of `p` (earth), or null when none
 * turns up in `tries` picks.
 */
function upSpotNear(
  faces: readonly UpFace[],
  spec: ShipSpec,
  rand: () => number,
  p: readonly number[],
  r: number,
  tries: number
): { pos: V3; up: V3 } | null {
  // Only the faces that can hold a spot within r (the same spots, picked
  // by the same weights, as from all of them; far fewer misses).
  const near: UpFace[] = [];
  let total = 0;
  for (let i = 0; i < faces.length; i += 1) {
    const f = faces[i];
    const d = Math.hypot(f.c[0] - p[0], f.c[1] - p[1], f.c[2] - p[2]);
    if (d > r + f.rad) continue;
    near.push(f);
    total += f.w;
  }
  if (!(total > 0)) return null;
  for (let i = 0; i < tries; i += 1) {
    const s = upSpot(near, total, spec, rand);
    if (!s) continue;
    const d = Math.hypot(s.pos[0] - p[0], s.pos[1] - p[1], s.pos[2] - p[2]);
    if (d <= r) return s;
  }
  return null;
}

/**
 * Where the sub goes on her (earth): where it arrives and each of her
 * finds placed on this wreck. The schools gather there first and the
 * growth is thicker there, so a child sees them in murky water (the
 * Lusitania's 5 m) rather than somewhere along her 240 m in the dark.
 */
function placesToSee(lie: WreckLie, spec: ShipSpec, site: DiveSite): V3[] {
  const pts: V3[] = [];
  // What the sub looks at as it arrives: toward her stem (`arrivalOffM`
  // ahead), but no further than the murk lets her see.
  const a = arrival(lie, spec, site.water.visibilityM);
  const off = Math.min(
    arrivalOffM(site.water.visibilityM),
    0.6 * site.water.visibilityM
  );
  const cp = Math.cos(a.pitch);
  pts.push([
    a.to[0] + off * cp * Math.cos(a.yaw),
    a.to[1] + off * cp * Math.sin(a.yaw),
    a.to[2] + off * Math.sin(a.pitch),
  ]);
  for (const f of findsFor(spec.id)) {
    const p = findPosition(f, lie, spec);
    if (p) pts.push(p);
  }
  return pts;
}

/** How near a place to see a growth patch gathers (m): inside the murk. */
const NEAR_M = 5;
/** How far a school's loop keeps from where the sub arrives (m). */
const ARRIVAL_CLEAR_M = 1.2;
/** Tries to fit a school by one place to see before the next place. */
const PLACE_TRIES = 16;
/** Growth lumps to a patch, and a patch's spread (m). */
const PATCH_LUMPS = 8;
const PATCH_M = 1.8;
/** How far growth keeps off a find itself (m): it gathers round a find,
 *  never over it (the Andrea Doria's name on her stern). */
const FIND_CLEAR_M = 1.5;

/**
 * A spot on the floor beside her (never under her): a part, a point along
 * it, out from her side by 2..FLOOR_OUT_M m past her half-beam, with a
 * clear 1.5 m sphere just over it. Null when it lands under her, out of
 * the water or on a slope too shallow to swim over.
 */
function floorSpot(
  lie: WreckLie,
  spec: ShipSpec,
  pieces: readonly HullPiece[],
  rand: () => number
): V3 | null {
  const part = lie.parts[Math.floor(rand() * lie.parts.length)];
  if (!part) return null;
  const [lo, hi] = spanOf(part, spec);
  if (!(hi > lo)) return null;
  const x = lo + (hi - lo) * rand();
  const mid = shipToEarth(part.pose, [x, 0, spec.depth / 2]);
  const ax = dirToEarth(part.pose, [1, 0, 0]);
  const h = Math.hypot(ax[0], ax[1]) || 1;
  const side = rand() < 0.5 ? 1 : -1;
  const out = side * (spec.beam / 2 + 2 + (FLOOR_OUT_M - 2) * rand());
  const px = mid[0] - (ax[1] / h) * out;
  const py = mid[1] + (ax[0] / h) * out;
  const fz = floorAt(spec, px, py);
  if (!Number.isFinite(fz) || fz > -3) return null;
  if (subOverlapM([px, py, fz + SUB_RADIUS_M], pieces) > 0) return null;
  return [px, py, fz];
}

/**
 * Whether a loop of `radius` m round `centre`, rising and falling `bob`
 * m, keeps `clearM` (FISH_CLEAR_M; at most the sub's radius) off her,
 * under the sea and over the floor.
 */
function loopClear(
  centre: V3,
  radius: number,
  bob: number,
  spec: ShipSpec,
  pieces: readonly HullPiece[],
  clearM = FISH_CLEAR_M
): boolean {
  const p: V3 = [0, 0, 0];
  for (let k = 0; k < 8; k += 1) {
    const a = (k / 8) * Math.PI * 2;
    p[0] = centre[0] + radius * Math.cos(a);
    p[1] = centre[1] + radius * Math.sin(a);
    for (const dz of [-bob, bob]) {
      p[2] = centre[2] + dz;
      if (p[2] > -1.5) return false;
      if (p[2] < floorAt(spec, p[0], p[1]) + 0.8) return false;
      // The sub's 1.5 m sphere less the clearance: the fish's loop keeps
      // clearM off her.
      if (subOverlapM(p, pieces) > SUB_RADIUS_M - clearM) return false;
    }
  }
  return true;
}

/** The shy rooms tried, most first (m; FISH_CLEAR_M + room ≤ the sub's radius). */
const SHY_ROOMS = [1, 0.5] as const;

/**
 * How far a fish on a loop of `radius` ± `spread` m round `centre` may
 * shy from the lamp and still keep FISH_CLEAR_M off her: the most of
 * SHY_ROOMS for which both its inner and outer rings keep that much more
 * clear, else 0 (it only turns away).
 */
function shyRoom(
  centre: V3,
  radius: number,
  spread: number,
  bob: number,
  spec: ShipSpec,
  pieces: readonly HullPiece[]
): number {
  for (const room of SHY_ROOMS) {
    const clear = FISH_CLEAR_M + room;
    if (
      loopClear(centre, radius + spread, bob, spec, pieces, clear) &&
      loopClear(
        centre,
        Math.max(0.1, radius - spread),
        bob,
        spec,
        pieces,
        clear
      )
    )
      return room;
  }
  return 0;
}

const lerp = (r: () => number, [a, b]: readonly [number, number]) =>
  a + (b - a) * r();

/**
 * Every living thing at her site (R16, R34): only the kinds the site
 * lists, at most each listed count (fewer when no spot fits), placed by a
 * seeded rule:
 *
 * - `school`: loops of up to 12 fish, at most FISH_MAX_MS, clear of her
 *   by FISH_CLEAR_M. The first beside each place to see (radius
 *   1.5..3 m, within the murk of where the sub looks), the rest 2..5 m
 *   up from her upper faces (radius 2..4 m).
 * - `floor`: on the floor beside her (never under her); a rattail idles
 *   in a slow low loop, the rest rest. An octopus sits by her whistle
 *   where her ship has that find placed (the Lusitania's).
 * - `hull`: on her up faces (a conger resting along her plating).
 */
export function lifeSpots(
  site: DiveSite,
  lie: WreckLie,
  spec: ShipSpec,
  seed: number
): LifeSpot[] {
  if (lie.parts.length === 0 || spec.stations.length < 2) return [];
  const rand = seededRandom(seed);
  const pieces = subWorld(lie, spec).pieces;
  const faces = upFaces(lie, spec);
  let total = 0;
  for (const f of faces) total += f.w;
  const out: LifeSpot[] = [];
  const whistle = findsFor(spec.id).find((f) => f.id === "whistle");
  const whistleAt = whistle ? findPosition(whistle, lie, spec) : null;
  const places = placesToSee(lie, spec, site);
  // Where the sub arrives: a school's loop stays in front of her there,
  // never round her (half its fish would swim behind the camera).
  const eye = arrival(lie, spec, site.water.visibilityM).to;
  // The next place to see a school gathers by, and its tries so far.
  let nextPlace = 0;
  let placeTries = 0;

  for (const life of site.life) {
    const n = Math.max(0, Math.floor(life.count));
    const shape = LIFE_SHAPE[life.kind];
    const size = LIFE_SIZE_M[life.kind];
    if (life.where === "school") {
      if (!(total > 0)) continue;
      let left = n;
      for (let tries = 0; left > 0 && tries < 100; tries += 1) {
        // The first schools by the places to see (beside and over each,
        // a few tries each), the rest over her anywhere.
        const near = nextPlace < places.length;
        // Smaller, closer loops by a place to see, so the murk (5 m on
        // the Lusitania) still shows them from where the sub looks.
        const radius = near ? 1.5 + 1.5 * rand() : 2 + 2 * rand();
        const bob = 0.15 + 0.2 * rand();
        let centre: V3;
        if (near) {
          const p = places[nextPlace];
          const a = rand() * Math.PI * 2;
          // Closest first, a little further out each try that hits her.
          const wider = (3 * placeTries) / PLACE_TRIES;
          const out = 0.5 + wider + 2 * rand();
          centre = [
            p[0] + out * Math.cos(a),
            p[1] + out * Math.sin(a),
            p[2] + 0.4 * wider + 1.2 * (rand() - 0.4),
          ];
          placeTries += 1;
          if (placeTries >= PLACE_TRIES) {
            nextPlace += 1;
            placeTries = 0;
          }
        } else {
          const base = upSpot(faces, total, spec, rand);
          if (!base) continue;
          centre = [
            base.pos[0],
            base.pos[1],
            base.pos[2] + 2 + radius * 0.5 + 2 * rand(),
          ];
        }
        if (
          near &&
          Math.hypot(centre[0] - eye[0], centre[1] - eye[1]) <
            radius + ARRIVAL_CLEAR_M
        )
          continue;
        if (!loopClear(centre, radius + 0.6, bob, spec, pieces)) continue;
        if (near && placeTries > 0) {
          nextPlace += 1;
          placeTries = 0;
        }
        // The school turns one way, about one lap a minute or slower.
        const dir = rand() < 0.5 ? 1 : -1;
        const lapRate = Math.min(0.11, (FISH_MAX_MS * 0.6) / (radius + 0.6));
        const k = Math.min(left, SCHOOL_MAX);
        const phase0 = rand() * Math.PI * 2;
        const shyM = shyRoom(centre, radius, 0.6, bob + 0.6, spec, pieces);
        for (let i = 0; i < k; i += 1) {
          const r = radius + (rand() - 0.5) * 1.2;
          out.push({
            kind: life.kind,
            shape,
            where: "school",
            pos: [centre[0], centre[1], centre[2] + (rand() - 0.5) * 1.2],
            up: [0, 0, 1],
            yaw: 0,
            size: lerp(rand, size),
            swim: {
              radius: r,
              rate: dir * lapRate * (0.9 + 0.2 * rand()),
              phase: phase0 + (rand() - 0.5) * 1.2,
              bob,
              bobS: 10 + 4 * rand(),
              shyM,
            },
          });
        }
        left -= k;
      }
      continue;
    }
    for (let placed = 0, tries = 0; placed < n && tries < n * 12; tries += 1) {
      let pos: V3 | null = null;
      let up: V3 = [0, 0, 1];
      if (life.where === "hull") {
        if (!(total > 0)) break;
        const s = upSpot(faces, total, spec, rand);
        if (s) {
          pos = s.pos;
          up = s.up;
        }
      } else if (life.kind === "octopus" && whistleAt && tries < 6) {
        const a = rand() * Math.PI * 2;
        const d = 1.2 + 0.8 * rand();
        const px = whistleAt[0] + d * Math.cos(a);
        const py = whistleAt[1] + d * Math.sin(a);
        const fz = floorAt(spec, px, py);
        // Beside it, never under her.
        if (
          Number.isFinite(fz) &&
          fz < -1 &&
          subOverlapM([px, py, fz + 0.2], pieces) < SUB_RADIUS_M - 0.2
        )
          pos = [px, py, fz];
      } else {
        pos = floorSpot(lie, spec, pieces, rand);
      }
      if (!pos) continue;
      const len = lerp(rand, size);
      const idle = life.kind === "rattail";
      const radius = 1.5 + 1.5 * rand();
      if (
        idle &&
        !loopClear([pos[0], pos[1], pos[2] + 0.8], radius, 0.15, spec, pieces)
      )
        continue;
      const home: V3 = idle ? [pos[0], pos[1], pos[2] + 0.8] : pos;
      out.push({
        kind: life.kind,
        shape,
        where: life.where,
        pos: home,
        up,
        yaw: rand() * Math.PI * 2,
        size: len,
        // A rattail idles slowly along just over the floor.
        swim: idle
          ? {
              radius,
              rate:
                (rand() < 0.5 ? 1 : -1) * (0.1 / radius) * (0.8 + 0.4 * rand()),
              phase: rand() * Math.PI * 2,
              bob: 0.15,
              bobS: 9,
              shyM: shyRoom(home, radius, 0, 0.15, spec, pieces),
            }
          : null,
      });
      placed += 1;
    }
  }
  return out;
}

/** How many lumps of growth her site gives her (none with rusticles). */
export function growthCount(site: DiveSite): number {
  if (site.rusticles) return 0;
  const full = GROWTH_FULL[site.growth] ?? 0;
  if (site.growth === "seagrass") return Math.min(GROWTH_MAX, full);
  const age = Math.min(1, Math.max(0, site.age));
  return Math.min(GROWTH_MAX, Math.round(full * age));
}

/**
 * The encrusting growth (R16, R34): `growthCount(site)` low lumps on her
 * faces that look up as she lies, under the sea and over the floor. None
 * where her site has no growth, or grows rusticles instead (the Titanic).
 */
export function growthSpots(
  site: DiveSite,
  lie: WreckLie,
  spec: ShipSpec,
  seed: number
): GrowthSpot[] {
  const n = growthCount(site);
  if (n === 0 || lie.parts.length === 0 || spec.stations.length < 2) return [];
  const faces = upFaces(lie, spec);
  let total = 0;
  for (const f of faces) total += f.w;
  if (!(total > 0)) return [];
  const rand = seededRandom(seed);
  const places = placesToSee(lie, spec, site);
  // Her finds (every place to see but the first, where the sub arrives).
  const finds = places.slice(1);
  const onFind = (p: V3) =>
    finds.some(
      (f) => Math.hypot(p[0] - f[0], p[1] - f[1], p[2] - f[2]) < FIND_CLEAR_M
    );
  const out: GrowthSpot[] = [];
  // In patches of PATCH_LUMPS, every other patch by a place to see.
  for (let patch = 0; out.length < n && patch < n; patch += 1) {
    const byPlace = places.length > 0 && patch % 2 === 0;
    const centre = byPlace
      ? upSpotNear(
          faces,
          spec,
          rand,
          places[(patch / 2) % places.length],
          NEAR_M,
          240
        )
      : upSpot(faces, total, spec, rand);
    if (!centre) continue;
    for (let k = 0; k < PATCH_LUMPS && out.length < n; k += 1) {
      const s =
        k === 0
          ? centre
          : upSpotNear(faces, spec, rand, centre.pos, PATCH_M, 30);
      if (!s || onFind(s.pos)) continue;
      const size =
        (0.2 + 0.45 * rand() * rand() + 0.1 * rand()) *
        GROWTH_SIZE[site.growth];
      out.push({
        pos: s.pos,
        up: s.up,
        size,
        // Low and round: a third to a half as tall as it is wide.
        height: size * (0.32 + 0.2 * rand()),
        yaw: rand() * Math.PI * 2,
        shade: rand(),
      });
    }
  }
  return out;
}

/** The net meshes' rings and spokes (a round net, `NET_RINGS` × `NET_SPOKES`). */
export const NET_RINGS = 7;
export const NET_SPOKES = 14;
/** How far a net stands off what it lies on (m). */
const NET_LIFT_M = 0.25;

/** The nets as one mesh: positions (earth), uvs (metres) and triangles. */
export interface NetMesh {
  positions: number[];
  uvs: number[];
  indices: number[];
}

/**
 * Her site's lost nets (R17) as one mesh, only where the site lists them:
 * each net a round sheet of `r` m on her hull at its ship-frame spot,
 * carried by the part holding its x. It lies on her deck (or roof) and
 * folds down past her deck's edge and her ends, clinging to her, then
 * sags a little under its own weight and never below the floor. Empty
 * for a site without nets, or a spot no part holds.
 */
export function netMesh(
  site: DiveSite,
  lie: WreckLie,
  spec: ShipSpec
): NetMesh {
  const mesh: NetMesh = { positions: [], uvs: [], indices: [] };
  const st = spec.stations;
  if (site.nets.length === 0 || st.length < 2) return mesh;
  for (const net of site.nets) {
    const part = lie.parts.find((p) => {
      const [lo, hi] = spanOf(p, spec);
      return net.x >= lo && net.x <= hi;
    });
    if (!part) continue;
    const [lo, hi] = spanOf(part, spec);
    const base = mesh.positions.length / 3;
    const ship: V3 = [0, 0, 0];
    for (let ring = 0; ring <= NET_RINGS; ring += 1) {
      const rr = (net.r * ring) / NET_RINGS;
      const spokes = ring === 0 ? 1 : NET_SPOKES;
      for (let k = 0; k < spokes; k += 1) {
        const a = (k / NET_SPOKES) * Math.PI * 2;
        const u = net.x + rr * Math.cos(a);
        const v = net.y + rr * Math.sin(a);
        // On her: clamped to her deck, folded down by what hangs over.
        const xc = Math.min(hi, Math.max(lo, u));
        const w = footprintHalfBreadth(
          spec,
          Math.min(hi - 0.01, Math.max(lo + 0.01, xc))
        );
        const yc = Math.min(w, Math.max(-w, v));
        const over = Math.hypot(u - xc, v - yc);
        const top = Math.max(net.z, roofAt(spec, xc, yc));
        ship[0] = xc + Math.sign(u - xc) * NET_LIFT_M;
        ship[1] = yc + Math.sign(v - yc) * NET_LIFT_M;
        ship[2] = top + NET_LIFT_M - over;
        const e = shipToEarth(part.pose, ship);
        // A little sag between where it clings, stronger at the rim.
        e[2] -= 0.35 * (rr / net.r) * (rr / net.r);
        const fz = floorAt(spec, e[0], e[1]) + 0.1;
        if (e[2] < fz) e[2] = fz;
        mesh.positions.push(e[0], e[1], e[2]);
        mesh.uvs.push(rr * Math.cos(a), rr * Math.sin(a));
      }
    }
    // The middle fan, then quads between rings.
    for (let k = 0; k < NET_SPOKES; k += 1) {
      const a = base + 1 + k;
      const b = base + 1 + ((k + 1) % NET_SPOKES);
      mesh.indices.push(base, a, b);
    }
    for (let ring = 1; ring < NET_RINGS; ring += 1) {
      const r0 = base + 1 + (ring - 1) * NET_SPOKES;
      const r1 = base + 1 + ring * NET_SPOKES;
      for (let k = 0; k < NET_SPOKES; k += 1) {
        const k1 = (k + 1) % NET_SPOKES;
        mesh.indices.push(r0 + k, r1 + k, r1 + k1, r0 + k, r1 + k1, r0 + k1);
      }
    }
  }
  return mesh;
}
