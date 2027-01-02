import { BufferAttribute, type BufferGeometry } from "three";
import {
  ball,
  block,
  brass,
  china,
  Craft,
  curvy,
  felt,
  paint,
  paper,
  ring,
  rod,
  sheet,
  tube,
  turned,
  wood,
  type Stuff,
} from "../../craft/mesh";
import { BACK, Z_WALL } from "../../engine/layout";
import { GILT, VARNISH } from "./hull";
import { boatPrint, type BoatPrint } from "./prints";

/** What a ship's joiner makes the same way wherever it goes. */

export const PI = Math.PI;
export const gloss: Stuff = { ...paint, rough: 0.26 };
export const oiled: Stuff = { ...wood, rough: 0.34 };
export const glass: Stuff = { ...china, rough: 0.08 };
/** The wall, and as near to it as anything may hang. */
export const WALL = BACK + 0.05;

export type V3 = readonly [number, number, number];

/** A table with a raised edge, so that nothing slides off. */
export function table(
  c: Craft,
  x0: number,
  x1: number,
  y: number,
  top: number,
  color = VARNISH,
  leaf?: string,
  deep = 0.64
): void {
  const w = x1 - x0;
  const mid = (x0 + x1) / 2;
  c.add(block(w + 0.06, 0.05, deep, 0.018), color, oiled, {
    at: [mid, y + top - 0.05, Z_WALL],
  });
  if (leaf)
    c.add(block(w - 0.06, 0.008, deep - 0.12, 0.003), leaf, felt, {
      at: [mid, y + top - 0.003, Z_WALL],
    });
  c.add(block(w + 0.07, 0.03, 0.02, 0.008), GILT, brass, {
    at: [mid, y + top - 0.012, Z_WALL + deep / 2],
  });
  c.add(block(w - 0.04, 0.1, deep - 0.1, 0.01), color, oiled, {
    at: [mid, y + top - 0.15, Z_WALL],
  });
  for (const s of [-1, 1])
    for (const z of [-1, 1]) {
      const at = [
        mid + s * (w / 2 - 0.05),
        y,
        Z_WALL + z * (deep / 2 - 0.08),
      ] as const;
      c.add(
        curvy(
          [
            [0.03, 0],
            [0.034, 0.05],
            [0.02, 0.12],
            [0.045, top * 0.4],
            [0.026, top * 0.62],
            [0.036, top - 0.14],
          ],
          12,
          10
        ),
        color,
        oiled,
        { at }
      );
      if (z > 0) c.add(rod(0.05, 0.042, 0.05, 10), GILT, brass, { at });
    }
}

/** A shelf on brackets, with a rail along it. */
export function shelf(
  c: Craft,
  x0: number,
  x1: number,
  y: number,
  deep = 0.24,
  color = VARNISH
): void {
  const [w, mid] = [x1 - x0, (x0 + x1) / 2];
  c.add(block(w, 0.035, deep, 0.012), color, oiled, {
    at: [mid, y - 0.035, BACK + deep / 2 + 0.03],
  });
  const z = BACK + deep + 0.01;
  c.add(
    tube(
      [
        [x0 + 0.02, y + 0.07, z],
        [x1 - 0.02, y + 0.07, z],
      ],
      0.009,
      2,
      6
    ),
    GILT,
    brass
  );
  const n = Math.max(2, Math.round(w / 0.3) + 1);
  for (let i = 0; i < n; i += 1)
    c.add(rod(0.008, 0.008, 0.07, 5), GILT, brass, {
      at: [x0 + 0.02 + ((w - 0.04) * i) / (n - 1), y, z],
    });
  for (const s of [-1, 1])
    c.add(block(0.028, 0.13, deep * 0.7, 0.01), color, oiled, {
      at: [mid + s * (w / 2 - 0.07), y - 0.165, BACK + deep * 0.35 + 0.03],
    });
}

/** A rug lying down, with a fringe at both ends. */
export function rug(
  c: Craft,
  x: number,
  y: number,
  w: number,
  d: number,
  print: BoatPrint,
  fringe: string,
  z = 0.3,
  isRound = false
): void {
  if (isRound) {
    const g = rod(w / 2, w / 2, 0.016, 40);
    c.add(g, fringe, felt, { at: [x, y, z] });
    c.add(disc(w / 2 - 0.02), "#ffffff", felt, {
      at: [x, y + 0.019, z],
      turn: [-PI / 2, 0, 0],
      print: boatPrint(print),
    });
    return;
  }
  c.add(block(w, 0.018, d, 0.006), fringe, felt, { at: [x, y, z] });
  c.add(sheet(w - 0.01, d - 0.01, w, d), "#ffffff", felt, {
    at: [x, y + 0.021, z + d / 2],
    turn: [-PI / 2, 0, 0],
    print: boatPrint(print),
  });
  for (let i = 0; i < d / 0.05; i += 1)
    for (const s of [-1, 1])
      c.add(block(0.06, 0.008, 0.016, 0.003), fringe, felt, {
        at: [x + s * (w / 2 + 0.02), y, z - d / 2 + 0.03 + i * 0.05],
      });
}

