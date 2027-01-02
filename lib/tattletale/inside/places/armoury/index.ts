import { between, next, shuffled, type Rng } from "../../../rng";
import { settle } from "../../place";
import { othersOf } from "../../solid";
import type { Hid } from "../../seeking";
import type { Box, KindId, Pose, Room, State, Thing } from "../../types";
import type { Place } from "../types";
import { STOPS } from "./beats";
import { MOST_SHARP, senseOfRows, sharpOf, think } from "./clank";
import { rowFit } from "./fit";
import { ARMOURY_KINDS } from "./kinds";
import { alongOf, RANKS, rowAt, spotOf, type Rank } from "./ranks";
import { ARMOURY } from "./room";

/**
 * The armoury: everything in rows with a gap or two, and Sir Clank, who checks
 * that nothing in them is out of line.
 */

/** The pillars and the foot of a wall are seen no more than the wall is. */
function onWall(s: Box): Box {
  const { z0, z1 } = ARMOURY.bounds;
  if (!/^(shaft|plinth)/.test(s.id)) return s;
  if (s.z0 > z1 - 0.4) return { ...s, side: "near" };
  if (s.z1 < z0 + 0.4) return { ...s, side: "far" };
  return { ...s, side: s.x1 < 1 ? "west" : "east" };
}

const ROOM: Room = {
  ...ARMOURY,
  solids: ARMOURY.solids.map(onWall),
  stops: STOPS,
  // A little longer than Gran's: all of it, with both ends in the picture.
  view: { at: [4.8, 0.95, 2.9], far: 11.5, turn: -0.1, tilt: 0.62, most: 12 },
};
const mm = (n: number) => Math.round(n * 1000) / 1000;

/** A little out of its row: along it, out of it, and turned. */
interface Nudge {
  along: number;
  off: number;
  turn: number;
}
const STRAIGHT: Nudge = { along: 0, off: 0, turn: 0 };
/** One way or another to be out by about that much, 1 being a hand. */
function nudged(dice: Rng, r: Rank, much: number): Nudge {
  const isRound = ARMOURY_KINDS[r.kind].habit.isRound;
  const way = next(dice);
  const side = next(dice) < 0.5 ? -1 : 1;
  if (way < 0.4 && !isRound)
    return { ...STRAIGHT, turn: side * between(dice, 0.5, 0.62) * much };
  // Out is out: most rows have a wall behind them.
  if (way < 0.75)
    return { ...STRAIGHT, off: between(dice, 0.085, 0.105) * much };
  return { ...STRAIGHT, along: side * between(dice, 0.1, 0.12) * much };
}

const poseIn = (r: Rank, slot: number, n: Nudge): Pose => {
  const at = spotOf(r, r.from + slot * r.pitch + n.along, n.off);
  return {
    x: mm(at.x),
    y: r.y,
    z: mm(at.z),
    turn: mm(r.turn + n.turn),
    on: r.on,
  };
};

/** As many gaps as there are too few things, never at an end or together. */
function gapsIn(r: Rank, many: number, dice: Rng): number[] {
  const out: number[] = [];
  const inside = Array.from({ length: r.slots - 2 }, (_, i) => i + 1);
  for (const at of shuffled(dice, inside))
    if (out.length < many && out.every((g) => Math.abs(g - at) > 1))
      out.push(at);
  return out;
}

/** By how much one real thing in a row is out, for how good you are. */
const OUT = [0.8, 0.62, 0.46, 0.34] as const;
/** And whoever the game hides, when it is you who looks. */
const HID = [0.95, 0.72, 0.52, 0.38] as const;
/** Rows with something a little out in them: fewer to hide behind, later. */
const ROWS = { hide: [6, 6, 5, 5], seek: [3, 3, 3, 3] } as const;

/** Every round the gaps are somewhere else, and something else is out. */
function begin(s: State, level: number): void {
  const { dice, players } = s;
  const sharp = Math.max(0, Math.min(MOST_SHARP, Math.round(level)));
  const isYouHiding = s.rules.hasHunch;
  const mine = new Set(players.map((p) => (p.role === "hide" ? p.key : -1)));
  const real = s.things.filter((t) => !mine.has(t.key));
  const crooked = new Set(
    shuffled(dice, RANKS).slice(0, (isYouHiding ? ROWS.hide : ROWS.seek)[sharp])
  );
  const much = OUT[sharp] * (isYouHiding ? 1 : 0.4);
  for (const r of RANKS) {
    const all = shuffled(
      dice,
      real.filter((t) => t.kind === r.kind && rowAt(t.pose) === r)
    );
    const gaps = gapsIn(r, r.slots - all.length, dice);
    const free = Array.from({ length: r.slots }, (_, i) => i).filter(
      (i) => !gaps.includes(i)
    );
    const odd = crooked.has(r) ? Math.floor(next(dice) * all.length) : -1;
    all.forEach((t, i) => {
      const n = i === odd ? nudged(dice, r, much) : STRAIGHT;
      // A hair off, as anything put down by hand is.
      const hair = {
        along: n.along + between(dice, -0.003, 0.003),
        off: n.off + between(dice, 0, 0.004),
        turn: n.turn + between(dice, -0.014, 0.014),
      };
      t.pose = poseIn(r, free[i], hair);
    });
  }
  s.extra = { sharp };
}

/** The game in a gap of some row, and not quite straight: look for that. */
function tuck(
  s: State,
  key: number,
  dice: Rng,
  last: Hid | null
): { be: KindId; stand: Pose } | null {
  const sharp = sharpOf(s.extra);
  for (const r of shuffled(dice, RANKS)) {
    if (!s.hand.includes(r.kind) || r.kind === last?.be) continue;
    const taken = s.things
      .filter((t: Thing) => t.key !== key && rowAt(t.pose) === r)
      .map((t) => Math.round((alongOf(r, t.pose) - r.from) / r.pitch));
    const gaps = Array.from({ length: r.slots }, (_, i) => i).filter(
      (i) => !taken.includes(i)
    );
    if (!gaps.length) continue;
    const at = gaps[Math.floor(next(dice) * gaps.length)];
    const want = poseIn(r, at, nudged(dice, r, HID[sharp]));
    const stand = settle(ROOM, othersOf(ROOM, s.things, key), r.kind, want);
    if (stand) return { be: r.kind, stand };
  }
  return null;
}

/** How finely he looks, and nothing else. */
const isExtra = (v: unknown): boolean => {
  if (typeof v !== "object" || v === null) return false;
  const { sharp, ...rest } = v as { sharp?: unknown };
  return (
    typeof sharp === "number" &&
    Number.isInteger(sharp) &&
    sharp >= 0 &&
    sharp <= MOST_SHARP &&
    Object.keys(rest).length === 0
  );
};

export const ARMOURY_PLACE: Place = {
  id: "armoury",
  title: "The armory",
  whole: "hall",
  room: ROOM,
  kinds: ARMOURY_KINDS,
  seeker: {
    name: "Sir Clank",
    they: "He",
    eye: 1.6,
    walk: 1.05,
    pokes: 5,
    sense: senseOfRows,
    think,
  },
  // Where everything stands tonight is `begin`'s business.
  rules: { extra: 0 },
  fit: rowFit,
  begin,
  tuck,
  tell: (s) => ({ sharp: sharpOf(s.extra) }),
  isExtra,
};
