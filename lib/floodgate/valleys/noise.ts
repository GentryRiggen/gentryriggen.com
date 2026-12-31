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

/** One soft roll of hills, -1 to 1, about one hump every unit. */
export function noise(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const corner = (cx: number, cz: number): number => {
    const turn = hash(ix + cx, iz + cz, seed) * Math.PI * 2;
    return Math.cos(turn) * (fx - cx) + Math.sin(turn) * (fz - cz);
  };
  const top = corner(0, 0) + (corner(1, 0) - corner(0, 0)) * u;
  const low = corner(0, 1) + (corner(1, 1) - corner(0, 1)) * u;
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
