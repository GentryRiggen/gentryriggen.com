import { BufferAttribute, BufferGeometry, Color } from "three";
import type { LandModel } from "../types";

/** How far a block's edges are taken off, of its size. */
const BEVEL = 0.09;
const SIDES = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
] as const;

type Hue = number;
const keyOf = (x: number, y: number, z: number) =>
  (x + 128) * 65536 + (y + 128) * 256 + z + 128;

/**
 * Things made of blocks, each with its edges taken off so that the light
 * finds every one. Whole numbers: x forward, y up, z to the right.
 */
export class Blocks {
  private readonly all = new Map<
    number,
    [number, number, number, Hue, 0 | 1]
  >();

  /** From one corner to the other, both in it. `null` takes away. */
  box(
    [x0, y0, z0]: readonly [number, number, number],
    [x1, y1, z1]: readonly [number, number, number],
    hue: Hue | null,
    isLit = false
  ): this {
    for (let x = x0; x <= x1; x += 1)
      for (let y = y0; y <= y1; y += 1)
        for (let z = z0; z <= z1; z += 1) {
          const key = keyOf(x, y, z);
          if (hue === null) this.all.delete(key);
          else this.all.set(key, [x, y, z, hue, isLit ? 1 : 0]);
        }
    return this;
  }
  /** One, and the same on the other side of the middle. */
  pair(x: number, y: number, z: number, hue: Hue, isLit = false): this {
    return this.box([x, y, z], [x, y, z], hue, isLit).box(
      [x, y, -z],
      [x, y, -z],
      hue,
      isLit
    );
  }
  /** Wherever `at` says there is one. */
  fill(
    r: readonly [number, number, number],
    at: (x: number, y: number, z: number) => Hue | null
  ): this {
    for (let x = -r[0]; x <= r[0]; x += 1)
      for (let y = 0; y <= r[1]; y += 1)
        for (let z = -r[2]; z <= r[2]; z += 1) {
          const hue = at(x, y, z);
          if (hue !== null) this.box([x, y, z], [x, y, z], hue);
        }
    return this;
  }

  /** `size` a block; the middle one stands on 0, 0. */
  done(size: number): LandModel {
    const lots = [0, 1].map(() => ({ p: [] as number[], c: [] as number[] }));
    let top = 1;
    for (const [, y] of this.all.values()) top = Math.max(top, y);
    const hue = new Color();
    for (const [x, y, z, hex, lit] of this.all.values()) {
      const { p, c } = lots[lit];
      const has = (a: number, b: number, d: number) =>
        this.all.has(keyOf(x + a, y + b, z + d));
      for (const n of SIDES) {
        if (has(n[0], n[1], n[2])) continue;
        const k = n[0] ? 0 : n[1] ? 1 : 2;
        const [i, j] = [(k + 1) % 3, (k + 2) % 3];
        const way = n[0] + n[1] + n[2];
        // The face, and a narrow slope round it.
        const inner: number[][] = [];
        const outer: number[][] = [];
        for (const [a, b] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          const q = [x, y + 0.5, z];
          q[k] += way * 0.5;
          const o = [...q];
          q[i] += a * (0.5 - BEVEL);
          q[j] += b * (0.5 - BEVEL);
          const isOn = (axis: number, s: number) => {
            const v = [0, 0, 0];
            v[axis] = s;
            return has(v[0], v[1], v[2]);
          };
          o[i] += a * (isOn(i, a) ? 0.5 : 0.5 - BEVEL / 2);
          o[j] += b * (isOn(j, b) ? 0.5 : 0.5 - BEVEL / 2);
          o[k] -= way * (BEVEL / 2);
          inner.push(q);
          outer.push(o);
        }
        // Darker underneath and low down; the slopes catch the light.
        const low = lit ? 1 : 0.72 + 0.28 * Math.min(1, (y + 1) / (top * 0.7));
        const shade = lit
          ? 1
          : low * (n[1] > 0 ? 1.06 : n[1] < 0 ? 0.55 : 0.92);
        const tri = (s: number[][], f: number) => {
          for (const v of way > 0 ? s : [s[0], s[2], s[1]]) {
            p.push(v[0] * size, v[1] * size, v[2] * size);
            hue.set(hex).multiplyScalar(f);
            c.push(hue.r, hue.g, hue.b);
          }
        };
        tri([inner[0], inner[1], inner[2]], shade);
        tri([inner[0], inner[2], inner[3]], shade);
        for (let e = 0; e < 4; e += 1) {
          const f = (e + 1) % 4;
          const g = lit ? 1 : shade * 0.8;
          tri([outer[e], outer[f], inner[f]], g);
          tri([outer[e], inner[f], inner[e]], g);
        }
      }
    }
    const [body, glow] = lots.map(({ p, c }) => {
      const g = new BufferGeometry();
      g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
      g.setAttribute("color", new BufferAttribute(new Float32Array(c), 3));
      g.computeVertexNormals();
      return g;
    });
    return lots[1].p.length ? { body, glow } : { body };
  }
}
export const blocks = (build: (b: Blocks) => void, size: number) => () => {
  const b = new Blocks();
  build(b);
  return b.done(size);
};
