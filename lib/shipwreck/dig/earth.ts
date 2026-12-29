/**
 * Earth that can be dug (the Arabia's dig): a grid of heights, scooped
 * down a bite at a time and never below its floor. Pure; the scene draws
 * it (`components/shipwreck/dig/earthMesh.ts`). Metres, y up.
 */
export interface EarthSpec {
  /** Half its size along x and z. */
  halfX: number;
  halfZ: number;
  /** Between two heights. */
  step: number;
  top: (x: number, z: number) => number;
  floor: (x: number, z: number) => number;
}

export interface Earth {
  readonly spec: EarthSpec;
  readonly nx: number;
  readonly nz: number;
  readonly heights: Float32Array;
  readonly floors: Float32Array;
  readonly tops: Float32Array;
  /** Up by one at every change: the mesh's cue to follow. */
  rev: number;
}

export function createEarth(spec: EarthSpec): Earth {
  const nx = Math.round((spec.halfX * 2) / spec.step) + 1;
  const nz = Math.round((spec.halfZ * 2) / spec.step) + 1;
  const tops = new Float32Array(nx * nz);
  const floors = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j += 1)
    for (let i = 0; i < nx; i += 1) {
      const x = -spec.halfX + i * spec.step;
      const z = -spec.halfZ + j * spec.step;
      const n = j * nx + i;
      tops[n] = spec.top(x, z);
      floors[n] = Math.min(tops[n], spec.floor(x, z));
    }
  return {
    spec,
    nx,
    nz,
    heights: Float32Array.from(tops),
    floors,
    tops,
    rev: 0,
  };
}

/** The height at a point, between the grid's four nearest. */
export function heightAt(e: Earth, x: number, z: number): number {
  const u = Math.min(
    e.nx - 1.001,
    Math.max(0, (x + e.spec.halfX) / e.spec.step)
  );
  const v = Math.min(
    e.nz - 1.001,
    Math.max(0, (z + e.spec.halfZ) / e.spec.step)
  );
  const i = Math.floor(u);
  const j = Math.floor(v);
  const a = u - i;
  const b = v - j;
  const h = e.heights;
  const n = j * e.nx + i;
  return (
    (h[n] * (1 - a) + h[n + 1] * a) * (1 - b) +
    (h[n + e.nx] * (1 - a) + h[n + e.nx + 1] * a) * b
  );
}

/** A little number of its own for a grid point: no bite is smooth. */
const rough = (n: number) => {
  const s = Math.sin(n * 91.7) * 43758.5;
  return s - Math.floor(s);
};

/**
 * One scoop, `r` wide and up to `depth` deep in the middle. Returns how
 * much came out (m³), so an empty bite throws no dirt.
 */
export function scoop(
  e: Earth,
  x: number,
  z: number,
  r: number,
  depth: number
): number {
  const { halfX, halfZ, step } = e.spec;
  const i0 = Math.max(0, Math.ceil((x - r + halfX) / step));
  const i1 = Math.min(e.nx - 1, Math.floor((x + r + halfX) / step));
  const j0 = Math.max(0, Math.ceil((z - r + halfZ) / step));
  const j1 = Math.min(e.nz - 1, Math.floor((z + r + halfZ) / step));
  let out = 0;
  for (let j = j0; j <= j1; j += 1)
    for (let i = i0; i <= i1; i += 1) {
      const dx = (-halfX + i * step - x) / r;
      const dz = (-halfZ + j * step - z) / r;
      const q = 1 - dx * dx - dz * dz;
      if (q <= 0) continue;
      const n = j * e.nx + i;
      const bite = depth * Math.min(1, q * 1.7) * (0.75 + 0.5 * rough(n));
      const to = Math.max(e.floors[n], e.heights[n] - bite);
      out += e.heights[n] - to;
      e.heights[n] = to;
    }
  if (out > 0) e.rev += 1;
  return out * step * step;
}

/** Everything a share `k` of its way down to the floor (1: all of it). */
export function settleEarth(e: Earth, k: number): void {
  for (let n = 0; n < e.heights.length; n += 1)
    e.heights[n] += (e.floors[n] - e.heights[n]) * k;
  e.rev += 1;
}

/**
 * How much is dug (0 to 1) over the points `counts` picks: a point counts
 * once `share` of its earth is gone.
 */
export function dugShare(
  e: Earth,
  counts: (x: number, z: number) => boolean,
  share = 0.8
): number {
  let all = 0;
  let done = 0;
  for (let j = 0; j < e.nz; j += 1)
    for (let i = 0; i < e.nx; i += 1) {
      const x = -e.spec.halfX + i * e.spec.step;
      const z = -e.spec.halfZ + j * e.spec.step;
      if (!counts(x, z)) continue;
      const n = j * e.nx + i;
      all += 1;
      const deep = e.tops[n] - e.floors[n];
      if (e.tops[n] - e.heights[n] >= deep * share) done += 1;
    }
  return all ? done / all : 0;
}

/** Where a ray meets the earth, or null (steps, then halves the last). */
export function rayToEarth(
  e: Earth,
  from: readonly [number, number, number],
  dir: readonly [number, number, number],
  far: number
): [number, number, number] | null {
  const at = (t: number): [number, number, number] => [
    from[0] + dir[0] * t,
    from[1] + dir[1] * t,
    from[2] + dir[2] * t,
  ];
  const isIn = (p: readonly [number, number, number]) =>
    Math.abs(p[0]) <= e.spec.halfX &&
    Math.abs(p[2]) <= e.spec.halfZ &&
    p[1] <= heightAt(e, p[0], p[2]);
  const n = 160;
  for (let i = 1; i <= n; i += 1) {
    const t = (far * i) / n;
    if (!isIn(at(t))) continue;
    let lo = (far * (i - 1)) / n;
    let hi = t;
    for (let k = 0; k < 12; k += 1) {
      const m = (lo + hi) / 2;
      if (isIn(at(m))) hi = m;
      else lo = m;
    }
    return at(hi);
  }
  return null;
}
