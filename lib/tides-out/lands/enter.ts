import { newHappen } from "../happen";
import { STEP, type Stats } from "../drive";
import { newSession, setWonk, driveAt, strew, type Session } from "../session";
import type { Play } from "../openplay";
import { makeSet } from "../toybox";
import { levelIn, newLandPlay } from "./play";
import { planetAt, PLANETS } from "./middle";
import {
  LEVEL_IDS,
  numberOf,
  type Land,
  type LandWorld,
  type LevelId,
  type Way,
} from "./types";

/** Toys to knock over, and nobody else about. */
const quiet = (w: LandWorld, roll: Session["roll"]): Play => ({
  sets: w.sets.map((s) => makeSet(s, w.ground)),
  cruisers: [],
  boxes: [],
  hoopT: [],
  hoopRow: 0,
  hoopRowT: 0,
  surprise: null,
  wonks: [],
  wonkBag: [],
  bag: [],
  pearls: 0,
  region: "trench",
  regionT: 0,
  atBoard: null,
  gotT: 0,
  held: [],
  ...newHappen(),
  roll,
});

/** Into a land; or, with a level, into that. */
export function enterLand(
  land: Land,
  id: LevelId | null,
  stats: Stats,
  seed: number
): { world: LandWorld; session: Session } {
  const level = id ? levelIn(land, id) : null;
  const world = level ? level.world(seed) : land.world(seed);
  const s = newSession(world, stats, seed, []);
  s.play = quiet(world, s.roll);
  s.play.region = world.sea.id;
  s.items = level ? [] : strew(world, s.roll, 16, 135);
  s.land = newLandPlay(land, level, world, s.drive);
  if (level?.wonk) {
    setWonk(s, level.wonk);
    // The level has its own words for it.
    s.wonk!.t = STEP;
  }
  return { world, session: s };
}

/** Beside one of its arches, facing in: she has just come out of it. */
export function standBy(s: Session, n: number): void {
  const w = s.world as LandWorld;
  const a = w.arches.find((q) => q.n === n);
  if (!a || !s.land) return;
  // The side nearer the middle, looking at the middle.
  const c = Math.cos(a.yaw) * 33;
  const k = Math.sin(a.yaw) * 33;
  const way = Math.hypot(a.x + c, a.z + k) < Math.hypot(a.x - c, a.z - k);
  const x = a.x + (way ? c : -c);
  const z = a.z + (way ? k : -k);
  s.drive = driveAt(w, { x, z, yaw: Math.atan2(k, c) + (way ? 0 : Math.PI) });
  Object.assign(s.land.safe, { x, y: s.drive.y, z, yaw: s.drive.yaw });
  Object.assign(s.land.next, s.land.safe);
}

/** Seconds of falling in out of the sky. */
const DROP = 34;

/** Into a land: beside the arch she has just come out of, back from a planet
 *  (in the Middle), or out of the sky. */
export function comeFrom(s: Session, from: LevelId | Way | null): void {
  const { land, drive: d } = s;
  if (!land) return;
  if (land.id === "middle") {
    const i = from ? PLANETS.indexOf(from as Way) : -1;
    // The very first time, and from the sea bed: right in the middle.
    if (i > 0) {
      const { a } = planetAt(i);
      s.drive = driveAt(s.world, {
        x: Math.cos(a) * 40,
        z: Math.sin(a) * 40,
        yaw: a + Math.PI,
      });
      Object.assign(land.safe, {
        x: s.drive.x,
        z: s.drive.z,
        yaw: s.drive.yaw,
      });
      Object.assign(land.next, land.safe);
    }
    s.drive.y += DROP / 2;
    s.drive.isAir = true;
    return;
  }
  if (from && isLevel(from)) return standBy(s, numberOf(from));
  if (from !== "middle") return;
  d.y += DROP;
  d.isAir = true;
}
const isLevel = (id: LevelId | Way): id is LevelId =>
  (LEVEL_IDS as readonly string[]).includes(id);
