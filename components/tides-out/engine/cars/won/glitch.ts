import type { BufferGeometry } from "three";
import { dice, type At } from "../../models/kit";
import type { CarModel, CarSpec, Mover } from "../kinds";
import { CarSculpt, DARK, GLASS, helm, MAIN, TRIM } from "../road/kit";
import { mesh } from "../wild/shape";

/** The car on the front of the machine. Nobody had told it that it was not
 *  allowed out. */

/** How big a cube is. */
const K = 0.55;
/** Cubes along, up and across; her middle is between two of them. */
const [NX, NY, NZ] = [20, 11, 14];
const X0 = -NX * K * 0.5;
const Y0 = 0.62;
const Z0 = -NZ * K * 0.5;

type Cube = "a" | "b" | "g" | "k" | "w" | ".";
const HEX: Readonly<Record<Exclude<Cube, ".">, number>> = {
  a: MAIN,
  b: TRIM,
  g: GLASS,
  k: 0x1b1d24,
  w: 0xf2f5fa,
};

/** How high she is at each step from tail to nose: her bonnet, then her roof
 *  or what is instead of it. A wedge, in stairs. */
const SIDE = [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2];
const HUBS = [5, 15] as const;
/** Half across: she comes to a point in steps. */
const WIDE = [6, 7, 7, 7, 7, 7, 7, 6, 6, 6, 6, 7, 7, 7, 7, 7, 7, 6, 6, 5];

/** What is at a cube, x from the tail, y from the bottom, z out from the
 *  middle (0 to 6). */
function cube(x: number, y: number, z: number): Cube {
  if (x < 0 || x >= NX || y < 0 || z >= WIDE[x]) return ".";
  // The wing: two posts, a blade.
  if (y === 7 && x < 3) return z === 6 ? "b" : "a";
  if (y === 8 && x === 0 && z < 7) return "b";
  if (y === 6 && x === 1 && z === 4) return "k";
  if (y === 5 && x === 1 && z === 4) return "k";
  // Two humps behind the driver, with a grille between.
  if (y === 5 && x >= 2 && x <= 6 && z <= 4)
    return x === 6 && z < 4 ? "k" : z >= 2 ? "a" : "k";
  if (y === 6 && x >= 4 && x <= 6 && (z === 2 || z === 3)) return "b";
  // The screen, in stairs.
  if (y === 5 && x >= 11 && x <= 12 && z <= 4) return z === 4 ? "k" : "g";
  if (y === 4 && x >= 12 && x <= 13 && z <= 4) return z === 4 ? "k" : "g";
  if (y >= SIDE[x]) return ".";
  // Where the driver sits.
  if (x >= 7 && x <= 11 && z <= 3 && y >= 3) return ".";
  // Room for the wheels.
  for (const h of HUBS) {
    const far = Math.abs(x - h);
    if (z >= 4 && far <= 2 && y < 4 - (far === 2 ? 1 : 0)) return ".";
  }
  if (y === 0) return x === 19 || z >= WIDE[x] - 1 ? "b" : "k";
  // Air for the engine, in each side.
  if (z === WIDE[x] - 1 && x >= 8 && x <= 10 && (y === 2 || y === 3))
    return "k";
  // A stripe that comes down her nose, and one along her side.
  if (z < 1 && y === SIDE[x] - 1) return "b";
  if (y === 4 && z === WIDE[x] - 1) return "b";
  // Her tail is black, for the lights to be on.
  if (x === 0 && y >= 1 && y <= 3) return "k";
  return "a";
}

/** The faces of the cubes that can be seen, in their colours. Each is a flat
 *  with its edges turned over, so that it catches the light like a brick. */
