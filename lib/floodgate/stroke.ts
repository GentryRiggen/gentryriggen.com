/**
 * What one stroke of the finger makes. Children draw a line and expect the
 * water to follow it, so a dug stroke never runs uphill: its floor stays as low
 * as where it began, whatever it goes through. A piled one never dips: its top
 * stays level across a river bed, so one stroke is a dam.
 */
import { indexAt, N } from "./grid";
import { shapeTo, surfaceOf } from "./sim";
import { STUFF, type Field } from "./types";

type Shaping = "dig" | "pile" | "stone";

/** How deep a trench is, or how high a wall, on level ground. */
const BITE: Record<Shaping, number> = { dig: 1.7, pile: 1.9, stone: 1.7 };
/** Sand digs this much deeper, and then runs back in. */
const IN_SAND = 1.6;
/** The most one stroke cuts down, or builds up, in one place. */
const MOST: Record<Shaping, number> = { dig: 6.5, pile: 4, stone: 4 };
/** How a trench falls and a wall comes down along the way, per unit. */
const FALL: Record<Shaping, number> = { dig: 0.025, pile: 0.05, stone: 0.05 };

export interface Stroke {
  /** The ground as it was when the finger came down. */
  readonly before: Float32Array;
  /** The floor of the trench, or the top of the wall, so far. */
  level: number;
  x: number;
  z: number;
}

export const newStroke = (): Stroke => ({
  before: new Float32Array(N * N),
  level: 0,
  x: 0,
  z: 0,
});

const biteAt = (field: Field, tool: Shaping, x: number, z: number): number =>
  tool === "dig" && field.stuff[indexAt(x, z)] === STUFF.sand
    ? BITE.dig * IN_SAND
    : BITE[tool];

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
  r: number
): void {
  s.before.set(field.ground);
  s.x = x;
  s.z = z;
  const here = surfaceOf(s.before, x, z, r * 0.5);
  if (tool !== "dig") {
    s.level = here + BITE[tool];
    return;
  }
  // From a river bed or a trench it goes on at that depth, no pit in it.
  const lowest = lowestBy(s.before, x, z, r * 1.15);
  s.level = Math.max(
    here - MOST.dig,
    Math.min(here - biteAt(field, tool, x, z), lowest)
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
  s.level -= gone * FALL[tool];
  const here = surfaceOf(s.before, x, z, r * 0.5);
  if (tool === "dig") {
    if (!isWet(field, x, z))
      s.level = Math.min(s.level, here - biteAt(field, tool, x, z));
    return shapeTo(field, tool, x, z, r, Math.max(s.level, here - MOST.dig));
  }
  s.level = Math.max(s.level, here + BITE[tool]);
  return shapeTo(field, tool, x, z, r, Math.min(s.level, here + MOST[tool]));
}
