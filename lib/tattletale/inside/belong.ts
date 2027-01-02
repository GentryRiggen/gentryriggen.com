import { faceFor, surfaceOf, wrap } from "./place";
import { asTurned, reachOf } from "./solid";
import { placeOf } from "./places";
import type { Habit } from "./places/types";
import type { KindId, Pose, Room, Why } from "./types";

/**
 * Does it look as if it lives there? Rules that a child can work out: on the
 * sort of thing it is kept on, with its own kind or in good company, turned
 * the way such a thing is, and not out in the middle of the floor.
 */
export interface Fit {
  /** 0 to 1 each. */
  ground: number;
  company: number;
  turned: number;
  /** In line with what it stands beside. */
  line: number;
  all: number;
  why: Extract<Why, "ground" | "alone" | "turned" | "line" | "gap" | "none">;
}

export interface Stands {
  key: number;
  kind: KindId;
  pose: Pose;
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));
/** 1 up to `a`, 0 from `b`. */
const fade = (v: number, a: number, b: number) => clamp((b - v) / (b - a));

const PLAIN: Habit = { on: ["floor"] };
export const habitOf = (room: Room, kind: KindId): Habit =>
  placeOf(room.id).kinds[kind]?.habit ?? PLAIN;

/** Everything there is to go by, for a place with a mind of its own. */
export interface FitAbout {
  room: Room;
  things: readonly Stands[];
  me: Stands;
}

type Part = "ground" | "company" | "turned" | "line";
export interface Weights {
  /** What each counts for, all told: together 1. */
  even: Readonly<Record<Part, number>>;
  /** The worst of them counts as much as all that, this much let off. */
  off: Readonly<Record<Part, number>>;
}
const USUAL: Weights = {
  even: { ground: 0.35, company: 0.29, turned: 0.22, line: 0.14 },
  off: { ground: 0, company: 0.15, turned: 0.2, line: 1 },
};
/** All of it in one number. What is furthest out is what is noticed. */
export function weigh(
  { ground, company, turned, line }: Readonly<Record<Part, number>>,
  { even, off }: Weights = USUAL
): number {
  const all =
    ground * even.ground +
    company * even.company +
    turned * even.turned +
    line * even.line;
  const least = Math.min(
    ground + off.ground,
    company + off.company,
    turned + off.turned,
    line + off.line
  );
  return clamp(all * 0.5 + least * 0.5);
}

/** So far apart is close enough. */
const HAND = 0.1;
/** One thing by itself on a shelf or a table: nobody minds that. */
const ALONE = 0.6;

/** How far it is from the nearest wall or side of something, on the floor. */
function offWall(room: Room, kind: KindId, at: Pose): number {
  const { hx, hz } = reachOf(room, kind);
  const half = Math.min(hx, hz);
  const { bounds: b } = room;
  let gap = Math.min(at.x - b.x0, b.x1 - at.x, at.z - b.z0, b.z1 - at.z);
  for (const s of room.solids) {
    if (s.y1 < 0.3 || s.y0 > 0.5) continue;
    const t = asTurned(s);
    if (t.hx < 0.05 && t.hz < 0.05) continue;
    gap = Math.min(
      gap,
      Math.hypot(
        Math.max(0, Math.abs(at.x - t.x) - t.hx),
        Math.max(0, Math.abs(at.z - t.z) - t.hz)
      )
    );
  }
  return Math.max(0, gap - half);
}

export function fitOf(room: Room, things: readonly Stands[], me: Stands): Fit {
  const { kind, pose } = me;
  const habit = habitOf(room, kind);
  const s = surfaceOf(room, pose.on);
  const place = habit.on.indexOf(s.ground);
  const ground = place < 0 ? 0 : 1 - place * 0.15;

  // Its own kind on the same shelf is best; then what goes with it.
  let company = 0;
  let like: number | null = null;
  let line = 1;
  let best = 0;
  const here = reachOf(room, kind).hx;
  for (const t of things) {
    if (t.key === me.key || Math.abs(t.pose.y - pose.y) > 0.25) continue;
    const gap = Math.max(
      0,
      Math.hypot(t.pose.x - pose.x, t.pose.z - pose.z) -
        here -
        reachOf(room, t.kind).hx
    );
    const isKin = t.kind === kind;
    const isFriend = habit.with?.includes(t.kind);
    const much =
      (isKin ? 1 : isFriend ? 0.9 : 0.6) *
      // A hand's breadth between them is how things are put.
      fade(gap, HAND, 1.1) *
      (0.9 + 0.1 * clamp(gap / 0.02));
    if (isKin && gap < 1.1) {
      const off = Math.abs(wrap(t.pose.turn - pose.turn));
      like = like === null ? off : Math.min(like, off);
    }
    company = Math.max(company, much);
    // On a shelf, as far back as its neighbour.
    if (s.face !== undefined && t.pose.on === pose.on && much > best) {
      best = much;
      const dx = t.pose.x - pose.x;
      const dz = t.pose.z - pose.z;
      line = fade(
        Math.abs(dx * Math.sin(s.face) + dz * Math.cos(s.face)),
        0.01,
        0.12
      );
    }
  }
  // On the floor: by a wall or a chair is somewhere, the middle is nowhere.
  const off = s.ground === "floor" ? offWall(room, kind, pose) : 0;
  if (s.ground === "floor")
    company = Math.max(
      company * fade(off, 0.35, 1),
      0.75 * fade(off, 0.06, 0.5)
    );
  else company = Math.max(company, ALONE);

  const face = faceFor(room, kind, pose);
  const wrong = face === null ? null : Math.abs(wrap(face - pose.turn));
  const turned = habit.isRound
    ? 1
    : Math.max(
        wrong === null ? 0.45 : fade(wrong, 0.1, 1.2),
        like === null ? 0 : fade(like, 0.05, 0.9) * 0.97
      );

  const all = weigh({ ground, company, turned, line });
  const lost: [Fit["why"], number][] = [
    ["ground", (1 - ground) * 0.45],
    ["alone", (1 - company) * 0.34],
    ["turned", (1 - turned) * 0.3],
  ];
  lost.sort((a, b) => b[1] - a[1]);
  const fit: Fit = {
    ground,
    company,
    turned,
    line,
    all,
    why: lost[0][1] > 0.09 ? lost[0][0] : "none",
  };
  return placeOf(room.id).fit?.(fit, { room, things, me }) ?? fit;
}
