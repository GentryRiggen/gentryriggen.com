import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { Painter } from "@/components/shipwreck/bath/paint";
import type { Model } from "../models";
import { PAINT, type At, type CarModel, type CarSpec } from "./kinds";

/** The beach buggy: the one that has been here from the start. */

const DARK = 0x1a1e22;
const STEEL = 0xcdd5da;
const CREAM = 0xf6ecd4;
const RED = 0xc7271c;

const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
const ball = (w = 20, h = 14) => new SphereGeometry(1, w, h);
const pipe = (points: At[], r: number, seg = 14) =>
  new TubeGeometry(
    new CatmullRomCurve3(points.map((p) => new Vector3(...p))),
    seg,
    r,
    8
  );

/** A skin over ribs along x: [x, middle height, half height, half width, squareness]. */
function hull(ribs: readonly (readonly number[])[]): BufferGeometry {
  const N = 28;
  const p: number[] = [];
  const index: number[] = [];
  ribs.forEach(([x, y, h, w, q], j) => {
    for (let i = 0; i <= N; i += 1) {
      const a = (i / N) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      p.push(
        x,
        y + Math.sign(s) * Math.abs(s) ** q * h,
        Math.sign(c) * Math.abs(c) ** q * w
      );
      if (i === N || j === ribs.length - 1) continue;
      const k = j * (N + 1) + i;
      index.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const TUB = [
  [4.95, 1.62, 0.04, 0.1, 1],
  [4.8, 1.66, 0.4, 1.05, 0.8],
  [4.2, 1.8, 0.68, 1.5, 0.7],
  [3, 2.05, 0.9, 1.72, 0.62],
  [1.5, 2.2, 0.98, 1.95, 0.5],
  [0.8, 1.92, 0.78, 2.1, 0.4],
  [-1.5, 1.92, 0.78, 2.1, 0.4],
  [-2.2, 2.2, 1.05, 1.95, 0.45],
  [-3, 2.25, 0.85, 1.75, 0.5],
  [-3.1, 2.25, 0.02, 0.1, 1],
] as const;

/** Paint laid on the top of a hull, between two sides. */
function stripeOn(
  ribs: readonly (readonly number[])[],
  z0: number,
  z1: number
): BufferGeometry {
  const p: number[] = [];
  const index: number[] = [];
  const N = 4;
  ribs.forEach(([x, y, h, w, q], j) => {
    for (let i = 0; i <= N; i += 1) {
      const z = z0 + ((z1 - z0) * i) / N;
      const up = (1 - (Math.abs(z) / w) ** (2 / q)) ** (q / 2);
      p.push(x + 0.01, y + h * up + 0.025, z);
      if (i === N || j === ribs.length - 1) continue;
      const k = j * (N + 1) + i;
      index.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function build(): CarModel {
  const p = new Painter();
  // The tub: a drooping nose, open in the middle, cut off short behind.
  p.add(hull(TUB), PAINT.main);
  // Three stripes over the nose.
  for (const [z, w] of [
    [0, 0.26],
    [-0.52, 0.1],
    [0.52, 0.1],
  ])
    p.add(stripeOn(TUB.slice(1, 5), z - w, z + w), PAINT.trim);
  p.add(box(2.4, 0.2, 3.3), DARK, [-0.4, 2.62, 0]);
  // A flag on a whip, so she's seen over the dunes.
  p.add(
    pipe(
      [
        [-3, 2.6, -1.5],
        [-3.3, 5, -1.55],
        [-4.1, 7.6, -1.6],
      ],
      0.05,
      10
    ),
    DARK
  );
  p.add(
    hull([
      [0, 0, 0.62, 0.05, 1],
      [-1.9, -0.25, 0.04, 0.05, 1],
    ]),
    PAINT.trim,
    [-4, 7.05, -1.6]
  );
  for (const s of [-1, 1]) {
    // Flared arches, a running board between them, and a roundel on the side.
    for (const [x, r, a] of [
      [3.1, 1.8, 0.2],
      [-2.9, 1.9, 0.35],
    ]) {
      p.add(
        new TorusGeometry(r, 0.24, 8, 20, Math.PI - a).rotateZ(a * 0.5),
        PAINT.main,
        [x, 1.5, s * 2.45],
        [1, 1, 3.4]
      );
      p.add(
        new TorusGeometry(r + 0.1, 0.1, 6, 20, Math.PI - a).rotateZ(a * 0.5),
        PAINT.trim,
        [x, 1.5, s * 3.2]
      );
    }
    p.add(box(2.6, 0.22, 0.95), DARK, [0.1, 1.2, s * 2.35]);
    p.add(
      new CylinderGeometry(0.66, 0.66, 0.1, 24),
      CREAM,
      [-0.35, 1.98, s * 2.1],
      [1, 1, 1],
      [Math.PI / 2, 0, 0]
    );
    p.add(box(0.16, 0.78, 0.12), DARK, [-0.35, 1.98, s * 2.13]);
    // Round lamps on stalks, bug-eyed.
    p.add(ball(), STEEL, [4.05, 2.72, s * 1.05], [0.42, 0.44, 0.44]);
    p.add(new CylinderGeometry(0.12, 0.16, 0.6, 8), DARK, [
      3.95,
      2.32,
      s * 1.02,
    ]);
    // Seats.
    p.add(
      box(0.42, 1.5, 1),
      CREAM,
      [-1.5, 3.05, s * 0.76],
      undefined,
      [0, 0, 0.2]
    );
    // The cage.
    p.add(
      pipe(
        [
          [1.4, 2.4, s * 1.5],
          [0.75, 4.05, s * 1.42],
          [0.1, 5.6, s * 1.2],
          [-0.9, 5.8, s * 1.18],
          [-1.9, 5.65, s * 1.18],
          [-2.9, 4, s * 1.22],
          [-4, 2.3, s * 1.2],
        ],
        0.14,
        26
      ),
      DARK
    );
    p.add(
      pipe(
        [
          [-2.1, 2.3, s * 1.5],
          [-1.95, 4, s * 1.3],
          [-1.85, 5.65, s * 1.16],
        ],
        0.13,
        8
      ),
      DARK
    );
  }
  const bar = (x: number, y: number, z: number, r: number, c: number) =>
    p.add(
      new CylinderGeometry(r, r, z * 2, 10),
      c,
      [x, y, 0],
      [1, 1, 1],
      [Math.PI / 2, 0, 0]
    );
  bar(0.1, 5.6, 1.2, 0.14, DARK);
  bar(-1.9, 5.65, 1.18, 0.14, DARK);
  bar(0.75, 4.05, 1.42, 0.09, DARK);
  bar(5.2, 1.35, 1.7, 0.17, STEEL);
  bar(5.3, 1.95, 1, 0.13, STEEL);
  // A wheel to hold.
  p.add(
    new TorusGeometry(0.5, 0.09, 6, 18),
    DARK,
    [0.75, 3, 0.05],
    [1, 1, 1],
    [0, Math.PI / 2 - 0.4, 0]
  );

  // The engine, out in the open, its fins down both sides.
  const x = -3.75;
  p.add(box(1.35, 0.95, 1.45), 0x8d979d, [x, 2.35, 0]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i += 1)
      p.add(box(1.15, 0.72, 0.09), STEEL, [x, 2.35, s * (0.86 + i * 0.15)]);
    p.add(new CylinderGeometry(0.5, 0.5, 0.42, 18), RED, [x, 3.15, s * 0.55]);
    p.add(
      pipe(
        [
          [-3, 1.5, s * 0.85],
          [-4.2, 1.55, s * 0.85],
          [-5.3, 1.95, s * 0.85],
        ],
        0.27
      ),
      STEEL
    );
  }
  p.add(
    new CylinderGeometry(0.42, 0.42, 0.22, 18),
    DARK,
    [x - 0.8, 2.75, 0],
    [1, 1, 1],
    [0, 0, Math.PI / 2]
  );
  return { body: p.geometry() };
}

export const BUGGY: CarSpec = {
  id: "buggy",
  build,
  wheels: [1, -1].flatMap((s) => [
    { x: 3.1, z: s * 2.4, r: 1.6, w: 1.3, isFront: true },
    { x: -2.9, z: s * 2.5, r: 1.6, w: 1.35, isFront: false },
  ]),
  seat: { at: [-0.55, 2.5, 0], size: 1 },
  roof: [-0.9, 5.9, 0],
  back: [-3.75, 3.35, 0],
  nose: [5.35, 1.7, 0],
  lamps: [1, -1].map((s) => ({ at: [4.24, 2.72, s * 1.05] as At, r: 0.34 })),
  pipes: [
    [-5.35, 1.95, 0.9],
    [-5.35, 1.95, -0.9],
  ],
};

export const surfboard = (): Model => {
  const p = new Painter();
  const s = ball(26, 10);
  p.add(s, 0xfaf6ea, [0, 0.16, 0], [4.1, 0.16, 0.95]);
  p.add(ball(26, 10), 0x12a5a0, [0, 0.2, 0], [3.9, 0.17, 0.24]);
  p.add(box(0.7, 0.8, 0.09), 0xf2571a, [-3.3, 0.65, 0], undefined, [0, 0, 0.3]);
  return { body: p.geometry() };
};
