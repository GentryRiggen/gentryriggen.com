/**
 * What one stroke of the finger makes. Children draw a line and expect the
 * water to follow it, so a dug stroke never runs uphill: its floor stays as low
 * as where it began, whatever it goes through. A piled one never dips: its top
 * stays level across a river bed, so one stroke is a dam. A fine one (`size`
 * under 1) is narrower and just as deep, or water would never run in it; a fine
 * wall is a little lower. One that starts in a ditch, or crosses it, goes on as
 * deep as that is, so a long ditch can be dug in short strokes; only going along
 * it again makes it deeper. The same for a wall.
 */
import { indexAt, N } from "./grid";
import { shapeTo, surfaceOf } from "./sim";
import { STUFF, type Field } from "./types";

export type Shaping = "dig" | "pile" | "stone";

/** How deep a trench is, or how high a wall, on level ground. */
const BITE: Record<Shaping, number> = { dig: 1.7, pile: 1.9, stone: 1.7 };
/** Sand digs this much deeper, and then runs back in. */
const IN_SAND = 1.6;
/** The most one stroke cuts down, or builds up, in one place. */
const MOST: Record<Shaping, number> = { dig: 6.5, pile: 4, stone: 4 };
/** The height left to a wall as thin as no hand can make it. */
const THIN = 0.55;
/** How a trench falls and a wall comes down along the way, per unit. */
const FALL: Record<Shaping, number> = { dig: 0.025, pile: 0.05, stone: 0.05 };

/** In what was dug or built before, a stroke goes this far along it until it
 * is meant to go deeper, or higher. */
const AGAIN = 5;
/** A ditch that goes on from an old one is this much deeper: water likes a way
 * down, and short strokes still add up to a ditch and not to a pit. */
const ON = 0.8;
/** That far off the land as it was, and it was dug or built. */
const WORKED = 0.7;

export interface Stroke {
  /** The ground as it was when the finger came down. */
  readonly before: Float32Array;
  /** The floor of the trench, or the top of the wall, so far. */
  level: number;
  /** 1, or less for a fine hand. */
  size: number;
  x: number;
  z: number;
  /** Along old work for so long, and through these places. */
  along: number;
  trail: { x: number; z: number }[];
  /** The spade came down on a wall: it takes that off, and digs no hole. */
  isTaking: boolean;
}

export const newStroke = (): Stroke => ({
  before: new Float32Array(N * N),
  level: 0,
  size: 1,
  x: 0,
  z: 0,
  along: 0,
  trail: [],
  isTaking: false,
});

/** How much higher than the land once was. */
const builtOn = (s: Stroke, field: Field, x: number, z: number, r: number) =>
  surfaceOf(s.before, x, z, r * 0.4) - surfaceOf(field.first, x, z, r * 0.4);

/** Somebody has been at work here before this stroke, the same way. */
function isWorked(
  s: Stroke,
  field: Field,
  tool: Shaping,
  x: number,
  z: number,
  r: number
): boolean {
  const off = builtOn(s, field, x, z, r);
  return tool === "dig" ? off < -WORKED && !isWet(field, x, z) : off > WORKED;
}

/** How deep, or how high, a stroke of this size goes on level ground. */
export const biteOf = (tool: Shaping, size: number): number =>
  BITE[tool] * (tool === "dig" ? 1 : THIN + (1 - THIN) * size);

const biteAt = (
  field: Field,
  tool: Shaping,
  x: number,
  z: number,
  size: number
): number =>
  tool === "dig" && field.stuff[indexAt(x, z)] === STUFF.sand
    ? biteOf(tool, size) * IN_SAND
    : biteOf(tool, size);

/** The lowest ground close to the finger: near enough to the river is in it. */
function lowestBy(before: Float32Array, x: number, z: number, r: number) {
  let lowest = Infinity;
  for (let a = 0; a < 16; a++)
    for (const far of [0, 0.5, 1]) {
      const [cx, cz] = [
        x + Math.cos((a / 8) * Math.PI) * r * far,
        z + Math.sin((a / 8) * Math.PI) * r * far,
      ];
      lowest = Math.min(lowest, surfaceOf(before, cx, cz, 0.8));
    }
  return lowest;
}

export function startStroke(
  s: Stroke,
  field: Field,
  tool: Shaping,
  x: number,
  z: number,
  r: number,
  size = 1,
  canTake = false
): void {
  s.before.set(field.ground);
  s.size = size;
  s.x = x;
  s.z = z;
  s.along = 0;
  s.trail = [];
  const here = surfaceOf(s.before, x, z, r * 0.5);
  s.isTaking = canTake && tool === "dig" && builtOn(s, field, x, z, r) > WORKED;
  const isOld = isWorked(s, field, tool, x, z, r);
  if (tool !== "dig") {
    s.level = here + (isOld ? 0 : biteOf(tool, size));
    return;
  }
  // From a river bed or a trench it goes on at that depth, no pit in it.
  // However fine the hand, a river this near is meant.
  const lowest = lowestBy(s.before, x, z, (r / size) * 1.15);
  s.level = Math.max(
    here - MOST.dig,
    Math.min(here - (isOld ? ON : biteAt(field, tool, x, z, size)), lowest)
  );
  if (here - lowest < 0.7 && isWet(field, x, z)) s.level = lowest - 0.3;
}

const isWet = (field: Field, x: number, z: number): boolean =>
  surfaceOf(field.water, x, z, 1.2) > 0.12;

export function strokeTo(
  s: Stroke,
  field: Field,
  tool: Shaping,
  x: number,
  z: number,
  r: number
): number {
  const gone = Math.hypot(x - s.x, z - s.z);
  s.x = x;
  s.z = z;
  if (s.isTaking) {
    if (builtOn(s, field, x, z, r) > WORKED) s.along = 0;
    else s.along += gone;
    if (s.along < AGAIN * s.size) {
      s.level = surfaceOf(field.first, x, z, r * 0.5);
      return shape(s, field, tool, x, z, r);
    }
    // Well past the wall: a ditch after all, from here.
    s.isTaking = false;
    s.along = 0;
    s.level = Infinity;
  }
  s.level -= gone * FALL[tool];
  const here = surfaceOf(s.before, x, z, r * 0.5);
  const isOld = isWorked(s, field, tool, x, z, r);
  if (!isOld) {
    s.along = 0;
    if (s.trail.length) s.trail = [];
  } else s.along += gone;
  const isOn = isOld && s.along < AGAIN * s.size;
  const bite = isOn ? 0 : biteAt(field, tool, x, z, s.size);
  if (tool !== "dig") s.level = Math.max(s.level, here + bite);
  else if (!isWet(field, x, z)) s.level = Math.min(s.level, here - bite);
  if (isOn) s.trail.push({ x, z });
  let moved = shape(s, field, tool, x, z, r);
  // It is meant: what it has been through already, too.
  if (isOld && !isOn && s.trail.length) {
    for (const p of s.trail) moved += shape(s, field, tool, p.x, p.z, r);
    s.trail = [];
  }
  return moved;
}

function shape(
  s: Stroke,
  field: Field,
  tool: Shaping,
  x: number,
  z: number,
  r: number
): number {
  const here = surfaceOf(s.before, x, z, r * 0.5);
  const level =
    tool === "dig"
      ? Math.max(s.level, here - MOST.dig)
      : Math.min(s.level, here + MOST[tool]);
  return shapeTo(field, tool, x, z, r, level, s.size);
}
