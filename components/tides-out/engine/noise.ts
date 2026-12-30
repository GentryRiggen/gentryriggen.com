import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
} from "three";
import { dice } from "@/lib/tides-out/math";

/**
 * One small picture of noise that every ground and water shader reads: cheap
 * on an old iPad, where sums of sines for each pixel are not. Red and green
 * are two sorts of clouds, blue is grain, alpha is veins (caustics, cracks).
 */
const N = 256;

export function noiseTexture(): DataTexture {
  const roll = dice(0.618);
  const layer = (cells: number) => {
    const g = Float32Array.from({ length: cells * cells }, () => roll());
    return (x: number, y: number) => {
      const u = (x / N) * cells;
      const v = (y / N) * cells;
      const i = Math.floor(u);
      const j = Math.floor(v);
      const fu = u - i;
      const fv = v - j;
      const a = fu * fu * (3 - 2 * fu);
      const b = fv * fv * (3 - 2 * fv);
      const at = (p: number, q: number) => g[(q % cells) * cells + (p % cells)];
      const top = at(i, j) + (at(i + 1, j) - at(i, j)) * a;
      const low = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * a;
      return top + (low - top) * b;
    };
  };
  const clouds = () => {
    const l = [4, 8, 16, 32, 64].map(layer);
    return (x: number, y: number) =>
      l.reduce((sum, f, i) => sum + f(x, y) * 0.5 ** (i + 1), 0) / 0.96875;
  };
  const a = clouds();
  const b = clouds();
  const g1 = layer(128);
  const g2 = layer(64);
  // Cells: how near the two nearest points are to being as near.
  const cells = 9;
  const pts = Array.from({ length: cells * cells }, () => [roll(), roll()]);
  const vein = (x: number, y: number) => {
    const u = (x / N) * cells;
    const v = (y / N) * cells;
    let d1 = 9;
    let d2 = 9;
    for (let q = -1; q <= 1; q += 1)
      for (let p = -1; p <= 1; p += 1) {
        const i = Math.floor(u) + p;
        const j = Math.floor(v) + q;
        const [px, py] =
          pts[((j + cells) % cells) * cells + ((i + cells) % cells)];
        const d = Math.hypot(i + px - u, j + py - v);
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) d2 = d;
      }
    return Math.max(0, 1 - (d2 - d1) * 3.2);
  };
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y += 1)
    for (let x = 0; x < N; x += 1) {
      const i = (y * N + x) * 4;
      data[i] = a(x, y) * 255;
      data[i + 1] = b(x, y) * 255;
      data[i + 2] = (g1(x, y) * 0.6 + g2(x, y) * 0.4) * 255;
      data[i + 3] = vein(x, y) * 255;
    }
  const t = new DataTexture(data, N, N, RGBAFormat, UnsignedByteType);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
