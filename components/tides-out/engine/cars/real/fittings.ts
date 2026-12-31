import {
  crease,
  drum,
  hoop,
  lathe,
  limb,
  type At,
  type Tint,
} from "../../models/kit";
import {
  CHROME,
  chip,
  plate,
  rbox,
  STEEL,
  TRIM,
  type CarSculpt,
} from "../road/kit";
import { BLACK, COAL } from "./coach";
import { BufferAttribute, BufferGeometry, PlaneGeometry } from "three";

/** What every real car has, bolted on after the body is made. */

/** A door mirror: a shell on a stalk, its glass looking back. */
export function mirror(
  s: CarSculpt,
  [x, y, z]: At,
  paint: number | Tint,
  size = 1
): void {
  s.both((side) => {
    s.within([x, y, side * z], [0, side * -0.12, 0], () => {
      s.bar(
        [0.1, -0.24, -0.3 * side],
        [0, 0, 0.12 * side],
        0.06 * size,
        BLACK,
        5
      );
      s.add(rbox(0.34 * size, 0.36 * size, 0.62 * size, 0.13 * size), paint, [
        0,
        0.04,
        0.3 * side * size,
      ]);
      s.add(chip(0.03, 0.26 * size, 0.5 * size), 0x9fb4c0, [
        -0.17 * size,
        0.04,
        0.3 * side * size,
      ]);
    });
  });
}

/** Its number plate, facing +x or -x: a frame, and marks that are no letters
 *  anybody could read. */
export function numberPlate(
  s: CarSculpt,
  at: At,
  way: 1 | -1,
  lean = 0,
  wide = 1.15
): void {
  s.within(at, [0, (way * Math.PI) / 2, 0], () =>
    s.within([0, 0, 0], [lean, 0, 0], () => {
      const flat = (w: number, h: number) => new PlaneGeometry(w, h);
      s.add(plate(wide + 0.08, 0.38, 0.06, 0.06), BLACK);
      s.add(flat(wide, 0.3), 0xf2f0e4, [0, 0, 0.034]);
      s.add(flat(0.1, 0.3), 0x2456a8, [-wide / 2 + 0.05, 0, 0.038]);
      for (const [x, w] of [
        [-0.32, 0.1],
        [-0.17, 0.06],
        [-0.03, 0.11],
        [0.16, 0.08],
        [0.29, 0.1],
        [0.43, 0.06],
      ])
        s.add(flat(w, 0.18), 0x1c2024, [x * wide * 0.95, 0, 0.038]);
    })
  );
}

/** An exhaust's end, looking back. */
export function tip(
  s: CarSculpt,
  at: At,
  r = 0.17,
  paint: number | Tint = CHROME,
  long = 0.4
): void {
  s.add(
    lathe(
      [
        [r * 0.9, -long],
        [r, 0],
        [r * 1.06, 0.03],
        [r * 0.86, 0.04],
        [r * 0.8, -0.06],
      ],
      12,
      0.6
    ),
    paint,
    at,
    1,
    [0, 0, Math.PI / 2]
  );
  s.add(
    drum(r * 0.82, r * 0.82, 0.02, 12),
    0x08090a,
    [at[0] + 0.05, at[1], at[2]],
    1,
    [0, 0, Math.PI / 2]
  );
}

/** A bucket seat facing +x, its cushion's top at `at`. */
export function seat(
  s: CarSculpt,
  [x, y, z]: At,
  paint: number | Tint,
  size = 1,
  piping: number | Tint = TRIM
): void {
  s.within(
    [x, y, z],
    [0, 0, 0],
    () => {
      s.add(chip(1.35, 0.4, 1.35), paint, [0.1, -0.2, 0], 1, [0, 0, 0.1]);
      s.within([-0.62, -0.1, 0], [0, 0, 0.24], () => {
        s.add(rbox(0.36, 1.7, 1.2, 0.16), paint, [0, 0.8, 0]);
        s.add(chip(0.06, 1.3, 0.5), piping, [0.18, 0.82, 0]);
        for (const side of [-1, 1])
          s.add(chip(0.5, 1.2, 0.2), paint, [0.12, 0.7, side * 0.55]);
        s.add(chip(0.26, 0.42, 0.66), paint, [0.02, 1.86, 0]);
      });
    },
    size
  );
}

