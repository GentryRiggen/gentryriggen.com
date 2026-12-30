/**
 * The bottom of the sea as a grid of heights. What is driven on is exactly
 * what is drawn: `height` reads the same triangles the scene makes from `h`.
 */
export interface Ground {
  /** Points along x and z, and how far apart. */
  nx: number;
  nz: number;
  cell: number;
  /** Where the first point is. */
  x0: number;
  z0: number;
  h: Float32Array;
  height(x: number, z: number): number;
  /** How steep it is there, the way (cx, cz) goes: up is positive. */
  slope(x: number, z: number, cx: number, cz: number): number;
}

export function makeGround(
  size: { nx: number; nz: number; cell: number; x0: number; z0: number },
  height: (x: number, z: number) => number
): Ground {
  const { nx, nz, cell, x0, z0 } = size;
  const h = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j += 1)
    for (let i = 0; i < nx; i += 1)
      h[j * nx + i] = height(x0 + i * cell, z0 + j * cell);
  const heightAt = (x: number, z: number) => {
    const u = Math.max(0, Math.min(nx - 1.001, (x - x0) / cell));
    const v = Math.max(0, Math.min(nz - 1.001, (z - z0) / cell));
    const i = Math.floor(u);
    const j = Math.floor(v);
    const fu = u - i;
    const fv = v - j;
    const n = j * nx + i;
    // Each square is two triangles, cut from (1, 0) to (0, 1).
    if (fu + fv <= 1)
      return h[n] + (h[n + 1] - h[n]) * fu + (h[n + nx] - h[n]) * fv;
    const far = h[n + nx + 1];
    return far + (h[n + nx] - far) * (1 - fu) + (h[n + 1] - far) * (1 - fv);
  };
  return {
    ...size,
    h,
    height: heightAt,
    slope: (x, z, cx, cz) =>
      (heightAt(x + cx * 3, z + cz * 3) - heightAt(x - cx * 3, z - cz * 3)) / 6,
  };
}
