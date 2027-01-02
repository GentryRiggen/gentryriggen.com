import type { BufferGeometry } from "three";

/** Bottom, top, then from and to in x and in z. */
export type Slice = [number, number, number, number, number, number];

const LAYERS = 12;
const ALIKE = 0.025;
/** Never -0: a file can't hold one, and some machines make it. */
const round = (v: number) => Math.round(v * 1000) / 1000 || 0;

/**
 * How much room a thing takes up: a few boxes, one on top of the other, each
 * as wide as it is at that height. So a vase fits in under a lamp's shade.
 */
export function measure(g: BufferGeometry, size: number): Slice[] {
  const p = g.getAttribute("position");
  const index = g.index!;
  g.computeBoundingBox();
  const tall = g.boundingBox!.max.y * size;
  const slices = Array.from({ length: LAYERS }, (_, i): Slice => [
    (tall * i) / LAYERS,
    (tall * (i + 1)) / LAYERS,
    9,
    -9,
    9,
    -9,
  ]);
  const put = (x: number, y: number, z: number) => {
    const i = Math.floor((y / tall) * LAYERS);
    const s = slices[Math.max(0, Math.min(LAYERS - 1, i))];
    s[2] = Math.min(s[2], x);
    s[3] = Math.max(s[3], x);
    s[4] = Math.min(s[4], z);
    s[5] = Math.max(s[5], z);
  };
  const at = (i: number) => [
    p.getX(i) * size,
    p.getY(i) * size,
    p.getZ(i) * size,
  ];
  for (let i = 0; i < index.count; i += 3) {
    const t = [0, 1, 2].map((k) => at(index.getX(i + k)));
    for (let k = 0; k < 3; k += 1) {
      const [a, b] = [t[k], t[(k + 1) % 3]];
      for (let s = 0; s <= 8; s += 1)
        put(
          a[0] + ((b[0] - a[0]) * s) / 8,
          a[1] + ((b[1] - a[1]) * s) / 8,
          a[2] + ((b[2] - a[2]) * s) / 8
        );
    }
  }
  // Layers that are much the same are one box.
  const joined: Slice[] = [];
  for (const s of slices) {
    const last = joined[joined.length - 1];
    const isSame =
      last &&
      [2, 3, 4, 5].every((k) => Math.abs(last[k] - s[k]) < ALIKE + tall * 0.03);
    if (!isSame) joined.push(s);
    else {
      last[1] = s[1];
      last[2] = Math.min(last[2], s[2]);
      last[3] = Math.max(last[3], s[3]);
      last[4] = Math.min(last[4], s[4]);
      last[5] = Math.max(last[5], s[5]);
    }
  }
  return joined.map((s) => s.map(round) as Slice);
}
