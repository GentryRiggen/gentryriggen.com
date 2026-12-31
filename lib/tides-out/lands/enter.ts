import { newHappen } from "../happen";
import { STEP, type Stats } from "../drive";
import { newSession, setWonk, driveAt, strew, type Session } from "../session";
import type { Play } from "../openplay";
import { makeSet } from "../toybox";
import { levelIn, newLandPlay } from "./play";
import type { Land, LandWorld, LevelId } from "./types";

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
