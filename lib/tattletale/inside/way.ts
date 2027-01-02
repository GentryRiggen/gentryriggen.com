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
  isShut: readonly boolean[];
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
  const floor = { w, h, x0: b.x0, z0: b.z0, isShut };
  floors.set(room.id, floor);
  return floor;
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
    const [i, j] = [c % f.w, Math.floor(c / f.w)];
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const [x, y] = [i + di, j + dj];
      if (x < 0 || y < 0 || x >= f.w || y >= f.h) continue;
      const next = y * f.w + x;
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