function bricks(
  s: CarSculpt,
  at: (x: number, y: number, z: number) => Cube,
  size: readonly [number, number, number],
  from: At,
  k = K
): void {
  const parts = new Map<Cube, { p: number[]; ix: number[] }>();
  const WAYS = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ] as const;
  const IN = 0.13;
  for (let x = 0; x < size[0]; x += 1)
    for (let y = 0; y < size[1]; y += 1)
      for (let z = 0; z < size[2]; z += 1) {
        const c = at(x, y, z);
        if (c === ".") continue;
        let g = parts.get(c);
        if (!g) parts.set(c, (g = { p: [], ix: [] }));
        for (const [a, b, d] of WAYS) {
          if (at(x + a, y + b, z + d) !== ".") continue;
          const n = [a, b, d];
          const i = n.findIndex((v) => v !== 0);
          const sign = n[i];
          const [u, v] = [(i + 1) % 3, (i + 2) % 3];
          const mid = [x + 0.5, y + 0.5, z + 0.5];
          const o = g.p.length / 3;
          const put = (du: number, dv: number, out: number) => {
            const q = [...mid];
            q[i] += sign * out;
            q[u] += du;
            q[v] += dv;
            g.p.push(
              from[0] + q[0] * k,
              from[1] + q[1] * k,
              from[2] + q[2] * k
            );
          };
          const ring = [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ];
          for (const [du, dv] of ring)
            put(du * (0.5 - IN), dv * (0.5 - IN), 0.5);
          // Nobody sees the bottom of her.
          const isPlain = b < 0;
          for (const [du, dv] of ring)
            put(du * 0.5, dv * 0.5, isPlain ? 0.5 : 0.5 - IN * 0.7);
          const quad = (e: number, f: number, h: number, j: number) =>
            sign > 0
              ? g.ix.push(o + e, o + f, o + h, o + e, o + h, o + j)
              : g.ix.push(o + e, o + h, o + f, o + e, o + j, o + h);
          if (isPlain) {
            quad(4, 5, 6, 7);
            continue;
          }
          quad(0, 1, 2, 3);
          for (let e = 0; e < 4; e += 1) {
            const f = (e + 1) % 4;
            quad(e, e + 4, f + 4, f);
          }
        }
      }
  for (const [c, { p, ix }] of parts)
    if (c !== ".") s.add(mesh(p, ix, 0.3), HEX[c]);
}

/** One loose cube, its middle at 0, 0, 0. */
const pixel = (k = K): BufferGeometry => {
  const h = k / 2;
  const p: number[] = [];
  for (let i = 0; i < 8; i += 1)
    p.push(i & 1 ? h : -h, i & 2 ? h : -h, i & 4 ? h : -h);
  return mesh(
    p,
    [
      1, 3, 7, 1, 7, 5, 0, 4, 6, 0, 6, 2, 2, 6, 7, 2, 7, 3, 0, 1, 5, 0, 5, 4, 4,
      5, 7, 4, 7, 6, 0, 2, 3, 0, 3, 1,
    ],
    0.1
  );
};
/** The middle of a cube, for either side of her. */
const at = (x: number, y: number, z: number, side: 1 | -1): At => [
  X0 + (x + 0.5) * K,
  Y0 + (y + 0.5) * K,
  side * (z + 0.5) * K,
];

const CYAN = 0x2af5ff;
const PINK = 0xff2ad0;

const HEART = [".x.x.", "xxxxx", "xxxxx", ".xxx.", "..x.."];
const SEAT: At = [-0.75, Y0 + 3.6 * K, 0];

function build(): CarModel {
  const s = new CarSculpt();
  const lit = new CarSculpt();
  bricks(
    s,
    (x, y, z) => cube(x, y, z >= NZ / 2 ? z - NZ / 2 : NZ / 2 - 1 - z),
    [NX, NY, NZ],
    [X0, Y0, Z0]
  );
  s.both((z) => {
    const cubeOf = (
      x: number,
      y: number,
      w: number,
      hex: number,
      push: At,
      k = K
    ) => {
      const p = at(x, y, w, z);
      lit.add(pixel(k), hex, [p[0] + push[0], p[1] + push[1], p[2] + push[2]]);
    };
    // Lamps: a row on the step of her nose, and one under it.
    for (const w of [5, 4, 3])
      cubeOf(18, 2, w, 0xf4fdff, [0.16, 0, 0], K * 0.86);
    cubeOf(19, 1, 4, 0xf4fdff, [0.16, 0, 0], K * 0.86);
    // A line of light along the bottom of her, and up over each wheel.
    for (let x = 1; x < 19; x += 1) {
      const isArch = HUBS.some((h) => Math.abs(x - h) <= 2);
      if (!isArch)
        cubeOf(x, 0, WIDE[x] - 1, CYAN, [0, 0.02, z * 0.17], K * 0.72);
    }
    // Tail: a row of red, and three lives, one each side and one between.
    for (const w of [5, 4]) cubeOf(0, 3, w, 0xff2440, [-0.16, 0, 0], K * 0.8);
    cubeOf(0, 2, 5, 0xff2440, [-0.16, 0, 0], K * 0.8);
    // Pipes, four square.
    for (const [y, w] of [
      [1, 2],
      [1, 3],
    ]) {
      cubeOf(0, y, w, 0xff8a1a, [-0.13, 0, 0], K * 0.72);
      cubeOf(0, y, w, 0xfff0b0, [-0.22, 0, 0], K * 0.42);
    }
    // On the ends of her wing.
    for (const x of [0, 1, 2])
      cubeOf(x, 7, 6, PINK, [0, 0, z * 0.17], K * 0.72);
  });
  // Three lives.
  const [px, half] = [0.155, 2];
  for (const mid of [-1.0, 0, 1.0])
    HEART.forEach((row, j) =>
      Array.from(row).forEach((c, i) => {
        if (c === "x")
          lit.add(pixel(px), i === 1 && j === 1 ? 0xffffff : 0xff3048, [
            X0 - 0.06,
            Y0 + 3.05 * K + (half - j) * px,
            mid + (i - half) * px,
          ]);
      })
    );
  // Inside.
  s.add(pixel(1), DARK, [-1.75, 3.0, 0], [0.45, 1.7, 1.9]);
  s.add(pixel(1), TRIM, [-1.72, 3.98, 0], [0.4, 0.36, 1.1]);
  helm(s, SEAT, 0.95, DARK, 0.8);
  lit.add(pixel(1), 0x39ff8a, [0.86, 3.15, 0], [0.06, 0.36, 1.2]);
  return { body: s.car(), glow: lit.bare() };
}

