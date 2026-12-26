import { BoxGeometry, BufferAttribute, type BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { WreckageKind } from "../wreckageAfloat";

/**
 * The small wreckage's shapes, each in a 1 m box and scaled to its piece:
 * a split plank, a slatted deck chair, a battened crate. Shades of its own
 * colour are in the vertices.
 */

type Part = readonly [
  shade: number,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
];

function merged(parts: readonly Part[]): BufferGeometry {
  const list = parts.map(([shade, x, y, z, sx, sy, sz]) => {
    const g = new BoxGeometry(sx, sy, sz);
    g.translate(x, y, z);
    g.deleteAttribute("uv");
    const n = g.getAttribute("position").count;
    g.setAttribute(
      "color",
      new BufferAttribute(new Float32Array(n * 3).fill(shade), 3)
    );
    return g;
  });
  const out = mergeGeometries(list);
  list.forEach((g) => g.dispose());
  return out;
}

const PLANK: readonly Part[] = [
  [1, 0, 0, 0.17, 1, 1, 0.64],
  [0.8, -0.06, -0.1, -0.33, 0.86, 0.8, 0.34],
];

const CHAIR: readonly Part[] = [
  ...[0, 1, 2, 3, 4, 5, 6].map((i): Part => [
    i % 2 ? 1 : 0.82,
    -0.42 + i * 0.14,
    0.25,
    0,
    0.1,
    0.4,
    0.86,
  ]),
  [0.6, 0, -0.1, -0.45, 1, 0.8, 0.1],
  [0.6, 0, -0.1, 0.45, 1, 0.8, 0.1],
];

const CRATE: readonly Part[] = [
  [0.72, 0, 0, 0, 0.92, 0.92, 0.92],
  ...[-1, 1].flatMap((e): Part[] => [
    [1, 0, 0.42, e * 0.42, 1, 0.16, 0.16],
    [1.1, e * 0.42, 0.42, 0, 0.16, 0.17, 1],
    [0.9, e * 0.44, 0, 0.44, 0.12, 1, 0.12],
    [0.9, e * 0.44, 0, -0.44, 0.12, 1, 0.12],
  ]),
];

export type BoxyKind = Exclude<WreckageKind, "buoy">;
export const BOXY_KINDS: readonly BoxyKind[] = ["plank", "chair", "crate"];

export function pieceGeometry(kind: BoxyKind): BufferGeometry {
  return merged({ plank: PLANK, chair: CHAIR, crate: CRATE }[kind]);
}
