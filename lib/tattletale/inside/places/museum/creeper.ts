import { middleOf, offGaze, shownFrom } from "../../sight";
import { othersOf } from "../../solid";
import type { Hider, Input, Seen } from "../../types";
import type { Spot } from "../../way";
import { HALL } from "./hall";
import { routeTo } from "./route";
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
  /** So near to them it stays as it is, whichever way they look. */
  shy: number;
  /** 0 to 1: how fast it goes. */
  pace: number;
  was: Spot;
  stuck: number;
  /** Which way round his stand. */
  lane: 0 | 1;
  /** Since it last thought of which way to go. */
  since: number;
}

export const newCreeper = (
  how: Partial<Pick<Creeper, "stops" | "starts" | "pace" | "lane" | "shy">> = {}
): Creeper => ({
  way: [],
  wait: 0,
  isHeld: true,
  stops: 0.25,
  starts: 0.5,
  shy: 1.5,
  pace: QUIET * 0.95,
  was: { x: 0, z: 0 },
  stuck: 0,
  lane: 0,
  since: 0,
  ...how,
});

const gapOf = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
/** A little wider than they really see. */
const WIDE = 0.72;

/** Just off the end of his stand: near enough to give it back. */
const GIVEN: Spot = { x: 9.05, z: 4.5 };
/** Seconds between one thought of which way to go and the next. */
const THINKS = 1.2;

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
      (Math.abs(off.across) < WIDE || off.gap < c.shy) &&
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
  const goal = told.isMine || !told.bone ? GIVEN : told.bone;
  c.stuck = gapOf(pose, c.was) < 0.1 * c.pace * dt ? c.stuck + dt : 0;
  const isMoved = gapOf(pose, c.was) > 1;
  c.was = { x: pose.x, z: pose.z };
  c.since += dt;
  if (!c.way.length || isMoved || c.stuck > 0.8 || c.since > THINKS) {
    if (c.stuck > 0.8 || isMoved) c.lane = c.lane ? 0 : 1;
    c.stuck = 0;
    c.since = 0;
    const away = seen.seekers.map((k) => k.eye);
    c.way = routeTo(others, pose, goal, c.lane, away);
  }
  while (c.way.length > 1 && gapOf(c.way[0], pose) < 0.3) c.way.shift();
  const at = c.way[0] ?? goal;
  const gap = Math.max(0.01, gapOf(at, pose));
  return {
    walk: [((at.x - pose.x) / gap) * c.pace, ((at.z - pose.z) / gap) * c.pace],
  };
}