/** The inside: a floor, door cards and two bulkheads, seen from in there. */
export function tub(
  s: CarSculpt,
  x0: number,
  x1: number,
  half: number,
  y0: number,
  y1: number,
  paint: number | Tint = COAL,
  floor: number | Tint = 0x1a1c1f
): void {
  const face = (c: At[]) => {
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(c.flat()), 3)
    );
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    return g;
  };
  const [n, w] = [-half, half];
  s.add(
    face([
      [x0, y0, n],
      [x0, y0, w],
      [x1, y0, w],
      [x1, y0, n],
    ]),
    floor
  );
  s.add(
    face([
      [x0, y0, n],
      [x1, y0, n],
      [x1, y1, n],
      [x0, y1, n],
    ]),
    paint
  );
  s.add(
    face([
      [x1, y0, w],
      [x0, y0, w],
      [x0, y1, w],
      [x1, y1, w],
    ]),
    paint
  );
  s.add(
    face([
      [x0, y0, w],
      [x0, y0, n],
      [x0, y1, n],
      [x0, y1, w],
    ]),
    paint
  );
  s.add(
    face([
      [x1, y0, n],
      [x1, y0, w],
      [x1, y1, w],
      [x1, y1, n],
    ]),
    paint
  );
}

/** The dashboard, with dials, across the front of the inside. */
export function dash(
  s: CarSculpt,
  x: number,
  y: number,
  half: number,
  at: At,
  size: number,
  paint: number | Tint = COAL
): void {
  s.add(rbox(1.1, 0.55, half * 2, 0.18), paint, [x, y, 0]);
  s.add(rbox(0.5, 0.3, 0.9, 0.12), paint, [x - 0.25, y + 0.3, at[2]]);
  s.add(rbox(1.9, 0.5, 0.55, 0.12), paint, [x - 1.2, y - 0.75, 0]);
  s.bar([x - 1.6, y - 0.5, 0], [x - 1.7, y - 0.12, 0], 0.05, CHROME, 5);
  // The wheel, where whoever sits there has their hands.
  s.within(
    [at[0] + 1.62 * size, at[1] + 1.45 * size, at[2]],
    [0, 0, 0.42],
    () => {
      s.add(hoop(0.62 * size, 0.09 * size, 18, 5), BLACK, [0, 0, 0], 1, [
        0,
        Math.PI / 2,
        0,
      ]);
      s.add(drum(0.2 * size, 0.2 * size, 0.1, 10), COAL, [0, 0, 0], 1, [
        0,
        0,
        Math.PI / 2,
      ]);
      for (const a of [0.1, Math.PI - 0.1, -Math.PI / 2])
        s.bar(
          [0, 0, 0],
          [0, Math.sin(a) * 0.6 * size, Math.cos(a) * 0.6 * size],
          0.05,
          STEEL,
          4
        );
      s.bar([0, 0, 0], [1.1 * size, 0, 0], 0.08, BLACK, 6);
    }
  );
}

/** Two wipers lying at the foot of the screen. */
export function wipers(
  s: CarSculpt,
  at: (z: number) => At,
  to: (z: number) => At,
  zs: readonly number[]
): void {
  for (const z of zs) s.bar(at(z), to(z), 0.025, BLACK, 4);
}

/** A tube bent round corners. */
export const tube = (points: readonly At[], r: number, seg = 16, sides = 7) =>
  limb(points, r, seg, sides);

/** A wing across the back: its section along x, `half` wide each way. */
export function blade(
  long: number,
  half: number,
  thick: number,
  /** Tips dropped or raised, and swept back. */
  dip = 0,
  sweep = 0,
  n = 8
): BufferGeometry {
  const ring: [number, number][] = [
    [0.5, 0.1],
    [0.42, 0.55],
    [0.15, 0.8],
    [-0.5, 0.5],
    [-0.5, 0.3],
    [0.1, -0.1],
    [0.42, -0.25],
  ];
  const p: number[] = [];
  const ix: number[] = [];
  const k = ring.length;
  for (let i = 0; i <= n; i += 1) {
    const t = (i / n) * 2 - 1;
    const c = t * t;
    for (const [x, y] of ring)
      p.push(
        x * long * (1 - 0.12 * c) - sweep * c,
        y * thick + dip * c,
        t * half
      );
    if (i)
      for (let j = 0; j < k; j += 1) {
        const [a, b] = [(i - 1) * k + j, (i - 1) * k + ((j + 1) % k)];
        ix.push(a, b, b + k, a, b + k, a + k);
      }
  }
  for (const i of [0, n])
    for (let j = 1; j + 1 < k; j += 1)
      if (i) ix.push(i * k, i * k + j, i * k + j + 1);
      else ix.push(0, j + 1, j);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setIndex(ix);
  return crease(g, 0.6);
}

/** A round lamp's glass and its ring, both looking along +x (the ring once
 *  it has been turned: it is made round y). */
export const lens = (r: number, deep = 0.12, n = 14) =>
  lathe(
    [
      [r, 0],
      [r * 0.72, deep * 0.7],
      [0, deep],
    ],
    n,
    1
  ).rotateZ(-Math.PI / 2);
export const ring = (r: number, deep = 0.14, n = 16) =>
  lathe(
    [
      [r * 1.06, -deep],
      [r * 1.06, deep * 0.6],
      [r * 0.92, deep],
      [r * 0.8, deep * 0.2],
      [0, -deep * 0.4],
    ],
    n,
    0.6
  );