/** A round of printed paper facing you, the print filling it once. */
export function disc(r: number): BufferGeometry {
  const g = rod(r, r, 0.001, 36).rotateX(PI / 2);
  const p = g.getAttribute("position");
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 1) {
    uv[i * 2] = p.getX(i) / r / 2 + 0.5;
    uv[i * 2 + 1] = p.getY(i) / r / 2 + 0.5;
  }
  g.setAttribute("uv", new BufferAttribute(uv, 2));
  return g;
}

/** A lamp on the wall, with a shade and a brass arm. */
export function sconce(
  c: Craft,
  x: number,
  y: number,
  color: string,
  reach = 0.3
): void {
  const z = BACK + reach;
  c.add(rod(0.06, 0.06, 0.025, 14), GILT, brass, {
    at: [x, y - 0.16, BACK + 0.03],
    turn: [PI / 2, 0, 0],
  });
  c.add(
    tube(
      [
        [x, y - 0.16, BACK + 0.04],
        [x, y - 0.24, BACK + reach * 0.6],
        [x, y - 0.2, z],
        [x, y - 0.12, z],
      ],
      0.012,
      12,
      6
    ),
    GILT,
    brass
  );
  c.add(rod(0.03, 0.05, 0.03, 12), GILT, brass, { at: [x, y - 0.14, z] });
  c.add(
    curvy(
      [
        [0.06, -0.1],
        [0.115, -0.03],
        [0.1, 0.06],
        [0.06, 0.11],
      ],
      10,
      18
    ),
    color,
    paper,
    { at: [x, y, z], glow: 1.5 }
  );
}

/** Of glass, with something in it and a cork. */
export function bottle(
  c: Craft,
  [x, y, z]: V3,
  color: string,
  h = 0.26,
  glow = 0.1,
  wide = 1
): void {
  const r = 0.045 * wide;
  c.add(
    curvy(
      [
        [r, 0],
        [r * 1.05, h * 0.1],
        [r, h * 0.55],
        [r * 0.38, h * 0.74],
        [r * 0.34, h * 0.97],
      ],
      12,
      12
    ),
    color,
    glass,
    { at: [x, y, z], glow }
  );
  c.add(rod(r * 0.33, r * 0.4, h * 0.09, 8), "#c99a62", felt, {
    at: [x, y + h * 0.95, z],
  });
  c.add(rod(r * 1.06, r * 1.06, h * 0.2, 12), "#f6ead0", paper, {
    at: [x, y + h * 0.18, z],
  });
}

/** Hooks along a board. */
export function hooks(
  c: Craft,
  xs: readonly number[],
  y: number,
  color = VARNISH
): void {
  const [a, b] = [xs[0], xs[xs.length - 1]];
  c.add(block(b - a + 0.16, 0.07, 0.025, 0.01), color, oiled, {
    at: [(a + b) / 2, y, BACK + 0.04],
  });
  for (const x of xs) {
    c.add(
      tube(
        [
          [x, y + 0.045, BACK + 0.05],
          [x, y + 0.02, BACK + 0.11],
          [x, y + 0.05, BACK + 0.13],
        ],
        0.009,
        8,
        6
      ),
      GILT,
      brass
    );
    c.add(ball(0.014, 7), GILT, brass, { at: [x, y + 0.055, BACK + 0.13] });
  }
}

/** Little flags on a string, from here to there. */
export function bunting(
  c: Craft,
  a: V3,
  b: V3,
  sag: number,
  colors: readonly string[],
  size = 0.13
): void {
  const at = (k: number): V3 => [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k - Math.sin(k * PI) * sag,
    a[2] + (b[2] - a[2]) * k,
  ];
  c.add(tube([0, 0.25, 0.5, 0.75, 1].map(at), 0.007, 20, 5), "#efe0bd", felt);
  const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (size * 1.35));
  for (let i = 0; i < n; i += 1) {
    const [x, y, z] = at((i + 0.5) / n);
    const tri = rod(0.001, size * 0.56, size, 3);
    c.add(tri, colors[i % colors.length], felt, {
      at: [x, y - size, z],
      size: [1, 1, 0.12],
      turn: [0, 0, Math.sin(i * 2.3) * 0.06],
    });
  }
}

/** A brass ring for a towel, or a hand. */
export const hoop = (c: Craft, x: number, y: number, r: number): void => {
  c.add(ring(r, 0.013), GILT, brass, { at: [x, y, WALL + 0.03] });
};

/** A lantern of paper, over hoops. */
export function lampion(
  c: Craft,
  [x, y, z]: V3,
  r: number,
  color: string,
  glow: number
): void {
  const n = 7;
  const line: [number, number][] = [];
  for (let i = 0; i <= n * 4; i += 1) {
    const t = i / (n * 4);
    const a = 0.34 + t * (PI - 0.68);
    const rib = 1 - 0.055 * Math.pow(Math.abs(Math.cos(t * n * PI)), 6);
    line.push([Math.sin(a) * r * rib, -Math.cos(a) * r * 0.86]);
  }
  c.add(turned(line, 20), color, paper, { at: [x, y, z], glow });
  for (const s of [-1, 1])
    c.add(rod(r * 0.36, r * 0.36, r * 0.12, 14), "#5a2c22", oiled, {
      at: [x, y + s * r * 0.82 - r * 0.06, z],
    });
  c.add(rod(0.004, r * 0.1, r * 0.55, 6), "#c8402e", felt, {
    at: [x, y - r * 1.42, z],
  });
}
