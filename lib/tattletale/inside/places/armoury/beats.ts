import type { Stop } from "../../types";
import { RANKS, spotOf, type Rank } from "./ranks";
import { ARMOURY } from "./room";

/** A walk along one or two rows, the one above the other. */
export interface Beat {
  id: string;
  ranks: readonly Rank[];
  /** Where he halts, and where he ends; which way he looks. */
  from: { x: number; z: number };
  to: { x: number; z: number };
  turn: number;
}

/** So far in front of a row is a good place to look at it from. */
const STAND = [0.72, 0.8, 0.88, 0.96, 1.04, 1.12] as const;
const IN = 0.3;

/** He and his elbows can be there. (Asked as the room is made, before the
 * rules that could say so are.) */
const ELBOWS = 0.27;
const isOpen = ({ x, z }: { x: number; z: number }): boolean => {
  const { bounds: b, solids } = ARMOURY;
  return (
    Math.min(x - b.x0, b.x1 - x, z - b.z0, b.z1 - z) > ELBOWS &&
    !solids.some(
      (s) =>
        s.y0 < 1.8 &&
        s.y1 > 0.02 &&
        x > s.x0 - ELBOWS &&
        x < s.x1 + ELBOWS &&
        z > s.z0 - ELBOWS &&
        z < s.z1 + ELBOWS
    )
  );
};

function beatsOf(): Beat[] {
  const out: Beat[] = [];
  const left = [...RANKS];
  while (left.length) {
    const r = left.shift()!;
    // Two shelves of one wall are seen in one go.
    const above = left.findIndex(
      (o) =>
        o.turn === r.turn &&
        o.on !== r.on &&
        Math.abs(o.line - r.line) < 0.2 &&
        o.from < r.from + (r.slots - 1) * r.pitch &&
        r.from < o.from + (o.slots - 1) * o.pitch
    );
    const ranks = above < 0 ? [r] : [r, ...left.splice(above, 1)];
    const a = r.from + IN;
    const b = r.from + (r.slots - 1) * r.pitch - IN;
    const off =
      STAND.find((o) =>
        [0, 0.25, 0.5, 0.75, 1].every((k) =>
          isOpen(spotOf(r, a + (b - a) * k, o))
        )
      ) ?? 0.8;
    const ends = [spotOf(r, a, off), spotOf(r, b, off)];
    // Every other one from the far end: a march, and not a walk back.
    if (out.length % 2) ends.reverse();
    out.push({
      id: `row-${r.id}`,
      ranks,
      from: ends[0],
      to: ends[1],
      turn: r.turn > 0 ? r.turn - Math.PI : r.turn + Math.PI,
    });
  }
  return out;
}
export const BEATS: readonly Beat[] = beatsOf();
export const beatOf = (stop: string): Beat | undefined =>
  BEATS.find((b) => b.id === stop);

/** Where he walks to: every row, and a look round just inside the door. */
export const STOPS: readonly Stop[] = [
  ...ARMOURY.stops.filter((s) => s.id === "door"),
  ...BEATS.map((b) => ({ id: b.id, ...b.from, looks: [b.turn] })),
];

/** The row that somebody there is looking along, if it is one. */
export function beatBy(eye: {
  x: number;
  z: number;
  turn: number;
}): Beat | undefined {
  return BEATS.find(({ from, to, turn }) => {
    if (Math.cos(eye.turn - turn) < 0.94) return false;
    const [ax, az] = [to.x - from.x, to.z - from.z];
    const long = ax * ax + az * az || 1;
    const k = ((eye.x - from.x) * ax + (eye.z - from.z) * az) / long;
    const on = Math.max(0, Math.min(1, k));
    return Math.hypot(eye.x - from.x - ax * on, eye.z - from.z - az * on) < 0.3;
  });
}
