import { asTurned, type Turned } from "../../solid";
import { canStand, type Spot, wayTo } from "../../way";
import { DEEP, HALL, STAND, WIDE } from "./hall";

/** A way over the floor for something small: squares this big. */
const SIDE = 0.25;
const COLS = Math.round(WIDE / SIDE) + 1;
const ROWS = Math.round(DEEP / SIDE) + 1;
/** So far from the middle of it is it clear. */
const ROOM = 0.24;
const FLAT = 10;
const ASKEW = 14;
/** As dear as one square can be. */
const DEAREST = ASKEW * 6;

const STEPS = [
  [1, 0, FLAT],
  [-1, 0, FLAT],
  [0, 1, FLAT],
  [0, -1, FLAT],
  [1, 1, ASKEW],
  [1, -1, ASKEW],
  [-1, 1, ASKEW],
  [-1, -1, ASKEW],
] as const;

let fixed: Turned[] | null = null;

const isIn = (b: Turned, x: number, z: number): boolean => {
  const [ox, oz] = [x - b.x, z - b.z];
  return (
    Math.abs(ox * b.cos - oz * b.sin) < b.hx + ROOM &&
    Math.abs(ox * b.sin + oz * b.cos) < b.hz + ROOM
  );
};

const colOf = (x: number) =>
  Math.max(0, Math.min(COLS - 1, Math.round(x / SIDE)));
const rowOf = (z: number) =>
  Math.max(0, Math.min(ROWS - 1, Math.round(z / SIDE)));

/**
 * From here to there between everything that stands about, and wide of whoever
 * is to be kept away from. `lane`: rather this side of the stand, or that.
 * Empty if there is none.
 */
export function routeTo(
  others: readonly Turned[],
  from: Spot,
  to: Spot,
  lane: 0 | 1,
  away: readonly Spot[]
): Spot[] {
  fixed ??= HALL.solids.map(asTurned);
  const blocks = [...fixed, ...others].filter((b) => b.y0 < 0.3);
  const start = rowOf(from.z) * COLS + colOf(from.x);
  const end = rowOf(to.z) * COLS + colOf(to.x);
  const shut = new Uint8Array(COLS * ROWS);
  for (const b of blocks) {
    const r = Math.hypot(b.hx, b.hz) + ROOM;
    for (let j = rowOf(b.z - r); j <= rowOf(b.z + r); j += 1)
      for (let i = colOf(b.x - r); i <= colOf(b.x + r); i += 1)
        if (isIn(b, i * SIDE, j * SIDE)) shut[j * COLS + i] = 1;
  }
  const dearAt = (x: number, z: number): number => {
    const isOther = lane === 0 ? z > STAND.z1 : z < STAND.z0;
    const near = away.some((a) => Math.hypot(a.x - x, a.z - z) < 1.9);
    return (isOther ? 1.5 : 1) * (near ? 4 : 1);
  };
  // From the end, so that what each square knows is which way to go on.
  const on = new Int32Array(COLS * ROWS).fill(-1);
  const cost = new Int32Array(COLS * ROWS).fill(1 << 30);
  const buckets: number[][] = Array.from({ length: DEAREST + 1 }, () => []);
  cost[end] = 0;
  on[end] = end;
  buckets[0].push(end);
  let left = 1;
  for (let c = 0; left > 0; c += 1) {
    const here = buckets[c % buckets.length];
    while (here.length) {
      const n = here.pop()!;
      left -= 1;
      if (cost[n] !== c) continue;
      if (n === start) {
        left = 0;
        break;
      }
      const i = n % COLS;
      const j = (n - i) / COLS;
      const dear = dearAt(i * SIDE, j * SIDE);
      for (const [di, dj, far] of STEPS) {
        const [a, b] = [i + di, j + dj];
        if (a < 1 || b < 1 || a >= COLS - 1 || b >= ROWS - 1) continue;
        const m = b * COLS + a;
        if (shut[m] && m !== start) continue;
        const much = c + Math.round(far * dear);
        if (much >= cost[m]) continue;
        cost[m] = much;
        on[m] = n;
        buckets[much % buckets.length].push(m);
        left += 1;
      }
    }
  }
  if (on[start] < 0) return [];
  const way: Spot[] = [];
  for (let n = start; n !== end;) {
    n = on[n];
    way.push({ x: (n % COLS) * SIDE, z: Math.floor(n / COLS) * SIDE });
  }
  way.push({ x: to.x, z: to.z });
  return way;
}

/**
 * The way there for Bones. A step nearer to somebody may have taken him in too
 * close to something, where nobody can stand: out of there first, or his way
 * would go straight through it.
 */
export function wayOut(from: Spot, to: Spot): Spot[] | null {
  if (canStand(HALL, from)) return wayTo(HALL, from, to);
  for (let far = 0.15; far < 1.2; far += 0.15)
    for (let a = 0; a < 12; a += 1) {
      const by = (a / 6) * Math.PI;
      const out = {
        x: from.x + Math.sin(by) * far,
        z: from.z + Math.cos(by) * far,
      };
      if (!canStand(HALL, out)) continue;
      const way = wayTo(HALL, out, to);
      if (way) return [out, ...way];
    }
  return wayTo(HALL, from, to);
}
