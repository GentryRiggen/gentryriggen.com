import { roomAt } from "./house/space";
import { KINDS } from "./kinds";
import { between, next } from "./rng";
import type { KindId, Known, Place, Round, RoundEvent, Seat } from "./types";

/**
 * The swell. Now and then a long roll comes: the boat creaks and leans, and a
 * moment later whatever stands loose on the floor slides that way, until it
 * comes up against a wall or another thing. You too, if you are one of them.
 *
 * What stands against something on the low side stays, and so does whatever is
 * up on a table (they have a rim) or tucked behind or under something.
 *
 * It has dice of its own, so the sea is the same whatever anybody does, and
 * Gran's are never touched by it. She feels every roll, as you do: what she
 * can't tell is which things slid, and which were moved.
 */

const DT = 1 / 30;
/** It creaks and leans for this long before anything slides. */
export const WARNS = 1.1;
/** Seconds of sliding, and of coming level again. */
const SLIDES = 1.3;
const LEVELS = 1.2;
const LASTS = WARNS + SLIDES + LEVELS;
/** Nearer than this, and it is stood against. */
const TOUCH = 0.1;
/** As near as two things come: what `settle` allows. */
const CLOSE = 0.92;

export interface Sea {
  rng: { s: number };
  /** Seconds to the next long roll. */
  next: number;
  roll: { way: 1 | -1; far: number; t: number } | null;
  /** Every roll so far: when it had slid, which way, and how far at most. */
  rolls: { t: number; way: 1 | -1; far: number }[];
}

export const newSea = (seed: number): Sea => {
  const rng = { s: (seed ^ 0x2b7e15) | 0 };
  return { rng, next: between(rng, 5, 8), roll: null, rolls: [] };
};

/** Things are sliding, this moment. */
export const isSliding = (r: Round): boolean => {
  const roll = r.sea?.roll;
  return Boolean(roll && roll.t >= WARNS && roll.t < WARNS + SLIDES);
};

/** The way it leans, -1 to 1, for the picture: a little always, and a roll. */
export function heelOf(r: Round): number {
  if (!r.sea) return 0;
  const t = r.tick / 30;
  const idle = Math.sin(t * 0.62) * 0.16;
  const { roll } = r.sea;
  if (!roll) return idle;
  const ease = (k: number) => k * k * (3 - 2 * k);
  const on =
    roll.t < WARNS
      ? ease(roll.t / WARNS)
      : roll.t < WARNS + SLIDES
        ? 1
        : 1 - ease(Math.min(1, (roll.t - WARNS - SLIDES) / LEVELS));
  return idle * (1 - on) + roll.way * on;
}

interface Loose extends Seat {
  kind: KindId;
}

const stands = (t: Seat): boolean => !t.isUp && t.spot === null;

/** How far it can go that way before it comes up against something. */
export function roomToSlide(
  r: Pick<Round, "house">,
  others: readonly Loose[],
  t: Loose,
  way: 1 | -1
): number {
  const { half } = KINDS[t.kind];
  const room = roomAt(r.house, t);
  let free =
    way > 0 ? room.x1 - half - 0.06 - t.x : t.x - (room.x0 + half + 0.06);
  for (const o of others) {
    if (o === t || o.f !== t.f || !stands(o)) continue;
    const gap = (o.x - t.x) * way;
    if (gap <= 0 || roomAt(r.house, o).id !== room.id) continue;
    free = Math.min(free, gap - (KINDS[o.kind].half + half) * CLOSE);
  }
  return Math.max(0, free);
}

/** What she has a hand on stays where it is. */
function isHeld(r: Round, key: number): boolean {
  const d = r.gran.doing;
  return (
    ((d.do === "use" || d.do === "eye") && d.key === key) ||
    ((d.do === "lean" || d.do === "poke") && d.target === key)
  );
}

function slide(r: Round, way: 1 | -1, by: number): void {
  const { kid, things } = r;
  const you: (Loose & { key: number }) | null =
    kid.as && !kid.at.link
      ? {
          key: things.length,
          kind: kid.as,
          f: kid.at.f,
          x: kid.at.x,
          isUp: kid.isUp,
          spot: kid.spot,
        }
      : null;
  const all = [
    ...things.filter((t) => t.key !== kid.carrying),
    ...(you ? [you] : []),
  ];
  // The lowest first, and whatever is behind it after.
  for (const t of [...all].sort((a, b) => (b.x - a.x) * way)) {
    if (!stands(t) || isHeld(r, t.key)) continue;
    if (t === you && (kid.isMoving || kid.fold > 0)) continue;
    const free = roomToSlide(r, all, t, way);
    if (free > TOUCH * 0.2) t.x += way * Math.min(by, free);
  }
  if (you) kid.at.x = you.x;
}

/** One step of the sea. */
export function stepSwell(r: Round, say: (e: RoundEvent) => void): void {
  const { sea } = r;
  const night = r.night.sea;
  if (!sea || !night) return;
  const { roll } = sea;
  if (!roll) {
    sea.next -= DT;
    if (sea.next > 0) return;
    const last = sea.rolls[sea.rolls.length - 1]?.way ?? 1;
    // There, and mostly back again.
    const way = (next(sea.rng) < 0.72 ? -last : last) as 1 | -1;
    sea.roll = { way, far: night.slide * between(sea.rng, 0.75, 1), t: 0 };
    say({ is: "heel", way, at: r.house.clock });
    return;
  }
  const was = roll.t;
  roll.t += DT;
  if (roll.t >= WARNS && was < WARNS) say({ is: "slid", way: roll.way });
  if (isSliding(r)) {
    // Quick at first, and then it catches.
    const k = (roll.t - WARNS) / SLIDES;
    slide(r, roll.way, ((roll.far * 2 * (1 - k)) / SLIDES) * DT);
  } else if (was < WARNS + SLIDES && roll.t >= WARNS + SLIDES)
    sea.rolls.push({ t: r.tick / 30, way: roll.way, far: roll.far });
  if (roll.t >= LASTS) {
    sea.roll = null;
    sea.next = night.every * between(sea.rng, 0.8, 1.2) - LASTS;
  }
}

/**
 * How far the sea may have taken something since then: at most so far to the
 * left, and to the right. She works it out from what she felt.
 */
export function driftSince(
  rolls: readonly Sea["rolls"][number][],
  since: number
): readonly [number, number] {
  let [low, high, at] = [0, 0, 0];
  for (const { t, way, far } of rolls) {
    if (t < since) continue;
    at += way * far;
    low = Math.min(low, at, low + (way < 0 ? -far : 0));
    high = Math.max(high, at, high + (way > 0 ? far : 0));
  }
  return [low, high];
}

/** How far it is from anywhere the sea could have put it. */
export const beyondSea = (
  was: Known | Place,
  now: Place,
  [low, high]: readonly [number, number]
): number => Math.max(0, was.x + low - now.x, now.x - (was.x + high));
