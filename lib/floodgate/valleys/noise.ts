/**
 * Made-up but always the same: no Math.random anywhere, so a valley has the
 * same hills on every device and every time it is opened.
 */

const hash = (x: number, z: number, seed: number): number => {
  let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263);
  h = Math.imul(h ^ (seed * 974711), 1274126177);
  h ^= h >>> 13;
  h = Math.imul(h, 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/*
 * Which way each corner of the noise leans. Next to each other, places share
 * their corners, and a sine is dear: so the last few thousand are kept.
 */
const KEPT = 4096;
const keyX = new Int32Array(KEPT);
const keyZ = new Int32Array(KEPT);
const keySeed = new Float64Array(KEPT).fill(NaN);
const leanX = new Float64Array(KEPT);
const leanZ = new Float64Array(KEPT);

function corner(x: number, z: number, seed: number): number {
  const at = (x * 73 + z * 1021 + seed * 271) & (KEPT - 1);
  if (keyX[at] !== x || keyZ[at] !== z || keySeed[at] !== seed) {
    const turn = hash(x, z, seed) * Math.PI * 2;
    keyX[at] = x;
    keyZ[at] = z;
    keySeed[at] = seed;
    leanX[at] = Math.cos(turn);
    leanZ[at] = Math.sin(turn);
  }
  return at;
}

/** One soft roll of hills, -1 to 1, about one hump every unit. */
export function noise(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  // Read before the next is looked up: that may take its place.
  let at = corner(ix, iz, seed);
  const a = leanX[at] * fx + leanZ[at] * fz;
  at = corner(ix + 1, iz, seed);
  const b = leanX[at] * (fx - 1) + leanZ[at] * fz;
  at = corner(ix, iz + 1, seed);
  const c = leanX[at] * fx + leanZ[at] * (fz - 1);
  at = corner(ix + 1, iz + 1, seed);
  const d = leanX[at] * (fx - 1) + leanZ[at] * (fz - 1);
  const top = a + (b - a) * u;
  const low = c + (d - c) * u;
  return (top + (low - top) * v) * 1.5;
}

/** Rolls on rolls: `size` is how wide the biggest humps are. -1 to 1. */
export function rolls(
  x: number,
  z: number,
  size: number,
  times: number,
  seed: number
): number {
  let sum = 0;
  let part = 0.55;
  let f = 1 / size;
  for (let i = 0; i < times; i++) {
    // Turned a little each time, or the grid it is made on shows.
    sum += part * noise(x * f + z * f * 0.35, z * f - x * f * 0.35, seed + i);
    part *= 0.5;
    f *= 2.03;
  }
  return sum;
}

/** Sharp crests with round valleys between, 0 to 1. */
export function ridges(
  x: number,
  z: number,
  size: number,
  times: number,
  seed: number
): number {
  let sum = 0;
  let part = 0.6;
  let f = 1 / size;
  for (let i = 0; i < times; i++) {
    const n = 1 - Math.abs(noise(x * f, z * f, seed + i));
    sum += part * n * n;
    part *= 0.42;
    f *= 2.1;
  }
  return sum;
}

/** A row of numbers from 0 to 1, the same every time. */
export function dice(seed: number): () => number {
  let n = 0;
  return () => hash(n++, seed, 77);
}
