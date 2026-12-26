import { ENDURANCE_TIMES } from "../ships/endurance";
import type { ShipSpec } from "../ships/types";
import { TRIUMPH_TIMES } from "../ships/triumph";
import type { SimTrack } from "../sim/track";
import { TITANIC_WALK } from "../walk/titanicDecks";
import { areaById, floorZ } from "../walk/types";
import { DECK_LIMIT_DEG, tiltDeg } from "./boatPeople";

/**
 * People shown away from the lifeboats, only in stories where everyone
 * lived (design 2026-12-25), pure: the Endurance's 28 men on the ice by
 * their boats and tents, the Carnival Triumph's passengers in Tent City,
 * and the Olympic's at her rail when HMS Hawke bumped into her. Each is in
 * one place from one shown time to another, so a scrub shows the same.
 */
export interface StoryPerson {
  /** On the ice (three.js x, z, y up from the ice) or on her decks (ship
   *  frame x, y, z of the deck). */
  on: "ice" | "deck";
  x: number;
  y: number;
  z: number;
  /** Facing: on the ice as three's (cos, −sin); on deck 0 is her bow and
   *  π/2 her port side. */
  yaw: number;
  /** Shown seconds they are there. */
  from: number;
  to: number;
  pose: "stand" | "sit";
  /** From when they wave now and then. Missing: never. */
  wavesFrom?: number;
}

/** How far ahead of the shown time a run must be worked out, and level. */
const LEVEL_AHEAD_S = 900;

/**
 * Whether people may be on her decks away from any boat at `t`: only on a
 * ship that stays near level and afloat the whole run. (While the run is
 * still being worked out: as far ahead as it is known.)
 */
export function staysLevel(
  track: SimTrack,
  isDone: boolean,
  t: number
): boolean {
  const n = track.frames.length;
  if (n === 0) return false;
  if (isDone && (track.outcome !== "floated" || track.sankAtT !== null))
    return false;
  if (!isDone && track.frames[n - 1].t < t + LEVEL_AHEAD_S) return false;
  return track.frames.every((f) =>
    f.bodies.every((b) => tiltDeg(b.pitch, b.roll) <= DECK_LIMIT_DEG)
  );
}

/** A deterministic hash in [0, 1). */
function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// ---------------------------------------------------------------------------
// The Endurance: all 28, on the ice.

/** Everyone who sailed in her, every one of whom came home. */
export const ENDURANCE_CREW = 28;

interface IcePlace {
  x: number;
  z: number;
}

/**
 * Her crew on the floe: by the boats they lowered while they carried the
 * stores over, then all of them at the camp from when they left her, some
 * looking her way, some by the tents and the boats, a few sitting. `avoid`
 * is what stands on the ice (tents, boats, crates), with its radius.
 */
export function campPeople(
  camp: IcePlace,
  boatsNear: IcePlace,
  avoid: readonly (IcePlace & { r: number })[]
): StoryPerson[] {
  const T = ENDURANCE_TIMES;
  const out: StoryPerson[] = [];
  const facing = (x: number, z: number) => Math.atan2(z, -x);
  // By the boats on their sledges: a dozen of them, unloading.
  for (let k = 0; k < 12; k += 1) {
    const boat = k % 3;
    const side = k % 2 === 0 ? 1 : -1;
    const x = boatsNear.x + (boat - 1) * 9 + (hash(k, 1) - 0.5) * 5;
    const z = boatsNear.z + boat * 1.5 + side * (2.2 + hash(k, 2) * 0.8);
    out.push({
      on: "ice",
      x,
      y: 0,
      z,
      // Turned to the boat.
      yaw: (side > 0 ? Math.PI / 2 : -Math.PI / 2) + (hash(k, 3) - 0.5),
      from: T.boatsDown + 150 + k * 6,
      to: T.abandon,
      pose: "stand",
    });
  }
  // At the camp, in little groups.
  const groups = 9;
  let k = 0;
  for (let tries = 0; k < ENDURANCE_CREW && tries < 900; tries += 1) {
    const g = tries % groups;
    const gx = camp.x - 17 + (g % 3) * 13 + hash(g, 11) * 5;
    const gz = camp.z - 13 + Math.floor(g / 3) * 12 + hash(g, 12) * 4;
    const a = hash(tries, 13) * Math.PI * 2;
    const r = 0.9 + hash(tries, 14) * 1.6;
    const x = gx + Math.cos(a) * r;
    const z = gz + Math.sin(a) * r;
    if (avoid.some((o) => Math.hypot(o.x - x, o.z - z) < o.r)) continue;
    if (
      out.some((o) => o.from >= T.abandon && Math.hypot(o.x - x, o.z - z) < 0.8)
    )
      continue;
    const looks = hash(k, 15) < 0.55;
    out.push({
      on: "ice",
      x,
      y: 0,
      z,
      yaw: looks
        ? facing(x, z) + (hash(k, 16) - 0.5) * 0.6
        : Math.atan2(z - gz, gx - x),
      from: T.abandon + k * 3,
      to: Infinity,
      pose: k % 9 === 5 ? "sit" : "stand",
    });
    k += 1;
  }
  return out;
}

