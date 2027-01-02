import { middleOf, offGaze, shownFrom } from "../../sight";
import { othersOf } from "../../solid";
import type { Hider, Input, Seen } from "../../types";
import type { Spot } from "../../way";
import { HALL } from "./hall";
import { QUIET, type Told } from "./sneak";

/**
 * Somebody who plays it well enough: creeps while nobody looks, and stops when
 * they do. It is who you look for when you are Bones, and who tries the rules
 * out in the tests. It knows what its own iPad would show it and no more.
 */
export interface Creeper {
  way: Spot[];
  /** Seconds until it has noticed that he looks, or no longer does. */
  wait: number;
  isHeld: boolean;
  /** How quick it is to stop, and to start again. */
  stops: number;
  starts: number;
  /** 0 to 1: how fast it goes. */
  pace: number;
  was: Spot;
  stuck: number;
  /** Which way round his stand, and whether it is there or back. */
  lane: 0 | 1;
  sort: "there" | "back";
}

export const newCreeper = (
  how: Partial<Pick<Creeper, "stops" | "starts" | "pace" | "lane">> = {}
): Creeper => ({
  way: [],
  wait: 0,
  isHeld: true,
  stops: 0.25,
  starts: 0.5,
  pace: QUIET * 0.95,
  was: { x: 0, z: 0 },
  stuck: 0,
  lane: 0,
  sort: "there",
  ...how,
});

const gapOf = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
/** A little wider than they really see. */
const WIDE = 0.72;

/** Ways there, round his stand on either side, and the way back with it. */
const LANES: readonly (readonly Spot[])[] = [
  [
    { x: 1.1, z: 3.3 },
    { x: 2.5, z: 2.65 },
    { x: 9.2, z: 2.65 },
    { x: 11, z: 3.9 },
    { x: 11.6, z: 4.5 },
    { x: 12.5, z: 4.5 },
  ],
  [
    { x: 1.1, z: 5.7 },
    { x: 2.5, z: 6.35 },
    { x: 9.2, z: 6.35 },
    { x: 10.1, z: 5.3 },
    { x: 11.6, z: 4.5 },
    { x: 12.5, z: 4.5 },
  ],
];
const BACK: readonly Spot[] = [
  { x: 11.2, z: 4.5 },
  { x: 10.3, z: 3.85 },
  { x: 9.1, z: 4.5 },
];

/** What is left of that from here: from the nearest of it on. */
function joined(way: readonly Spot[], at: Spot): Spot[] {
  let best = 0;
  way.forEach((p, i) => {
    if (gapOf(p, at) < gapOf(way[best], at)) best = i;
  });
  // Past it already: no going back for it.
  const on = way[best + 1];
  if (on && gapOf(at, on) < gapOf(way[best], on)) best += 1;
  return way.slice(best);
}

export function creep(seen: Seen, c: Creeper, dt: number): Input {
  const me = seen.player as Hider;
  const told = seen.extra as Told | undefined;
  const thing = seen.things.find((t) => t.key === me.key);
  if (!thing || !told || seen.phase !== "seek") return {};
  const { pose } = thing;
  const others = othersOf(HALL, seen.things, me.key);
  const isSeen = seen.seekers.some((k) => {
    const off = offGaze(k.eye, middleOf(HALL, thing));
    return (
      (Math.abs(off.across) < WIDE || off.gap < 1.5) &&
      shownFrom(HALL, k.eye, thing.kind, pose, others) > 0.05
    );
  });
  if (isSeen !== c.isHeld) {
    c.wait += dt;
    if (c.wait > (isSeen ? c.stops : c.starts)) {
      c.isHeld = isSeen;
      c.wait = 0;
    }
  } else c.wait = 0;
  if (c.isHeld || told.isHome) return { walk: [0, 0] };
  const goal = told.isMine || !told.bone ? null : told.bone;
  const isNear = goal && gapOf(goal, pose) < 1.6;
  c.stuck = gapOf(pose, c.was) < 0.1 * c.pace * dt ? c.stuck + dt : 0;
  const isMoved = gapOf(pose, c.was) > 1;
  c.was = { x: pose.x, z: pose.z };
  const sort = goal ? "there" : "back";
  if (!c.way.length || isMoved || c.stuck > 1.2 || c.sort !== sort) {
    if (c.stuck > 1.2 || isMoved) c.lane = c.lane ? 0 : 1;
    c.stuck = 0;
    c.sort = sort;
    c.way = goal ? [...joined(LANES[c.lane], pose), goal] : [...BACK];
  }
  if (isNear) c.way = [goal];
  while (c.way.length > 1 && gapOf(c.way[0], pose) < 0.3) c.way.shift();
  const [at] = c.way;
  const gap = Math.max(0.01, gapOf(at, pose));
  return {
    walk: [((at.x - pose.x) / gap) * c.pace, ((at.z - pose.z) / gap) * c.pace],
  };
}
