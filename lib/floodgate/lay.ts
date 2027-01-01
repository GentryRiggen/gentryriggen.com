/**
 * What a dare lays on the fresh valley before the player comes: dams, trenches
 * and lakes. For `Dare.land`; written straight into the lists, all at once.
 */
import { indexAt, N, worldOf } from "./grid";
import { STUFF, type Field } from "./types";

export type Way = readonly (readonly [x: number, z: number])[];

/** How steeply the sides of a dam come down, and of a trench go up. */
const SIDES = { earth: 0.8, stone: 1.6 } as const;
const HARD = { earth: 0.12, stone: 0.95 } as const;

function offWay(way: Way, x: number, z: number): number {
  if (way.length === 1) return Math.hypot(x - way[0][0], z - way[0][1]);
  let least = Infinity;
  for (let k = 1; k < way.length; k++) {
    const [ax, az] = way[k - 1];
    const [ex, ez] = [way[k][0] - ax, way[k][1] - az];
    const along = ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1);
    const u = Math.min(1, Math.max(0, along));
    least = Math.min(least, Math.hypot(x - ax - ex * u, z - az - ez * u));
  }
  return least;
}

function eachCell(visit: (i: number, x: number, z: number) => void): void {
  for (let z = 0; z < N; z++)
    for (let x = 0; x < N; x++) visit(z * N + x, worldOf(x), worldOf(z));
}

/** A wall along the way, level at `top`, `wide` across up there. */
export function dam(
  field: Field,
  way: Way,
  top: number,
  { wide = 2.4, of = "earth" as "earth" | "stone" } = {}
): void {
  eachCell((i, x, z) => {
    const off = Math.max(0, offWay(way, x, z) - wide / 2);
    const high = top - off * SIDES[of];
    if (high <= field.ground[i]) return;
    field.ground[i] = high;
    field.stuff[i] = of === "stone" ? STUFF.stone : STUFF.heap;
    field.hard[i] = HARD[of];
    field.green[i] = 0;
  });
}

/** Cut along the way down to `floor`, `wide` across at the bottom. */
export function trench(
  field: Field,
  way: Way,
  floor: number,
  { wide = 3 } = {}
): void {
  eachCell((i, x, z) => {
    const off = Math.max(0, offWay(way, x, z) - wide / 2);
    const low = Math.max(field.bed[i], floor + off * 1.2);
    if (low >= field.ground[i]) return;
    field.ground[i] = low;
    field.green[i] = 0;
  });
}

/**
 * Still water up to `level` in the hollow at `x`, `z`: lay the dam first. It
 * throws if the hollow has a way out to the edge, so a dare that leaks is seen
 * by its test and not by a child.
 */
export function lake(field: Field, x: number, z: number, level: number): void {
  const { ground, water } = field;
  const seen = new Uint8Array(N * N);
  const todo = [indexAt(x, z)];
  if (ground[todo[0]] >= level) throw new Error("The lake lies under ground");
  seen[todo[0]] = 1;
  while (todo.length > 0) {
    const i = todo.pop() as number;
    const cx = i % N;
    const cz = (i - cx) / N;
    if (cx === 0 || cz === 0 || cx === N - 1 || cz === N - 1) {
      const at = `${worldOf(cx)}, ${worldOf(cz)}`;
      throw new Error(`The lake at ${level} runs off the map at ${at}`);
    }
    water[i] = Math.max(water[i], level - ground[i]);
    for (const j of [i - 1, i + 1, i - N, i + N]) {
      if (seen[j] || ground[j] >= level) continue;
      seen[j] = 1;
      todo.push(j);
    }
  }
}