// ----------------------------------------------------------------- glitches

/** The same luck for a moment for everybody: 0 to 1, `n` goes a second. */
const luck = (t: number, n: number, seed: number) =>
  Math.abs(Math.sin((Math.floor(t * n) + seed) * 12.9898) * 43758.5453) % 1;

/** Slices of her in the wrong colour, that jump out of place. */
const ghost = (k: 0 | 1 | 2): Mover => ({
  name: `ghost${k}`,
  at: [0, 0, 0],
  build: () => {
    const lit = new CarSculpt();
    const roll = dice(k + 5);
    const hex = [CYAN, PINK, 0xf4fdff][k];
    const rows = [
      [4, 1],
      [3, 2],
      [7, 4],
    ][k];
    for (const y of rows)
      for (const z of [1, -1] as const)
        for (let x = 0; x < NX; x += 1) {
          if (cube(x, y, 6) === "." && cube(x, y, 5) === ".") continue;
          if (roll() < 0.3) continue;
          const w = cube(x, y, 6) === "." ? 5 : 6;
          const p = at(x, y, w, z);
          lit.add(pixel(K * 0.96), hex, p, [1, 0.62, 0.5]);
        }
    return { glow: lit.bare() };
  },
  move: (o, { t, going, isOn, isAir }) => {
    // Quite often as she goes, now and then as she stands.
    const is =
      luck(t, 13, k * 7.7) < (isOn || isAir ? 0.6 : 0.12 + 0.2 * going);
    const by = luck(t, 13, k * 3.1 + 40) - 0.5;
    o.scale.setScalar(is ? 1 : 0);
    o.position.set(by * 2.4, 0, by > 0 ? 0.35 : -0.35);
  },
});

/** Cubes coming off the back of her, for good. */
const crumbs = (k: 0 | 1 | 2): Mover => ({
  name: `crumbs${k}`,
  at: [X0, Y0, 0],
  build: () => {
    const s = new CarSculpt();
    const lit = new CarSculpt();
    const roll = dice(k * 9 + 2);
    for (let i = 0; i < 6; i += 1) {
      const p: At = [
        -Math.round(roll() * 3) * K,
        (0.5 + Math.floor(roll() * 7)) * K,
        (Math.floor(roll() * 13) - 6) * K,
      ];
      const size = K * (0.45 + 0.45 * roll());
      if (i % 3 === 0) lit.add(pixel(size), i ? PINK : CYAN, p);
      else s.add(pixel(size), i % 3 === 1 ? MAIN : TRIM, p);
    }
    return { body: s.car(), glow: lit.bare() };
  },
  move: (o, { t, going, isAir }) => {
    // Off they go, in jumps, getting smaller.
    const on = isAir ? 1 : going;
    const u = (t * 1.3 + k / 3) % 1;
    const step = Math.floor(u * 8) / 8;
    o.position.set(-0.3 - step * 4.2 * on, step * 0.6, 0);
    o.scale.setScalar(on < 0.1 ? 0 : 1 - step * 0.9);
  },
});

export const glitch: CarSpec = {
  id: "glitch",
  build,
  wheels: HUBS.flatMap((h) =>
    [1, -1].map((z) => ({
      x: X0 + (h + 0.5) * K,
      z: z * 3.05,
      r: h < 10 ? 1.42 : 1.36,
      w: 1.25,
      isFront: h > 10,
    }))
  ),
  seat: { at: SEAT, size: 0.95 },
  roof: [-2.6, Y0 + 7 * K, 0],
  back: [-4.4, Y0 + 5.2 * K, 0],
  nose: [5.0, Y0 + 1.4 * K, 0],
  lamps: [],
  pipes: [1, -1].map((z): At => [X0 - 0.3, Y0 + 1.5 * K, z * 1.4]),
  movers: [ghost(0), ghost(1), ghost(2), crumbs(0), crumbs(1), crumbs(2)],
};
