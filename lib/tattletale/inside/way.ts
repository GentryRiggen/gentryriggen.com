import { isClear } from "./solid";
import type { Room } from "./types";

/** How to walk from here to there, round whatever stands in the way. */

const CELL = 0.15;
const GIRTH = 0.24;
const HEAD = 1.5;

interface Floor {
  w: number;
  h: number;
  x0: number;
  z0: number;
  isShut: boolean[];
  /** The nearest place to stand and see what is there, once asked. */
  reach: Map<string, Spot & { gap: number }>;
}
export interface Spot {
  x: number;
  z: number;
}

const floors = new Map<string, Floor>();

function floorOf(room: Room): Floor {
  const known = floors.get(room.id);
  if (known) return known;
  const { bounds: b } = room;
  const w = Math.round((b.x1 - b.x0) / CELL);
  const h = Math.round((b.z1 - b.z0) / CELL);
  const isShut: boolean[] = [];
  for (let j = 0; j < h; j += 1)
    for (let i = 0; i < w; i += 1) {
      const x = b.x0 + (i + 0.5) * CELL;
      const z = b.z0 + (j + 0.5) * CELL;
      isShut.push(
        x < b.x0 + GIRTH ||
          x > b.x1 - GIRTH ||
          z < b.z0 + GIRTH ||
          z > b.z1 - GIRTH ||
          room.solids.some(
            (s) =>
              s.y0 < HEAD &&
              s.y1 > 0.03 &&
              x > s.x0 - GIRTH &&
              x < s.x1 + GIRTH &&
              z > s.z0 - GIRTH &&
              z < s.z1 + GIRTH
          )
      );
    }
  const floor = { w, h, x0: b.x0, z0: b.z0, isShut, reach: new Map() };
  shutPockets(floor, room.stops);
  floors.set(room.id, floor);
  return floor;
}

/** A gap behind the furniture that nobody can walk to is no place to stand. */
function shutPockets(f: Floor, stops: readonly Spot[]) {
  const line = stops.map((at) => cellOf(f, at));
  const isOpen = new Set(line);
  for (const c of line)
    for (const next of besideOf(f, c))
      if (!isOpen.has(next) && (!f.isShut[next] || f.isShut[c])) {
        isOpen.add(next);
        line.push(next);
      }
  for (let c = 0; c < f.isShut.length; c += 1)
    if (!isOpen.has(c)) f.isShut[c] = true;
}

/** The cells on its four sides. */
function besideOf(f: Floor, c: number): number[] {
  const [i, j] = [c % f.w, Math.floor(c / f.w)];
  const out: number[] = [];
  if (i < f.w - 1) out.push(c + 1);
  if (i > 0) out.push(c - 1);
  if (j < f.h - 1) out.push(c + f.w);
  if (j > 0) out.push(c - f.w);
  return out;
}

const cellOf = (f: Floor, at: Spot): number =>
  Math.max(0, Math.min(f.h - 1, Math.floor((at.z - f.z0) / CELL))) * f.w +
  Math.max(0, Math.min(f.w - 1, Math.floor((at.x - f.x0) / CELL)));
const spotOf = (f: Floor, c: number): Spot => ({
  x: f.x0 + ((c % f.w) + 0.5) * CELL,
  z: f.z0 + (Math.floor(c / f.w) + 0.5) * CELL,
});

export const canStand = (room: Room, at: Spot): boolean => {
  const f = floorOf(room);
  return !f.isShut[cellOf(f, at)];
};

/** As far as anybody reaches, to poke something: see `armTo`. */
export const ARM = 1.35;
const LEAN = 0.4;
/** Where their eyes are, and what is looked for: the small of it. */
const EYES = 1.1;
const LOW = 0.12;
/**
 * How near you have to be to poke what stands there. In behind the furniture
 * they lean over: nobody may be where nobody can ever reach.
 */
export const armTo = (room: Room, at: Spot & { y?: number }): number =>
  Math.max(ARM, nearestTo(room, at).gap + LEAN);

/** The nearest place to stand with what is there in plain sight. */
export function nearestTo(
  room: Room,
  at: Spot & { y?: number }
): Spot & { gap: number } {
  const f = floorOf(room);
  const mine = cellOf(f, at);
  const y = at.y ?? 0;
  const key = `${mine} ${y.toFixed(2)}`;
  const known = f.reach.get(key);
  if (known) return known;
  const me = { ...spotOf(f, mine), y: y + LOW };
  const all: (Spot & { gap: number })[] = [];
  for (let c = 0; c < f.isShut.length; c += 1) {
    if (f.isShut[c]) continue;
    const o = spotOf(f, c);
    all.push({ ...o, gap: Math.hypot(o.x - me.x, o.z - me.z) });
  }
  all.sort((a, b) => a.gap - b.gap);
  const best =
    all.find((o) => isClear(room, { x: o.x, y: EYES, z: o.z }, me)) ?? all[0];
  f.reach.set(key, best);
  return best;
}

/** Nothing in the way, as straight as that. */
function isStraight(f: Floor, a: Spot, b: Spot): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (CELL * 0.5));
  for (let i = 1; i < n; i += 1) {
    const k = i / n;
    const at = { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k };
    if (f.isShut[cellOf(f, at)]) return false;
  }
  return true;
}

/** The corners of the way there, or null if there is none. */
export function wayTo(room: Room, from: Spot, to: Spot): Spot[] | null {
  const f = floorOf(room);
  const goal = cellOf(f, to);
  const begin = cellOf(f, from);
  const back = new Int32Array(f.w * f.h).fill(-1);
  const line = [begin];
  back[begin] = begin;
  for (let n = 0; n < line.length && back[goal] < 0; n += 1) {
    const c = line[n];
    for (const next of besideOf(f, c)) {
      if (back[next] >= 0 || (f.isShut[next] && !f.isShut[c])) continue;
      back[next] = c;
      line.push(next);
    }
  }
  if (back[goal] < 0) return null;
  const cells: Spot[] = [to];
  for (let c = goal; c !== begin; c = back[c]) cells.push(spotOf(f, c));
  cells.reverse();
  const out: Spot[] = [];
  let at = from;
  for (let i = 0; i < cells.length;) {
    let far = i;
    for (let j = cells.length - 1; j > i; j -= 1)
      if (isStraight(f, at, cells[j])) {
        far = j;
        break;
      }
    at = cells[far];
    out.push(at);
    i = far + 1;
  }
  return out;
}