// ---------------------------------------------------------------------------
// The Carnival Triumph: Tent City.

/** What Tent City's people stand and sit among (`triumphDeckLayout`). */
export interface TentCityItem {
  kind: "tent" | "mattress" | "bag";
  x: number;
  y: number;
  z: number;
  fromT: number;
}

/** They walk off her in Mobile a little after she docks. */
const ASHORE_S = 200;

/** Somebody by most tents and on most mattresses; at the pier they wave. */
export function tentCityPeople(items: readonly TentCityItem[]): StoryPerson[] {
  const out: StoryPerson[] = [];
  const to = TRIUMPH_TIMES.docked + ASHORE_S;
  items.forEach((item, i) => {
    if (item.kind === "bag") return;
    const from = item.fromT + 12;
    if (item.kind === "mattress") {
      if (hash(i, 21) > 0.75) return;
      out.push({
        on: "deck",
        x: item.x,
        y: item.y,
        z: item.z + 0.22,
        yaw: hash(i, 22) * Math.PI * 2,
        from,
        to,
        wavesFrom: TRIUMPH_TIMES.docked,
        pose: "sit",
      });
      return;
    }
    // Along the deck from the tent: never nearer her side than it is.
    for (const s of [1, -1]) {
      if (hash(i, 23 + s) > 0.8) continue;
      const x = item.x + s * (1.9 + hash(i, 25 + s) * 0.5);
      const y = item.y - Math.sign(item.y) * hash(i, 27 + s) * 0.8;
      const isFree = (o: { x: number; y: number; z: number }, r: number) =>
        Math.abs(o.z - item.z) > 1 || Math.hypot(o.x - x, o.y - y) > r;
      if (!items.every((o) => o === item || isFree(o, 1.5))) continue;
      if (!out.every((o) => isFree(o, 0.8))) continue;
      out.push({
        on: "deck",
        x,
        y,
        z: item.z,
        yaw: s > 0 ? Math.PI + (hash(i, 29) - 0.5) : hash(i, 30) - 0.5,
        from: from + (s > 0 ? 0 : 9),
        to,
        wavesFrom: TRIUMPH_TIMES.docked,
        pose: "stand",
      });
    }
  });
  return out;
}

// ---------------------------------------------------------------------------
// The Olympic: at the rail.

/** Where they lean on her boat deck and after decks (x from, to). */
const RAIL_RUNS: readonly [area: string, x0: number, x1: number, n: number][] =
  [
    ["boat-deck", -30, 22, 17],
    ["poop", -126, -112, 5],
  ];

/** Her passengers along both rails, looking out (her sister's decks). */
export function olympicPeople(spec: ShipSpec): StoryPerson[] {
  const out: StoryPerson[] = [];
  for (const [area, x0, x1, n] of RAIL_RUNS) {
    const a = areaById(TITANIC_WALK, area);
    if (!a) continue;
    for (const s of [1, -1])
      for (let i = 0; i < n; i += 1) {
        const x = x0 + ((x1 - x0) * (i + 0.2 + 0.6 * hash(i, 31 + s))) / n;
        const y = s * (outerY(a.outline, x) - 0.42);
        if (Math.abs(y) < 3) continue;
        out.push({
          on: "deck",
          x,
          y,
          z: floorZ(TITANIC_WALK, area, x, spec),
          yaw: (s * Math.PI) / 2 + (hash(i, 33 + s) - 0.5) * 0.9,
          from: -Infinity,
          to: Infinity,
          pose: "stand",
          ...(hash(i, 35 + s) > 0.7 ? { wavesFrom: -Infinity } : {}),
        });
      }
  }
  return out;
}

/** The outline's furthest y at x (both sides are alike). */
function outerY(outline: readonly (readonly [number, number])[], x: number) {
  let best = 0;
  for (let i = 0; i < outline.length; i += 1) {
    const [ax, ay] = outline[i];
    const [bx, by] = outline[(i + 1) % outline.length];
    if (x < Math.min(ax, bx) || x > Math.max(ax, bx) || ax === bx) continue;
    best = Math.max(best, Math.abs(ay + ((by - ay) * (x - ax)) / (bx - ax)));
  }
  return best;
}
