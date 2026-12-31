import { BufferAttribute, BufferGeometry } from "three";
import { drum, sheet, type At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import {
  archOf,
  CHROME,
  chip,
  cut,
  guard,
  MAIN,
  rbox,
  STEEL,
  TRIM,
} from "../road/kit";
import { BLACK, Coach, COAL, LIGHT, oblong } from "./coach";
import { dash, lens, numberPlate, ring, tub } from "./fittings";
import { curve } from "./skin";

/** A cab with a flat face, and behind it a striped barrel as big as a room,
 *  tipped back so that nothing falls out before it should. */

const [F, R1, R2] = [4.4, -2.45, -5.1];
const SEAT: At = [4.2, 3.1, -1.3];
const IRON = 0x33393e;

/** The barrel: where its front end is, how far it leans, how long it is, and
 *  how fat it is on the way. */
const DRUM = { at: [1.95, 3.7, 0] as At, lean: 0.33, long: 7.3 };
const fat = curve([
  [0, 0.8],
  [0.25, 1.35],
  [1.5, 2.12],
  [2.7, 2.36],
  [3.7, 2.36],
  [5.0, 1.98],
  [6.6, 1.2],
  [7.05, 1.02],
  [7.3, 1.1],
]);
/** Along the barrel (and up out of it), where that is on the lorry. */
const onDrum = (s: number, up = 0): At => {
  const [c, k] = [Math.cos(DRUM.lean), Math.sin(DRUM.lean)];
  return [DRUM.at[0] - s * c + up * k, DRUM.at[1] + s * k + up * c, DRUM.at[2]];
};

function build(): CarModel {
  const c = new Coach({
    nose: 5.95,
    tail: 2.75,
    axles: [F, R1],
    arch: [1.4, 1.25],
    isBare: true,
    half: [
      [5.95, 2.6],
      [5.6, 2.76],
      [5, 2.84],
      [2.75, 2.84],
    ],
    sill: [[0, 2.62]],
    belt: [[0, 4.06]],
    deck: [[0, 4.16]],
    side: [
      [0, 0.04],
      [0.06, 0],
      [0.9, 0],
      [1, 0.1],
    ],
    crown: 4,
    prow: [
      [2.6, 0.02],
      [4.1, -0.06],
    ],
    stern: [[0, 0]],
    bow: [0.24, 0],
    across: [0.97, 0.86, 0.45],
  });
  c.cabin({
    rail: [
      [5.8, 4.06],
      [5.55, 5.6],
      [5.12, 6.12],
      [3.2, 6.24],
      [2.86, 6.04],
      [2.78, 4.06],
    ],
    top: [2, 3],
    base: [
      [5.8, 2.52],
      [5, 2.74],
      [2.78, 2.74],
    ],
    lean: 0.05,
    bend: 0.03,
    crown: 0.14,
    bow: [0.24, 0],
    windows: [
      [
        [5.3, 4.34, 0.12],
        [5.08, 5.66, 0.18],
        [3.5, 5.72, 0.14],
        [3.5, 4.34, 0.12],
      ],
    ],
    front: [
      [-0.9, 0.12, 0.08],
      [0.9, 0.12, 0.08],
      [0.88, 0.8, 0.1],
      [-0.88, 0.8, 0.1],
    ],
  });
  c.shell().house();
  face(c);
  steps(c);
  chassis(c);
  barrel(c);
  chute(c);
  inside(c);
  return c.done();
}

function face(c: Coach): void {
  const { s } = c;
  // A dark grille with bright slats, under the glass.
  c.panel("front", oblong(0, 3.2, 3.5, 0.8, 0.12), BLACK, { lift: 0.03 });
  for (let i = 0; i < 4; i += 1)
    c.panel("front", oblong(0, 2.92 + i * 0.19, 3.3, 0.07, 0), CHROME, {
      lift: 0.09,
      da: 0.8,
    });
  c.panel("front", oblong(0, 3.8, 4.5, 0.18, 0.06), TRIM, { lift: 0.04 });
  // The bumper: a lump of steel with her lamps in it.
  s.add(rbox(0.72, 1.3, 5.8, 0.2), TRIM, [5.92, 1.72, 0]);
  s.add(chip(0.3, 0.6, 5.2), BLACK, [5.82, 2.5, 0]);
  s.add(chip(0.06, 0.5, 2.5), BLACK, [6.28, 1.42, 0]);
  numberPlate(s, [6.34, 1.42, 0], 1, 0, 1.2);
  c.both((z) => {
    const x = 6.28;
    s.add(rbox(0.14, 0.72, 1.3, 0.06), BLACK, [x, 1.78, z * 2.0]);
    s.within([x + 0.08, 1.8, z * 1.78], [0, 0, -Math.PI / 2], () => {
      s.add(ring(0.3, 0.1, 13), CHROME);
    });
    c.head.add(lens(0.26, 0.1, 13), 0xfff6dc, [x + 0.12, 1.8, z * 1.78]);
    c.tail.add(chip(0.06, 0.4, 0.24), LIGHT.amber, [x + 0.09, 1.8, z * 2.36]);
    // Something to stand on, to wipe the glass.
    s.add(chip(0.5, 0.16, 0.9), STEEL, [6.0, 1.02, z * 2.2]);
  });
  // A visor over the glass, and wipers.
  s.add(chip(0.7, 0.08, 4.7), TRIM, [5.78, 6.02, 0], 1, [0, 0, -0.28]);
  for (const z of [-1.3, 0.7]) {
    const [a, b] = [c.over.on(z / 2.5, 0.2), c.over.on((z + 0.8) / 2.5, 0.95)];
    s.bar([a[0] + 0.06, a[1], a[2]], [b[0] + 0.06, b[1], b[2]], 0.03, BLACK, 4);
  }
}

function steps(c: Coach): void {
  const { s } = c;
  // Her door, its handle, a band of second paint.
  c.shut("side", [
    [5.3, 2.74, 0.12],
    [5.36, 4.04],
    [3.3, 4.04],
    [3.3, 2.74, 0.12],
  ]);
  c.panel("side", oblong(4.32, 3.0, 2.0, 0.2, 0.03), TRIM, {
    lift: 0.03,
    deep: 0.04,
    da: 1.2,
  });
  c.panel("side", oblong(3.66, 3.72, 0.44, 0.12, 0.03), CHROME, { lift: 0.09 });
  c.both((z) => {
    // Under the cab: a skirt with the wheel cut out of it.
    s.add(
      cut(
        [
          [6.1, 1.1, 0.1],
          [6.1, 2.68],
          [2.76, 2.68],
          [2.76, 1.1, 0.1],
          ...archOf(F, 1.25, 1.36, 186, -6, 14),
        ],
        0.34,
        0.06
      ),
      MAIN,
      [0, 0, z * 2.68]
    );
    s.add(
      cut(
        [
          ...archOf(F, 1.25, 1.52, -4, 184, 14),
          ...archOf(F, 1.25, 1.34, 184, -4, 14),
        ],
        0.12,
        0
      ),
      BLACK,
      [0, 0, z * 2.88]
    );
    s.add(guard(1.42, 1.3, 0, 180, 0.08, 0, 12), 0x101214, [F, 1.25, z * 2.1]);
    // Mirrors on long arms.
    for (const y of [4.6, 5.6])
      s.bar([5.35, y, z * 2.68], [5.62, y, z * 3.12], 0.045, BLACK, 5);
    s.add(rbox(0.2, 1.3, 0.5, 0.08), BLACK, [5.64, 5.1, z * 3.2]);
    s.add(chip(0.03, 1.1, 0.38), 0x9fb4c0, [5.53, 5.1, z * 3.2]);
    // A rail to hold on to.
    s.bar([3.14, 3.0, z * 2.94], [3.14, 5.2, z * 2.86], 0.05, CHROME, 6);
  });
  // The chimney, up behind the cab.
  s.bar([2.5, 1.8, -2.35], [2.5, 6.8, -2.35], 0.15, CHROME, 9);
  s.bar([2.5, 2.8, -2.35], [2.5, 5.0, -2.35], 0.26, CHROME, 11);
  s.add(drum(0.12, 0.12, 0.03, 9), 0x0b0c0d, [2.5, 6.81, -2.35]);
}

function chassis(c: Coach): void {
  const { s } = c;
  c.both((z) => {
    s.add(chip(12.1, 0.55, 0.32), IRON, [-0.25, 1.72, z * 0.95]);
    // Wings over the back wheels, flaps behind them.
    for (const x of [R1, R2])
      s.add(guard(1.46, 1.55, 24, 156, 0.08, 0.05, 10), TRIM, [
        x,
        1.26,
        z * 2.36,
      ]);
    s.add(chip(0.07, 1.2, 1.5), BLACK, [R2 - 1.34, 1.2, z * 2.36]);
    s.add(chip(0.1, 0.5, 1.5), IRON, [R2 - 1.32, 1.85, z * 2.36]);
    c.tail.add(chip(0.08, 0.26, 0.6), LIGHT.tail, [R2 - 1.4, 1.95, z * 2.62]);
    c.tail.add(chip(0.08, 0.26, 0.4), LIGHT.amber, [R2 - 1.4, 1.95, z * 2.0]);
    c.brake.add(chip(0.1, 0.28, 0.62), LIGHT.brake, [
      R2 - 1.41,
      1.95,
      z * 2.62,
    ]);
    // A rail to keep bicycles out.
    for (const y of [1.0, 1.42])
      s.bar([2.5, y, z * 2.75], [-0.75, y, z * 2.75], 0.07, STEEL, 6);
    for (const x of [2.2, 0.8, -0.6])
      s.bar([x, 0.92, z * 2.75], [x, 1.7, z * 1.1], 0.07, IRON, 5);
  });
  // Her fuel on one side, a box of tools on the other.
  s.add(drum(0.55, 0.55, 1.9, 14), CHROME, [1.2, 1.3, 1.95], 1, [
    0,
    0,
    Math.PI / 2,
  ]);
  s.add(rbox(1.7, 0.9, 0.8, 0.1), IRON, [1.2, 1.3, -1.95]);
  s.add(chip(1.8, 0.12, 2.4), STEEL, [-6.1, 1.98, 0], [0.4, 1, 1]);
  numberPlate(s, [R2 - 1.38, 1.62, 0], -1, 0, 1.2);
  s.add(chip(0.12, 0.42, 1.9), IRON, [R2 - 1.28, 1.62, 0]);
  for (const x of [F, R1, R2])
    s.bar([x, 1.25, -2.2], [x, 1.25, 2.2], 0.2, BLACK, 7);
}

/** One of its two paints: ribbons that wind round it from end to end. */
function ribbons(which: 0 | 1): BufferGeometry {
  const [N, ROWS] = [24, 15];
  const TWIST = 1.5 * Math.PI;
  const p: number[] = [];
  const n: number[] = [];
  const ix: number[] = [];
  for (let j = 0; j <= ROWS; j += 1) {
    const s = (DRUM.long * j) / ROWS;
    const r = fat(s);
    const slope = (fat(s + 0.05) - fat(s - 0.05)) / 0.1;
    const l = Math.hypot(1, slope);
    for (let i = 0; i <= N; i += 1) {
      const a = (i / N) * Math.PI * 2 + (j / ROWS) * TWIST;
      const [y, z] = [Math.cos(a), Math.sin(a)];
      p.push(-s, y * r, z * r);
      n.push(slope / l, y / l, z / l);
      if (!j || !i || Math.floor((i - 1) / 4) % 2 !== which) continue;
      const d = j * (N + 1) + i;
      const [o, b, e] = [d - N - 2, d - N - 1, d - 1];
      ix.push(o, e, b, b, e, d);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(n), 3));
  g.setIndex(ix);
  return g;
}

function barrel(c: Coach): void {
  const { s } = c;
  s.within(DRUM.at, [0, 0, -DRUM.lean], () => {
    s.add(ribbons(0), TRIM);
    s.add(ribbons(1), MAIN);
    const along: At = [0, 0, Math.PI / 2];
    // Its two ends, and the bright track it rolls on.
    s.add(drum(0.82, 0.82, 0.06, 18), IRON, [0.0, 0, 0], 1, along);
    s.add(drum(0.42, 0.42, 0.5, 12), STEEL, [0.24, 0, 0], 1, along);
    s.add(drum(0.98, 0.98, 0.04, 18), 0x101214, [-DRUM.long + 0.06, 0, 0], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
    s.add(drum(1.92, 1.92, 0.24, 24), CHROME, [-5.62, 0, 0], 1, along);
  });
  // What holds it up: a block in front, a tall frame behind with rollers.
  s.add(
    cut(
      [
        [2.55, 1.9],
        [2.45, 4.1, 0.2],
        [1.95, 4.15, 0.2],
        [1.35, 1.9],
      ],
      1.7,
      0.08
    ),
    IRON
  );
  const [x, y] = onDrum(5.62, -1.92);
  c.both((z) => {
    s.strut([-5.2, 1.9, z * 1.0], [x, y + 0.45, z * 1.15], 0.3, 0.26, IRON);
    s.strut(
      [-3.0, 1.9, z * 1.0],
      [x + 0.1, y + 0.35, z * 1.1],
      0.24,
      0.22,
      IRON
    );
    s.add(drum(0.26, 0.26, 0.34, 10), STEEL, [x, y + 0.42, z * 0.98], 1, [
      0,
      0,
      Math.PI / 2 - DRUM.lean,
    ]);
    s.bar([-5.6, 1.9, z * 1.0], [-5.75, 6.5, z * 1.2], 0.12, TRIM, 7);
  });
  s.add(chip(0.4, 0.3, 2.6), IRON, [x, y + 0.08, 0]);
  // Water, to wash it all out with.
  s.add(drum(0.42, 0.42, 1.5, 14), CHROME, [2.1, 2.66, 1.75], 1, [
    Math.PI / 2,
    0,
    0,
  ]);
}

function chute(c: Coach): void {
  const { s } = c;
  // In at the top: a square funnel over its mouth.
  s.add(
    sheet(
      (u, v) => {
        const a = u * Math.PI * 2;
        const sq = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
        const r = (0.42 + 0.52 * v) * (1 + (sq - 1) * 0.8);
        return [
          -5.55 - 0.1 * v - Math.cos(a) * r * 0.85,
          6.45 + 0.95 * v,
          Math.sin(a) * r * 1.2,
        ];
      },
      16,
      1,
      { thick: 0.08, isLoop: true, angle: 0.5 }
    ),
    MAIN
  );
  s.add(chip(0.3, 0.2, 2.7), TRIM, [-5.72, 6.42, 0]);
  // Out at the bottom: a slide that swings, on its arm.
  const slide = (x0: number, y0: number, x1: number, y1: number, r: number) =>
    s.add(
      sheet(
        (u, v) => {
          const a = Math.PI * (1.04 + 0.92 * u);
          const k = r * (1 - 0.18 * v);
          return [
            x0 + (x1 - x0) * v + Math.sin(a) * k * 0.45,
            y0 + (y1 - y0) * v + Math.sin(a) * k * 0.85,
            -Math.cos(a) * k,
          ];
        },
        8,
        2,
        { thick: 0.07, angle: 0.7 }
      ),
      STEEL
    );
  slide(-5.1, 5.75, -6.0, 4.35, 0.85);
  slide(-5.85, 4.5, -6.25, 2.95, 0.66);
  s.bar([-5.7, 2.0, 0.0], [-5.75, 3.4, 0.0], 0.12, IRON, 7);
  s.bar([-5.75, 3.35, 0.0], [-6.1, 3.3, 0], 0.1, IRON, 6);
  // A ladder up to the funnel, on the side with the pavement.
  for (const x of [-4.75, -5.35])
    s.bar([x, 2.0, 1.72], [x - 0.12, 6.5, 1.5], 0.06, CHROME, 6);
  for (let i = 0; i < 8; i += 1) {
    const [y, z] = [2.4 + i * 0.52, 1.7 - i * 0.025];
    s.bar(
      [-4.78 - i * 0.012, y, z],
      [-5.38 - i * 0.012, y, z],
      0.045,
      CHROME,
      5
    );
  }
}

function inside(c: Coach): void {
  const { s } = c;
  tub(s, 2.95, 5.65, 2.5, 2.7, 4.1);
  dash(s, 5.3, 4.05, 2.35, SEAT, 0.74);
  for (const z of [SEAT[2], -SEAT[2]]) {
    s.add(chip(1.1, 0.4, 1.3), COAL, [SEAT[0] - 0.1, 2.98, z]);
    s.add(chip(0.3, 1.8, 1.2), COAL, [3.3, 3.95, z]);
  }
}

export const MIXER: CarSpec = {
  id: "mixer",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.38, r: 1.24, w: 0.84, isFront: true },
    { x: F, z: -2.38, r: 1.24, w: 0.84, isFront: true },
    ...[R1, R2].flatMap((x) =>
      [2.38, -2.38].map((z) => ({ x, z, r: 1.24, w: 1.4, isFront: false }))
    ),
  ],
  seat: { at: SEAT, size: 0.72 },
  roof: [4.1, 6.36, 0],
  back: [-5.65, 7.36, 0],
  nose: [6.34, 1.4, 0],
  lamps: [],
  pipes: [[2.3, 6.8, -2.35]],
  beacons: [
    { at: [3.5, 6.5, 1.9], color: 0xff9416, r: 0.26 },
    { at: [3.5, 6.5, -1.9], color: 0xff9416, r: 0.26 },
  ],
};
