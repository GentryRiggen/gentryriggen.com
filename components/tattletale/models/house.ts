import { BufferAttribute } from "three";
import { linkOf } from "@/lib/tattletale/house/space";
import type { House, Link } from "@/lib/tattletale/types";
import { dice } from "../craft/detail";
import {
  ball,
  bare,
  block,
  brass,
  china,
  clay,
  cloth,
  Craft,
  curvy,
  drape,
  felt,
  iron,
  knit,
  leather,
  paint,
  paper,
  ring,
  rod,
  sheet,
  tube,
  turned,
  wood,
  type Stuff,
} from "../craft/mesh";
import { printOf, type PrintName } from "../craft/prints";
import { egg, limb, melt, sculpt } from "../craft/sculpt";
import {
  BACK,
  floorY,
  FRONT,
  linkPoint,
  STOREY,
  TALL,
  Z_WALL,
} from "../engine/layout";

/**
 * Gran's house as a film set: cut open at the front, papered by hand, with a
 * raw edge where the saw went. Everything that never moves, in two benches:
 * `solid`, and `soft` for cloth you see both sides of.
 */

const PI = Math.PI;
const SAWN = "#ffb56e";
const TRIM = "#e9dcc0";
const DEPTH = FRONT - BACK;
/** Stairs go up through the back of a floor: here the hole begins. */
const LIP = -0.44;
const THICK = 0.14;
const DOOR = 2.02;

interface Bench {
  solid: Craft;
  soft: Craft;
}

/** Holes in the floor of a storey, as [x0, x1]. */
export function holesIn(house: House, f: number): [number, number][] {
  const out: [number, number][] = [];
  for (const l of house.links) {
    const at = (k: number) => l.a.x + (l.b.x - l.a.x) * k;
    if (l.kind === "secret") continue;
    if (l.kind === "slide" && l.a.f === f) out.push([at(0) - 0.2, at(0.4)]);
    else if (l.kind !== "slide" && l.b.f === f)
      out.push([at(0.3), at(1) + 0.02]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}

/** What is left of a run once the holes are out of it. */
function left(
  x0: number,
  x1: number,
  holes: readonly [number, number][]
): [number, number][] {
  const out: [number, number][] = [];
  let x = x0;
  for (const [a, b] of holes) {
    if (b <= x0 || a >= x1) continue;
    if (a > x) out.push([x, a]);
    x = Math.max(x, b);
  }
  if (x < x1) out.push([x, x1]);
  return out;
}

const FLOOR: Record<string, [PrintName, number, string]> = {
  pantry: ["tiles", 2.2, "#d8d2c4"],
  kitchen: ["lino", 2.1, "#fff6e4"],
  hall: ["tiles", 2, "#fff0dc"],
  living: ["boards", 1.7, "#e6c49c"],
  bathroom: ["tiles", 1.7, "#e8f2ee"],
  landing: ["boards", 1.7, "#dcb592"],
  bedroom: ["boards", 1.7, "#f0cfb0"],
  children: ["boards", 1.7, "#f3d8ae"],
  attic: ["boards", 2.2, "#a98c70"],
};

function floors(b: Bench, house: House): void {
  for (const f of [0, 1, 2]) {
    const y = floorY(f);
    const rooms = house.rooms.filter((r) => r.f === f);
    const holes = holesIn(house, f);
    const [x0, x1] = [
      Math.min(...rooms.map((r) => r.x0)),
      Math.max(...rooms.map((r) => r.x1)),
    ];
    const slab = (a: number, c: number, z0: number, z1: number) =>
      b.solid.add(
        block(c - a, STOREY - TALL - 0.012, z1 - z0, 0.008),
        SAWN,
        bare,
        {
          at: [(a + c) / 2, y - (STOREY - TALL) + 0.004, (z0 + z1) / 2],
        }
      );
    slab(x0 - (f === 2 ? 1.6 : 0.16), x1 + (f === 2 ? 1.6 : 0.16), LIP, FRONT);
    for (const [a, c] of left(x0 - 0.16, x1 + 0.16, holes))
      slab(a, c, BACK - 0.14, LIP);
    for (const r of rooms) {
      const [print, per, tint] = FLOOR[r.id];
      const lay = (a: number, c: number, z0: number, z1: number) => {
        const g = sheet(c - a, z1 - z0, per, per);
        const uv = g.getAttribute("uv");
        for (let i = 0; i < 4; i += 1)
          uv.setXY(i, uv.getX(i) + a / per, uv.getY(i) - z1 / per);
        b.solid.add(
          g,
          tint,
          print === "boards"
            ? { ...bare, rough: 0.5 }
            : { ...china, rough: 0.3 },
          {
            at: [(a + c) / 2, y + 0.002, z1],
            turn: [-PI / 2, 0, 0],
            print: printOf(print),
          }
        );
      };
      lay(r.x0, r.x1, LIP, FRONT);
      for (const [a, c] of left(r.x0, r.x1, holes)) lay(a, c, BACK, LIP);
      // The ceiling, with the holes of the floor above.
      const up = f < 2 ? holesIn(house, f + 1) : [];
      const ceil = (a: number, c: number, z0: number, z1: number) =>
        b.solid.add(
          sheet(c - a, z1 - z0),
          f === 2 ? "#8a6a4c" : "#d6c7a8",
          f === 2 ? bare : paper,
          {
            at: [(a + c) / 2, y + TALL, z0],
            turn: [PI / 2, 0, 0],
          }
        );
      ceil(r.x0, r.x1, LIP, FRONT);
      for (const [a, c] of left(r.x0, r.x1, up)) ceil(a, c, BACK, LIP);
    }
    // A brass strip along the front of each floor: the edge of the stage.
    b.solid.add(block(x1 - x0 + 0.32, 0.03, 0.02, 0.006), "#8a5a34", wood, {
      at: [(x0 + x1) / 2, y - 0.045, FRONT + 0.004],
    });
  }
}

const PAPERS: Record<string, [number, number]> = {
  pantry: [1.5, 1.5],
  kitchen: [1.5, 1.5],
  hall: [1.7, 1.7],
  living: [2, 2],
  bathroom: [1.5, 1.5],
  landing: [1.5, 1.5],
  bedroom: [1.8, 1.8],
  children: [1.9, 1.9],
  attic: [1.7, 2.6],
};

/** Half-height panelling, in the rooms that have it. */
const PANELS: Record<string, string> = {
  hall: "#e0cfae",
  landing: "#d9c8b4",
  bathroom: "#f0ead8",
  kitchen: "#e9dfc2",
};

function walls(b: Bench, house: House): void {
  for (const r of house.rooms) {
    const y = floorY(r.f);
    const w = r.x1 - r.x0;
    const mid = (r.x0 + r.x1) / 2;
    const print = printOf(r.id as PrintName);
    const [pw, ph] = PAPERS[r.id];
    const stuff: Stuff =
      r.id === "bathroom"
        ? { ...china, rough: 0.62 }
        : r.id === "attic"
          ? bare
          : paper;
    // Up past the ceiling: there are holes in it for the stairs.
    b.solid.add(sheet(w, STOREY, pw, ph), "#ffffff", stuff, {
      at: [mid, y, BACK],
      print,
    });
    for (const s of [-1, 1])
      b.solid.add(sheet(DEPTH, TALL, pw, ph), "#f0e6e0", stuff, {
        at: [s < 0 ? r.x0 + 0.062 : r.x1 - 0.062, y, (BACK + FRONT) / 2],
        turn: [0, (-s * PI) / 2, 0],
        print,
      });
    if (r.id === "attic") continue;
    const panel = PANELS[r.id];
    if (panel) {
      b.solid.add(block(w, 0.92, 0.035, 0.004), panel, paint, {
        at: [mid, y, BACK + 0.018],
      });
      b.solid.add(block(w, 0.05, 0.075, 0.014), panel, paint, {
        at: [mid, y + 0.92, BACK + 0.04],
      });
      const n = Math.max(2, Math.round(w / 0.62));
      for (let i = 0; i < n; i += 1) {
        const x = r.x0 + ((i + 0.5) / n) * w;
        const s = w / n - 0.14;
        for (const [dx, dy, ww, hh] of [
          [0, 0.24, s, 0.02],
          [0, 0.78, s, 0.02],
          [-s / 2, 0.24, 0.02, 0.56],
          [s / 2, 0.24, 0.02, 0.56],
        ])
          b.solid.add(block(ww, hh, 0.022, 0.007), panel, paint, {
            at: [x + dx, y + dy, BACK + 0.042],
          });
      }
    }
    b.solid.add(block(w, 0.15, 0.05, 0.014), panel ?? TRIM, paint, {
      at: [mid, y, BACK + 0.03],
    });
    b.solid.add(block(w, 0.07, 0.07, 0.024), TRIM, paint, {
      at: [mid, y + TALL - 0.075, BACK + 0.04],
    });
    b.solid.add(block(w, 0.035, 0.035, 0.01), TRIM, paint, {
      at: [mid, y + TALL - 0.28, BACK + 0.02],
    });
  }
  // The walls between, with a doorway where people walk.
  for (const d of house.doors) {
    const y = floorY(d.f);
    const isSlide = d.id === "hall-living";
    const back = (z0: number, z1: number, h: number, up = 0) =>
      b.solid.add(block(0.12, h, z1 - z0, 0.006), SAWN, bare, {
        at: [d.x, y + up, (z0 + z1) / 2],
      });
    if (isSlide) {
      back(BACK, -0.02, 1.7);
      back(-0.5, -0.02, TALL - 1.7, 1.7);
    } else back(BACK, -0.02, TALL);
    back(-0.02, FRONT, TALL - DOOR, DOOR);
    back(FRONT - 0.07, FRONT, DOOR);
    for (const z of [-0.02, FRONT - 0.09])
      b.solid.add(block(0.2, DOOR, 0.06, 0.012), TRIM, paint, {
        at: [d.x, y, z],
      });
    b.solid.add(block(0.2, 0.07, 1.16, 0.012), TRIM, paint, {
      at: [d.x, y + DOOR - 0.03, 0.52],
    });
  }
  // The outside walls: brick, sawn through.
  const shell = (x: number, s: number, y0: number, y1: number) => {
    b.solid.add(block(THICK + 0.06, y1 - y0, DEPTH + 0.16, 0.008), SAWN, bare, {
      at: [x + s * 0.1, y0, (BACK + FRONT) / 2 - 0.08],
    });
    const roll = dice(Math.round(x * 7 + y0 * 3 + 50));
    for (let j = 0; j * 0.115 < y1 - y0 - 0.05; j += 1)
      for (let i = 6; i < 9; i += 1) {
        const v = roll();
        b.solid.add(
          block(0.045, 0.1, 0.29, 0.012),
          v > 0.7 ? "#8d4a38" : v > 0.3 ? "#7a3c30" : "#6a3330",
          clay,
          {
            at: [
              x + s * (0.195 + v * 0.008),
              y0 + j * 0.115 + 0.01,
              BACK + 0.08 + i * 0.305 + (j % 2) * 0.15,
            ],
          }
        );
      }
  };
  shell(0, -1, 0, STOREY * 2 - 0.22);
  shell(18.2, 1, 0, STOREY * 2 - 0.22);
  // Upstairs under the roof: knee walls.
  for (const [x, s] of [
    [1.6, -1],
    [16.6, 1],
  ])
    b.solid.add(block(0.12, TALL, DEPTH, 0.006), SAWN, bare, {
      at: [x + s * 0.06, floorY(2), (BACK + FRONT) / 2],
    });
}

/** Under this line is the house; over it, the roof. */
const ROOF: readonly [number, number][] = [
  [-0.62, 5.5],
  [0.25, 6.35],
  [1.34, 8.2],
  [5.3, 9.0],
  [9.1, 9.42],
  [12.9, 9.0],
  [16.86, 8.2],
  [17.95, 6.35],
  [18.82, 5.5],
];

const CHIMNEY = [14.1, 8.72, -0.5] as const;
/** Where the smoke comes out. */
export const POTS: readonly (readonly [number, number, number])[] = [
  -0.25, 0.25,
].map((x) => [CHIMNEY[0] + x, CHIMNEY[1] + 1.7, CHIMNEY[2] + 0.1] as const);

function roof(b: Bench): void {
  const roll = dice(5);
  for (let i = 1; i < ROOF.length; i += 1) {
    const [x0, y0] = ROOF[i - 1];
    const [x1, y1] = ROOF[i];
    const long = Math.hypot(x1 - x0, y1 - y0);
    const a = Math.atan2(y1 - y0, x1 - x0);
    const put = (k: number, lift: number): [number, number] => [
      x0 + Math.cos(a) * k - Math.sin(a) * lift,
      y0 + Math.sin(a) * k + Math.cos(a) * lift,
    ];
    const [cx, cy] = put(long / 2, 0);
    b.solid.add(block(long + 0.08, 0.14, DEPTH + 0.34, 0.01), SAWN, bare, {
      at: [cx, cy, (BACK + FRONT) / 2 - 0.05],
      turn: [0, 0, a],
    });
    // Slates along the front edge, lapped like scales.
    for (let k = 0.04; k < long; k += 0.235) {
      const [x, y] = put(k + 0.1, 0.15);
      const v = roll();
      for (let j = 0; j < 2; j += 1)
        b.solid.add(
          block(0.27, 0.03, 0.72, 0.01),
          v > 0.6 ? "#4a5468" : v > 0.25 ? "#3e475a" : "#57566a",
          clay,
          {
            at: [x, y + j * 0.002, FRONT + 0.02 - 0.3 - j * 0.7],
            turn: [0, 0, a - 0.11 * Math.sign(9.1 - x)],
          }
        );
    }
    // Snow, deep where it is flat.
    const deep = Math.abs(a) > 0.7 ? 0.085 : 0.2;
    const n = Math.ceil(long / 0.5);
    const lumps = Array.from({ length: n + 1 }, (_, j) => {
      const [x, y] = put((j / n) * long, 0.17 + deep * 0.35 + roll() * 0.03);
      return [x, y] as const;
    });
    for (let j = 1; j < lumps.length; j += 1)
      b.solid.add(
        sculpt(
          (x, y, z) => {
            const d = limb(
              lumps[j - 1][0],
              lumps[j - 1][1],
              0,
              deep,
              lumps[j][0],
              lumps[j][1],
              0,
              deep
            )(x, y, 0);
            return Math.max(
              d,
              Math.abs(z) -
                1.36 -
                Math.sin(x * 5) * 0.045 +
                Math.max(0, d + deep) * 0.25
            );
          },
          [
            Math.min(lumps[j - 1][0], lumps[j][0]) - 0.25,
            Math.min(lumps[j - 1][1], lumps[j][1]) - 0.25,
            0.9,
            Math.max(lumps[j - 1][0], lumps[j][0]) + 0.25,
            Math.max(lumps[j - 1][1], lumps[j][1]) + 0.25,
            1.55,
          ],
          0.062
        ),
        "#e8eef8",
        felt,
        { at: [0, 0, -0.05] }
      );
    b.solid.add(block(long, deep * 1.4, DEPTH - 0.1, 0.05), "#e8eef8", felt, {
      at: [put(long / 2, 0.16)[0], put(long / 2, 0.16)[1], -0.4],
      turn: [0, 0, a],
    });
  }
  // The gable over the top rooms: boards, and the lath behind the saw cut.
  const g = new Craft();
  for (let x = 1.7; x < 16.6; x += 0.3) {
    const t = 1 - Math.abs(x - 9.1) / 7.8;
    const h = 8.2 + Math.sqrt(Math.max(0, t)) * 1.16 - 8.16;
    g.add(
      block(0.285, h, 0.05, 0.01),
      roll() > 0.5 ? "#6d4a34" : "#5e3e2c",
      bare,
      { at: [x + 0.13, 8.17, FRONT - 0.09] }
    );
  }
  b.solid.take(g);
  // Little triangles under the eaves.
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i += 1) {
      const x = s < 0 ? -0.35 + i * 0.3 : 18.55 - i * 0.3;
      const h = Math.max(
        0.05,
        Math.min(2.55, i < 3 ? 0.05 + i * 0.35 : 0.8 + (i - 2) * 0.52)
      );
      b.solid.add(
        block(0.285, h, 0.05, 0.01),
        roll() > 0.5 ? "#6d4a34" : "#5e3e2c",
        bare,
        { at: [x, 5.6, FRONT - 0.09] }
      );
    }
  // A chimney, and its hat of snow.
  const c = new Craft();
  for (let j = 0; j < 10; j += 1)
    for (let i = 0; i < 3; i += 1)
      c.add(
        block(0.27, 0.115, 0.62, 0.015),
        roll() > 0.5 ? "#7a3c30" : "#8d4a38",
        clay,
        { at: [(i - 1) * 0.28 + (j % 2 ? 0.05 : -0.05), j * 0.125, 0] }
      );
  c.add(block(1.05, 0.1, 0.8, 0.02), "#6a3330", clay, { at: [0, 1.24, 0] });
  for (const x of [-0.25, 0.25])
    c.add(
      turned(
        [
          [0.12, 0],
          [0.1, 0.1],
          [0.095, 0.32],
          [0.12, 0.36],
          [0.07, 0.36],
        ],
        14
      ),
      "#a85a3c",
      clay,
      { at: [x, 1.32, 0] }
    );
  c.add(
    sculpt(
      egg(0, 0, 0, 0.5, 0.09, 0.42),
      [-0.55, -0.1, -0.5, 0.55, 0.15, 0.5],
      0.045
    ),
    "#e8eef8",
    felt,
    { at: [0, 1.35, 0] }
  );
  b.solid.take(c, { at: CHIMNEY });
}

function stair(b: Bench, l: Link, color: string, runner: string | null): void {
  const v = { x: 0, y: 0, z: 0 };
  const y0 = floorY(l.a.f);
  const way = Math.sign(l.b.x - l.a.x);
  const steps = l.kind === "steps" ? 9 : 12;
  const at = (i: number) => {
    const k = 0.1 + (i / steps) * 0.8;
    linkPoint(l, k, v);
    return [v.x, y0 + (i / steps) * STOREY] as const;
  };
  const wide = l.kind === "steps" ? 0.52 : 0.84;
  const z = -0.99;
  for (let i = 1; i <= steps; i += 1) {
    const [x, y] = at(i);
    const [px, py] = at(i - 1);
    b.solid.add(
      block(Math.abs(x - px) + 0.05, 0.045, wide, 0.014),
      color,
      wood,
      { at: [(x + px) / 2, y - 0.05, z] }
    );
    if (l.kind !== "steps")
      b.solid.add(block(0.03, y - py - 0.02, wide - 0.04, 0.006), TRIM, paint, {
        at: [px + way * 0.012, py - 0.01, z],
      });
    if (runner)
      b.solid.add(
        block(Math.abs(x - px) + 0.058, 0.014, wide * 0.56, 0.006),
        runner,
        felt,
        { at: [(x + px) / 2, y - 0.008, z] }
      );
  }
  const [xa, ya] = at(0);
  const [xb, yb] = at(steps);
  for (const s of [-1, 1]) {
    const zz = z + (s * wide) / 2;
    b.solid.add(
      tube(
        [
          [xa, ya + 0.02, zz],
          [xb, yb - 0.02, zz],
        ],
        l.kind === "steps" ? 0.035 : 0.05,
        2,
        8
      ),
      color,
      wood
    );
  }
  if (l.kind === "steps") return;
  // Spindles and a rail on your side of it.
  const zz = z + wide / 2 - 0.03;
  for (let i = 1; i <= steps; i += 1) {
    const [x, y] = at(i - 0.5);
    b.solid.add(rod(0.013, 0.013, 0.56, 6), TRIM, paint, { at: [x, y, zz] });
  }
  b.solid.add(
    tube(
      [
        [xa - way * 0.02, ya + 0.66, zz],
        [xb, yb + 0.56, zz],
      ],
      0.027,
      4,
      8
    ),
    color,
    wood
  );
  b.solid.add(
    curvy(
      [
        [0.04, 0],
        [0.045, 0.3],
        [0.035, 0.66],
        [0.055, 0.7],
        [0.05, 0.78],
        [0.01, 0.82],
      ],
      16,
      12
    ),
    color,
    wood,
    { at: [xa - way * 0.08, ya, zz] }
  );
}

/** A rail along the hole a stair comes up through. */
function rails(b: Bench, house: House): void {
  for (const f of [1, 2])
    for (const [x0, x1] of holesIn(house, f)) {
      if (x1 - x0 < 0.5) continue;
      const y = floorY(f);
      const isSlide = f === 1 && Math.abs(x0 - 12.05) < 0.05;
      if (isSlide) continue;
      const end = x1 - 0.34;
      for (let x = x0; x <= end; x += 0.13)
        b.solid.add(rod(0.013, 0.013, 0.66, 6), TRIM, paint, {
          at: [x, y, LIP + 0.04],
        });
      b.solid.add(block(end - x0 + 0.1, 0.045, 0.06, 0.018), "#6e3b24", wood, {
        at: [(x0 + end) / 2, y + 0.66, LIP + 0.04],
      });
      for (const x of [x0 - 0.03, end + 0.02])
        b.solid.add(
          curvy(
            [
              [0.035, 0],
              [0.04, 0.3],
              [0.03, 0.66],
              [0.05, 0.72],
              [0.045, 0.8],
              [0.01, 0.84],
            ],
            14,
            10
          ),
          "#6e3b24",
          wood,
          { at: [x, y, LIP + 0.04] }
        );
    }
}

function slide(b: Bench, l: Link): void {
  const v = { x: 0, y: 0, z: 0 };
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= 16; i += 1) {
    linkPoint(l, 0.08 + (i / 16) * 0.84, v);
    pts.push([v.x, v.y, -0.98]);
  }
  for (let i = 1; i < pts.length; i += 1) {
    const [p, q] = [pts[i - 1], pts[i]];
    const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
    b.solid.add(
      block(Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.03, 0.03, 0.62, 0.006),
      "#e3a92f",
      { ...paint, rough: 0.22 },
      {
        at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.03, -0.98],
        turn: [0, 0, a],
      }
    );
  }
  for (const s of [-1, 1])
    b.solid.add(
      tube(
        pts.map(([x, y]) => [x, y + 0.08, -0.98 + s * 0.33] as const),
        0.05,
        26,
        8
      ),
      "#c23b30",
      { ...paint, rough: 0.25 }
    );
  for (const i of [6, 11])
    for (const s of [-1, 1])
      b.solid.add(rod(0.025, 0.025, pts[i][1], 7), "#c23b30", paint, {
        at: [pts[i][0], 0, -0.98 + s * 0.3],
      });
}

function frame(
  b: Bench,
  x: number,
  y: number,
  w: number,
  h: number,
  scene: "hill" | "cat" | "ship" | "oval" | "leaf",
  gold = "#c39a4a",
  tilt = 0
): void {
  const c = new Craft();
  if (scene === "oval") {
    c.add(ring(1, 0.1), gold, brass, { size: [w / 2, h / 2, 0.3] });
    c.add(ball(1, 20), "#d9ccb0", paper, { size: [w / 2, h / 2, 0.012] });
    c.add(
      sculpt(
        melt(
          0.03,
          egg(0, h * 0.09, 0, w * 0.15, h * 0.14, 0.02),
          egg(0, -h * 0.22, 0, w * 0.26, h * 0.16, 0.02)
        ),
        [-w / 2, -h / 2, -0.03, w / 2, h / 2, 0.03],
        0.02
      ),
      "#5c4038",
      felt,
      { at: [0, 0, 0.01] }
    );
  } else {
    for (const s of [-1, 1]) {
      c.add(
        block(w + 0.05, 0.05, 0.045, 0.014),
        gold,
        scene === "ship" ? wood : brass,
        { at: [0, (s * h) / 2 - 0.025, 0] }
      );
      c.add(
        block(0.05, h, 0.045, 0.014),
        gold,
        scene === "ship" ? wood : brass,
        { at: [(s * w) / 2, -h / 2, 0] }
      );
    }
    const sky = {
      hill: "#a9c0b8",
      cat: "#7a3c40",
      ship: "#6f93a8",
      leaf: "#e9dcc0",
    }[scene];
    c.add(block(w, h, 0.012, 0.002), sky, paper, { at: [0, -h / 2, 0] });
    if (scene === "hill") {
      c.add(
        sculpt(
          egg(-w * 0.1, -h * 0.5, 0, w * 0.42, h * 0.42, 0.02),
          [-w / 2, -h / 2, 0, w / 2, h / 2, 0.03],
          0.02
        ),
        "#5d7f56",
        felt
      );
      c.add(
        sculpt(
          egg(w * 0.28, -h * 0.5, 0, w * 0.3, h * 0.55, 0.014),
          [-w / 2, -h / 2, 0, w / 2, h / 2, 0.03],
          0.02
        ),
        "#47694e",
        felt
      );
      c.add(ball(h * 0.11, 10), "#f0d48a", felt, {
        at: [-w * 0.24, h * 0.24, 0.006],
        size: [1, 1, 0.2],
      });
    } else if (scene === "cat") {
      c.add(
        sculpt(
          melt(
            0.04,
            egg(0, -h * 0.25, 0, w * 0.2, h * 0.26, 0.03),
            egg(0, h * 0.1, 0, w * 0.17, h * 0.14, 0.03),
            limb(-w * 0.12, h * 0.16, 0, 0.03, -w * 0.13, h * 0.3, 0, 0.008),
            limb(w * 0.12, h * 0.16, 0, 0.03, w * 0.13, h * 0.3, 0, 0.008)
          ),
          [-w / 2, -h / 2, 0, w / 2, h / 2, 0.04],
          0.016
        ),
        "#e0d4c0",
        felt
      );
    } else if (scene === "ship") {
      c.add(block(w * 0.98, h * 0.3, 0.02, 0.004), "#2f5a70", felt, {
        at: [0, -h / 2 + 0.01, 0.002],
      });
      c.add(
        sculpt(
          egg(0, -h * 0.13, 0, w * 0.26, h * 0.11, 0.03),
          [-w / 2, -h / 2, 0, w / 2, -h * 0.12, 0.04],
          0.016
        ),
        "#8a4a2c",
        wood
      );
      c.add(block(w * 0.28, h * 0.38, 0.016, 0.004), "#f0e6cc", cloth, {
        at: [0, -h * 0.08, 0.008],
      });
    } else {
      c.add(
        tube(
          [
            [0, -h * 0.35, 0.01],
            [0.01, 0, 0.012],
            [0, h * 0.33, 0.01],
          ],
          0.006,
          6,
          5
        ),
        "#4d7048",
        felt
      );
      for (let i = 0; i < 6; i += 1)
        c.add(ball(0.05, 8), "#5d8a58", felt, {
          at: [(i % 2 ? 1 : -1) * 0.055, -h * 0.28 + i * h * 0.1, 0.01],
          size: [1, 0.45, 0.15],
          turn: [0, 0, (i % 2 ? 1 : -1) * 0.6],
        });
    }
  }
  b.solid.take(c, { at: [x, y, BACK + 0.04], turn: [0, 0, tilt] });
}

function table(
  b: Bench,
  x0: number,
  x1: number,
  y: number,
  top: number,
  color: string,
  deep = 0.66
): void {
  const w = x1 - x0;
  const mid = (x0 + x1) / 2;
  b.solid.add(block(w + 0.06, 0.055, deep, 0.018), color, wood, {
    at: [mid, y + top - 0.055, Z_WALL],
  });
  b.solid.add(block(w - 0.06, 0.12, deep - 0.1, 0.01), color, wood, {
    at: [mid, y + top - 0.17, Z_WALL],
  });
  for (const s of [-1, 1])
    for (const z of [-1, 1])
      b.solid.add(
        curvy(
          [
            [0.02, 0],
            [0.028, 0.06],
            [0.024, 0.2],
            [0.04, top * 0.55],
            [0.03, top * 0.62],
            [0.038, top - 0.16],
          ],
          12,
          10
        ),
        color,
        wood,
        { at: [mid + s * (w / 2 - 0.05), y, Z_WALL + z * (deep / 2 - 0.08)] }
      );
}

function drawers(
  b: Bench,
  x0: number,
  x1: number,
  y: number,
  top: number,
  color: string,
  rows: number
): void {
  const w = x1 - x0;
  const mid = (x0 + x1) / 2;
  b.solid.add(block(w, top - 0.1, 0.6, 0.012), color, wood, {
    at: [mid, y + 0.06, Z_WALL - 0.02],
  });
  b.solid.add(block(w + 0.06, 0.045, 0.66, 0.016), color, wood, {
    at: [mid, y + top - 0.045, Z_WALL],
  });
  for (let i = 0; i < rows; i += 1) {
    const h = (top - 0.18) / rows;
    b.solid.add(block(w - 0.08, h - 0.03, 0.02, 0.008), color, wood, {
      at: [mid, y + 0.1 + i * h, Z_WALL + 0.285],
    });
    for (const s of w > 0.8 ? [-1, 1] : [0])
      b.solid.add(ball(0.019, 8), "#cfa14e", brass, {
        at: [mid + s * w * 0.27, y + 0.1 + (i + 0.45) * h, Z_WALL + 0.315],
      });
  }
  for (const s of [-1, 1])
    b.solid.add(ball(0.045, 8), color, wood, {
      at: [mid + s * (w / 2 - 0.06), y + 0.035, Z_WALL + 0.24],
    });
}

function shelf(
  b: Bench,
  x0: number,
  x1: number,
  y: number,
  what: "jars" | "books" | "plates" | "toys",
  seed: number
): void {
  const roll = dice(seed);
  b.solid.add(block(x1 - x0, 0.035, 0.26, 0.01), "#8a5a34", wood, {
    at: [(x0 + x1) / 2, y - 0.035, BACK + 0.14],
  });
  for (const x of [x0 + 0.1, x1 - 0.1])
    b.solid.add(
      tube(
        [
          [x, y - 0.2, BACK + 0.02],
          [x, y - 0.13, BACK + 0.08],
          [x, y - 0.04, BACK + 0.2],
        ],
        0.014,
        6,
        6
      ),
      "#3a2a22",
      iron
    );
  let x = x0 + 0.08;
  while (x < x1 - 0.08) {
    const z = BACK + 0.13;
    if (what === "jars") {
      const r = 0.05 + roll() * 0.025;
      const h = 0.13 + roll() * 0.1;
      const c = [
        "#a8432f",
        "#d9a441",
        "#7c8a4a",
        "#e6dcc4",
        "#5a3550",
        "#b9652f",
      ][Math.floor(roll() * 6)];
      b.solid.add(
        curvy(
          [
            [r * 0.9, 0],
            [r, 0.02],
            [r, h * 0.8],
            [r * 0.7, h],
          ],
          8,
          14
        ),
        c,
        { ...china, rough: 0.12 },
        { at: [x + r, y, z] }
      );
      b.solid.add(rod(r * 0.8, r * 0.82, 0.03, 12), "#e0c9a0", cloth, {
        at: [x + r, y + h * 0.97, z],
      });
      b.solid.add(block(r * 1.1, h * 0.3, 0.004, 0.001), "#f2ead4", paper, {
        at: [x + r, y + h * 0.28, z + r * 0.985],
      });
      x += r * 2 + 0.018 + roll() * 0.04;
    } else if (what === "books") {
      if (roll() > 0.9) {
        x += 0.12;
        continue;
      }
      const w = 0.03 + roll() * 0.035;
      const h = 0.19 + roll() * 0.1;
      const c = [
        "#8e3030",
        "#2f5d55",
        "#b8862f",
        "#3a4f78",
        "#6b3f5c",
        "#a5552f",
        "#d8c9a4",
      ][Math.floor(roll() * 7)];
      b.solid.add(block(w, h, 0.17, 0.007), c, leather, {
        at: [x + w / 2, y, z],
        turn: [0, 0, roll() > 0.85 ? 0.14 : 0],
      });
      b.solid.add(block(w * 1.02, 0.01, 0.172, 0.002), "#d9b25c", brass, {
        at: [x + w / 2, y + h * 0.8, z],
      });
      x += w + 0.003;
    } else if (what === "plates") {
      const r = 0.1 + roll() * 0.03;
      const c = ["#e9e2d0", "#5d87a0", "#d9c9a0"][Math.floor(roll() * 3)];
      b.solid.add(
        turned(
          [
            [0.005, 0],
            [r * 0.6, 0.004],
            [r, 0.024],
            [r * 0.98, 0.03],
            [r * 0.55, 0.012],
            [0.005, 0.012],
          ],
          22
        ),
        c,
        china,
        { at: [x + r, y + r, z - 0.05], turn: [PI / 2 - 0.18, 0, 0] }
      );
      b.solid.add(ring(r * 0.72, 0.005), "#b5502c", china, {
        at: [x + r, y + r, z - 0.028],
        turn: [-0.18, 0, 0],
      });
      x += r * 2 + 0.03;
    } else {
      const k = Math.floor(roll() * 4);
      const c = ["#c4473a", "#e0a94c", "#3f7f88", "#7a4a86", "#5d8a58"][
        Math.floor(roll() * 5)
      ];
      if (k === 0)
        b.solid.add(block(0.11, 0.11, 0.11, 0.014), c, paint, {
          at: [x + 0.06, y, z],
          turn: [0, roll(), 0],
        });
      else if (k === 1)
        b.solid.add(
          ball(0.07, 14),
          c,
          { ...paint, rough: 0.25 },
          { at: [x + 0.07, y + 0.07, z] }
        );
      else if (k === 2)
        b.solid.add(
          turned(
            [
              [0.06, 0],
              [0.002, 0.17],
            ],
            14
          ),
          c,
          paint,
          { at: [x + 0.06, y, z] }
        );
      else {
        b.solid.add(block(0.16, 0.05, 0.08, 0.02), c, paint, {
          at: [x + 0.08, y + 0.025, z],
        });
        b.solid.add(block(0.08, 0.05, 0.07, 0.02), c, paint, {
          at: [x + 0.07, y + 0.07, z],
        });
        for (const s of [-0.05, 0.05])
          b.solid.add(rod(0.025, 0.025, 0.1, 10), "#2a211d", paint, {
            at: [x + 0.08 + s, y + 0.025, z - 0.05],
            turn: [PI / 2, 0, 0],
          });
      }
      x += 0.19 + roll() * 0.06;
    }
  }
}

function rug(
  b: Bench,
  x: number,
  f: number,
  w: number,
  d: number,
  print: PrintName,
  z = 0.35
): void {
  const y = floorY(f);
  b.solid.add(block(w, 0.018, d, 0.008), "#8d6a4a", felt, { at: [x, y, z] });
  b.solid.add(sheet(w - 0.01, d - 0.01, w, d), "#ffffff", felt, {
    at: [x, y + 0.021, z + d / 2],
    turn: [-PI / 2, 0, 0],
    print: printOf(print),
  });
  for (let i = 0; i < d / 0.05; i += 1)
    for (const s of [-1, 1])
      b.solid.add(block(0.06, 0.008, 0.016, 0.003), "#e2cfa0", felt, {
        at: [x + s * (w / 2 + 0.02), y, z - d / 2 + 0.03 + i * 0.05],
      });
}

/** A lamp hanging from the ceiling; its light is the look's. */
export const PENDANTS: Readonly<
  Record<string, { x: number; drop: number; color: string; shade: string }>
> = {
  pantry: { x: 2.05, drop: 0.5, color: "#ffbf78", shade: "#4e7a68" },
  kitchen: { x: 5.3, drop: 0.62, color: "#ffc27a", shade: "#c4473a" },
  hall: { x: 9.85, drop: 0.42, color: "#ffb56a", shade: "#d9a24a" },
  living: { x: 15.3, drop: 0.56, color: "#ffb066", shade: "#d98a4a" },
  bathroom: { x: 2.9, drop: 0.42, color: "#ffe2b4", shade: "#e6eee6" },
  landing: { x: 8.4, drop: 0.46, color: "#ffb876", shade: "#a8567a" },
  bedroom: { x: 15.6, drop: 0.5, color: "#ffae78", shade: "#d98a80" },
  children: { x: 4.9, drop: 0.5, color: "#ffc88a", shade: "#e7c878" },
  attic: { x: 12.5, drop: 0.55, color: "#ffa95c", shade: "#8a8a7a" },
};

function pendants(b: Bench, house: House): void {
  for (const r of house.rooms) {
    const p = PENDANTS[r.id];
    const y = floorY(r.f) + TALL;
    const c = new Craft();
    c.add(rod(0.05, 0.03, 0.03, 12), "#cfa14e", brass, { at: [0, -0.03, 0] });
    c.add(rod(0.007, 0.007, p.drop, 5), "#3a2a22", cloth, {
      at: [0, -p.drop, 0],
    });
    if (r.id === "attic") {
      c.add(rod(0.022, 0.022, 0.06, 8), "#3a2a22", brass, {
        at: [0, -p.drop - 0.03, 0],
      });
      c.add(ball(0.055, 14), "#ffd08a", china, {
        at: [0, -p.drop - 0.07, 0],
        size: [1, 1.25, 1],
        glow: 2.2,
      });
    } else {
      c.add(
        curvy(
          [
            [0.3, -0.2],
            [0.29, -0.17],
            [0.17, -0.06],
            [0.05, 0],
          ],
          10,
          26
        ),
        p.shade,
        r.id === "kitchen" || r.id === "pantry" ? paint : cloth,
        { at: [0, -p.drop + 0.02, 0], glow: 0.3 }
      );
      c.add(ring(0.298, 0.012), p.shade, cloth, {
        at: [0, -p.drop - 0.18, 0],
        turn: [PI / 2, 0, 0],
        glow: 0.5,
      });
      c.add(ball(0.06, 12), "#ffdc9c", china, {
        at: [0, -p.drop - 0.14, 0],
        glow: 2,
      });
      c.add(
        turned(
          [
            [0.29, -0.196],
            [0.17, -0.075],
            [0.05, -0.02],
          ],
          24
        ),
        p.shade,
        cloth,
        { at: [0, -p.drop + 0.005, 0], glow: 0.8 }
      );
    }
    b.solid.take(c, { at: [p.x, y, 0.1] });
  }
}

function kitchen(b: Bench): void {
  // Table with an oilcloth.
  table(b, 4.55, 6, 0, 0.74, "#a8683a");
  b.solid.add(
    block(1.3, 0.008, 0.68, 0.003),
    "#e9e2d0",
    { ...cloth, rough: 0.5 },
    { at: [5.275, 0.738, Z_WALL] }
  );
  // A counter with a curtain under it, a sink and two gas rings.
  b.solid.add(
    block(1.16, 0.06, 0.68, 0.014),
    "#e6dcc4",
    { ...china, rough: 0.3 },
    { at: [6.9, 0.84, Z_WALL] }
  );
  for (const x of [6.36, 6.9, 7.44])
    b.solid.add(block(0.06, 0.84, 0.6, 0.01), "#e9dfc2", paint, {
      at: [x, 0, Z_WALL],
    });
  b.soft.add(drape(0.5, 0.74, 5, 0.022), "#b5502c", cloth, {
    at: [6.63, 0.07, Z_WALL + 0.27],
  });
  b.soft.add(drape(0.5, 0.74, 5, 0.022), "#b5502c", cloth, {
    at: [7.17, 0.07, Z_WALL + 0.27],
  });
  b.solid.add(rod(0.01, 0.01, 1.08, 6), "#cfa14e", brass, {
    at: [7.44, 0.81, Z_WALL + 0.28],
    turn: [0, 0, PI / 2],
  });
  b.solid.add(block(0.5, 0.03, 0.44, 0.01), "#2d2928", iron, {
    at: [6.63, 0.9, Z_WALL],
  });
  for (const a of [0, 1, 2, 3])
    b.solid.add(block(0.2, 0.014, 0.018, 0.004), "#1d1a1a", iron, {
      at: [6.63, 0.95, Z_WALL],
      turn: [0, (a * PI) / 4, 0],
    });
  shelf(b, 4.5, 6.05, 1.78, "plates", 31);
  shelf(b, 6.35, 7.55, 1.86, "jars", 32);
  // Pans on hooks.
  b.solid.add(block(1.1, 0.04, 0.03, 0.01), "#8a5a34", wood, {
    at: [6.95, 1.55, BACK + 0.07],
  });
  for (const [x, r, c] of [
    [6.6, 0.12, "#b8713a"],
    [6.92, 0.1, "#b8713a"],
    [7.2, 0.085, "#8f9296"],
  ] as const) {
    b.solid.add(rod(r * 0.9, r, 0.07, 20), c, brass, {
      at: [x, 1.24, BACK + 0.08],
      turn: [PI / 2, 0, 0],
    });
    b.solid.add(block(0.024, 0.2, 0.014, 0.005), c, brass, {
      at: [x, 1.3 + r * 0.6, BACK + 0.09],
    });
  }
  frame(b, 3.72, 1.62, 0.34, 0.46, "leaf", "#8a5a34");
  rug(b, 5.2, 0, 1.9, 0.8, "rugBlue", 0.5);
  // The dog's basket.
  const c = new Craft();
  c.add(
    turned(
      [
        [0.28, 0],
        [0.33, 0.13],
      ],
      26
    ),
    "#8d6434",
    bare
  );
  for (let j = 0; j < 4; j += 1)
    c.add(ring(0.3 + j * 0.013, 0.026), j % 2 ? "#b98a55" : "#a5743f", bare, {
      at: [0, 0.025 + j * 0.04, 0],
      turn: [PI / 2, 0, 0],
    });
  c.add(
    sculpt(
      egg(0, 0, 0, 0.27, 0.07, 0.27),
      [-0.3, -0.1, -0.3, 0.3, 0.1, 0.3],
      0.03
    ),
    "#6a7fa0",
    felt,
    { at: [0, 0.07, 0] }
  );
  b.solid.take(c, { at: [6.7, 0, -0.38], size: [1, 1, 0.8] });
}

function pantry(b: Bench): void {
  table(b, 1.75, 2.45, 0, 0.62, "#9a6238", 0.56);
  shelf(b, 0.15, 1.5, 1.05, "jars", 41);
  shelf(b, 1.95, 3.05, 1.72, "jars", 42);
  shelf(b, 1.95, 3.05, 1.3, "jars", 43);
  // Sacks slumped on the floor, one of them leaking flour.
  for (const [x, z, s, c] of [
    [2.72, -1.1, 1, "#cbb48a"],
    [3, -0.85, 0.8, "#bfa478"],
  ] as const)
    b.solid.add(
      sculpt(
        melt(
          0.08,
          egg(0, 0.2, 0, 0.21, 0.24, 0.18),
          egg(0.03, 0.5, 0, 0.1, 0.06, 0.09)
        ),
        [-0.27, -0.02, -0.24, 0.27, 0.6, 0.24],
        0.032
      ),
      c,
      cloth,
      { at: [x, 0, z], size: s }
    );
  b.solid.add(
    tube(
      [
        [2.66, 0.45, -1.1],
        [2.75, 0.47, -0.99],
        [2.84, 0.45, -1.1],
      ],
      0.014,
      8,
      6
    ),
    "#8a5a34",
    felt
  );
  // Strings of onions.
  for (const x of [1.72, 3.08]) {
    b.solid.add(rod(0.006, 0.006, 0.9, 5), "#d8c8a8", felt, {
      at: [x, 1.55, BACK + 0.12],
    });
    for (let i = 0; i < 6; i += 1)
      b.solid.add(
        curvy(
          [
            [0.01, -0.05],
            [0.055, -0.03],
            [0.052, 0.02],
            [0.012, 0.055],
            [0.006, 0.09],
          ],
          10,
          12
        ),
        i % 2 ? "#c98a4a" : "#a8482f",
        china,
        {
          at: [x + (i % 2 ? 0.045 : -0.045), 1.5 + i * 0.1, BACK + 0.14],
          turn: [0, 0, i % 2 ? -0.5 : 0.5],
        }
      );
  }
}

/** A coat on a peg, its hem at y 0. */
function buildCoat(color: string, h: number, trim: string): Craft {
  const c = new Craft();
  c.add(
    sculpt(
      (px, py, pz) => {
        const t = Math.max(0, 1 - py / h);
        const w = 0.07 + Math.pow(t, 0.6) * 0.1;
        const fold = Math.sin(px * 46) * 0.018 * t;
        return (
          Math.max(Math.hypot(px / 1.15, pz * 1.3 + fold) - w, -py, py - h) *
          0.7
        );
      },
      [-0.24, -0.02, -0.18, 0.24, h + 0.02, 0.18],
      0.028
    ),
    color,
    felt
  );
  for (const s of [-1, 1])
    c.add(
      tube(
        [
          [s * 0.08, h - 0.05, 0.02],
          [s * 0.15, h * 0.75, 0.05],
          [s * 0.16, h * 0.42, 0.06],
        ],
        [0.05, 0.055, 0.05],
        8,
        9
      ),
      color,
      felt
    );
  for (let i = 0; i < 3; i += 1)
    c.add(ball(0.017, 8), trim, brass, { at: [0, h * (0.3 + i * 0.2), 0.14] });
  return c;
}

function hall(b: Bench): void {
  // Coats on pegs: someone could stand behind them.
  b.solid.add(block(0.72, 0.1, 0.05, 0.014), "#6e3b24", wood, {
    at: [11.99, 1.66, BACK + 0.06],
  });
  const coat = (x: number, color: string, high: number, trim: string) => {
    b.solid.take(buildCoat(color, high, trim), {
      at: [x, 1.66 - high, BACK + 0.2],
    });
    b.solid.add(ball(0.026, 8), "#cfa14e", brass, {
      at: [x, 1.7, BACK + 0.13],
    });
  };
  coat(11.77, "#3f5d4a", 1.12, "#cfa14e");
  coat(12.2, "#4b3a5c", 1.2, "#cfa14e");
  b.solid.add(block(0.62, 0.022, 0.42, 0.008), "#7a5a3a", felt, {
    at: [11.5, 0, 0.5],
  });
  // The cupboard under the stairs has lost its door and got a curtain.
  b.solid.add(block(0.72, 0.03, 0.03, 0.01), "#cfa14e", brass, {
    at: [10.9, 1.5, -0.56],
  });
  // Front door, bolted for the night.
  const d = new Craft();
  d.add(block(0.86, 1.96, 0.06, 0.012), "#2f5a55", paint);
  for (const [x, y, w, h] of [
    [-0.19, 0.2, 0.26, 0.5],
    [0.19, 0.2, 0.26, 0.5],
    [-0.19, 0.86, 0.26, 0.5],
    [0.19, 0.86, 0.26, 0.5],
  ])
    d.add(block(w, h, 0.03, 0.014), "#376962", paint, { at: [x, y, 0.03] });
  d.add(ball(0.035, 10), "#cfa14e", brass, { at: [0.33, 0.95, 0.07] });
  d.add(ring(0.055, 0.012), "#cfa14e", brass, { at: [0, 1.5, 0.05] });
  for (const s of [-1, 1])
    d.add(block(0.09, 2.06, 0.1, 0.02), TRIM, paint, { at: [s * 0.49, 0, 0] });
  d.add(block(1.12, 0.1, 0.13, 0.02), TRIM, paint, { at: [0, 1.99, 0] });
  // A wreath.
  const roll = dice(77);
  for (let i = 0; i < 30; i += 1) {
    const a = (i / 30) * PI * 2;
    d.add(ball(0.05, 7), roll() > 0.5 ? "#3c6b47" : "#4d8055", felt, {
      at: [Math.sin(a) * 0.17, 1.5 + Math.cos(a) * 0.17, 0.07],
      size: [1, 0.6, 0.6],
      turn: [0, 0, -a + roll()],
    });
    if (i % 5 === 0)
      d.add(ball(0.02, 7), "#c4373a", china, {
        at: [Math.sin(a) * 0.17, 1.5 + Math.cos(a) * 0.17, 0.115],
      });
  }
  b.solid.take(d, { at: [9.12, 0, BACK + 0.05], size: [0.86, 0.94, 1] });
  rug(b, 9.95, 0, 2.1, 0.78, "rugRed", 0.5);
}

function living(b: Bench): void {
  // The sofa, seen from the front: someone could be behind it.
  const green = "#3f6f68";
  const s = new Craft();
  s.add(
    sculpt(
      (x, y, z) =>
        Math.max(
          Math.hypot(
            Math.max(0, Math.abs(x) - 0.5) / 1.2,
            Math.max(0, y - 0.62),
            Math.max(0, Math.abs(z) - 0.06)
          ) - 0.16,
          0.08 - y
        ) +
        0.012 * Math.exp(-(((x * 6) % 1) ** 2) * 20),
      [-0.9, 0, -0.3, 0.9, 0.86, 0.3],
      0.04
    ),
    green,
    felt,
    { at: [0, 0.04, -0.28] }
  );
  for (const x of [-0.33, 0.33])
    s.add(
      sculpt(
        (px, py, pz) =>
          Math.hypot(
            Math.max(0, Math.abs(px) - 0.25),
            Math.max(0, Math.abs(py) - 0.05),
            Math.max(0, Math.abs(pz) - 0.19)
          ) - 0.06,
        [-0.35, -0.14, -0.3, 0.35, 0.14, 0.3],
        0.035
      ),
      "#4a7e76",
      felt,
      { at: [x, 0.39, 0.02] }
    );
  s.add(block(1.5, 0.22, 0.6, 0.03), green, felt, { at: [0, 0.1, 0] });
  for (const x of [-1, 1]) {
    s.add(
      sculpt(
        melt(
          0.05,
          limb(0, 0.56, -0.26, 0.13, 0, 0.56, 0.24, 0.13),
          egg(0, 0.28, 0, 0.1, 0.3, 0.3)
        ),
        [-0.16, 0, -0.44, 0.16, 0.72, 0.42],
        0.035
      ),
      green,
      felt,
      { at: [x * 0.78, 0, 0] }
    );
    s.add(ball(0.05, 10), "#4a2c1e", wood, { at: [x * 0.74, 0.04, 0.24] });
  }
  // A crochet throw over the back.
  s.add(block(0.5, 0.4, 0.05, 0.02), "#e0a94c", knit, {
    at: [0.42, 0.47, -0.1],
    turn: [-0.1, 0, 0.04],
  });
  for (const [i, c] of ["#c4473a", "#ecdcba", "#3f7f88"].entries())
    s.add(block(0.51, 0.06, 0.055, 0.02), c, knit, {
      at: [0.42 - i * 0.004, 0.52 + i * 0.1, -0.1 - i * 0.01],
      turn: [-0.1, 0, 0.04],
    });
  b.solid.take(s, { at: [15.9, 0, Z_WALL + 0.04] });
  // A round side table with a cloth.
  b.solid.add(
    curvy(
      [
        [0.27, 0.12],
        [0.255, 0.2],
        [0.27, 0.6],
        [0.285, 0.655],
        [0.27, 0.665],
        [0.005, 0.666],
      ],
      16,
      30
    ),
    "#8a3550",
    cloth,
    { at: [17.07, 0, Z_WALL] }
  );
  for (let i = 0; i < 20; i += 1) {
    const a = (i / 20) * PI * 2;
    b.solid.add(ball(0.022, 6), "#e5bd68", felt, {
      at: [17.07 + Math.sin(a) * 0.268, 0.11, Z_WALL + Math.cos(a) * 0.268],
    });
  }
  // The bookcase that is not only a bookcase.
  for (const x of [17.5, 18.1])
    b.solid.add(block(0.05, 2.14, 0.34, 0.01), "#6e3b24", wood, {
      at: [x, 0, BACK + 0.18],
    });
  b.solid.add(block(0.74, 0.08, 0.4, 0.02), "#6e3b24", wood, {
    at: [17.8, 2.12, BACK + 0.2],
  });
  for (const [i, y] of [0.06, 0.48, 0.88, 1.28, 1.68].entries())
    shelf(b, 17.52, 18.08, y, i === 2 ? "toys" : "books", 60 + i);
  frame(b, 15.2, 1.72, 0.62, 0.46, "hill");
  frame(b, 15.95, 1.86, 0.34, 0.42, "oval");
  frame(b, 16.55, 1.66, 0.46, 0.54, "cat", "#c39a4a", 0.05);
  frame(b, 13.0, 1.02, 0.3, 0.38, "oval");
  rug(b, 15.6, 0, 3, 1.05, "rugRed", 0.42);
}

function bathroom(b: Bench): void {
  const y = floorY(1);
  // Washstand with a jug.
  table(b, 0.25, 0.95, y, 0.8, "#e9e0cc", 0.5);
  b.solid.add(ring(0.23, 0.022), "#cfa14e", brass, {
    at: [0.6, y + 1.55, BACK + 0.05],
  });
  b.solid.add(
    ball(0.225, 22),
    "#b9cfd0",
    { ...brass, rough: 0.08 },
    { at: [0.6, y + 1.55, BACK + 0.045], size: [1, 1, 0.05] }
  );
  // The bath on its feet.
  const t = new Craft();
  t.add(
    sculpt(
      (px, py, pz) => {
        const o =
          Math.hypot(Math.max(0, Math.abs(px) - 0.34), pz * 1.02) -
          0.26 -
          py * 0.1;
        const i =
          Math.hypot(Math.max(0, Math.abs(px) - 0.34), pz * 1.02) -
          0.21 -
          py * 0.1;
        return Math.max(o, 0.13 - py, py - 0.58, -Math.max(i, 0.2 - py)) * 0.9;
      },
      [-0.72, 0.08, -0.4, 0.72, 0.64, 0.4],
      0.032
    ),
    "#eef0ea",
    china
  );
  t.add(
    tube(
      [
        [-0.6, 0.58, 0.18],
        [0, 0.58, 0.322],
        [0.6, 0.58, 0.18],
      ],
      0.026,
      16,
      8
    ),
    "#eef0ea",
    china
  );
  for (const s of [-1, 1])
    t.add(ball(0.06, 9), "#cfa14e", brass, {
      at: [s * 0.42, 0.07, 0.2],
      size: [0.8, 1.3, 0.9],
    });
  t.add(
    tube(
      [
        [0.62, 0.5, -0.1],
        [0.66, 0.8, -0.1],
        [0.56, 0.85, -0.05],
        [0.5, 0.76, -0.02],
      ],
      0.022,
      12,
      8
    ),
    "#cfa14e",
    brass
  );
  b.solid.take(t, { at: [3.35, y, Z_WALL + 0.02] });
  b.solid.add(
    tube(
      [
        [2.68, y + 1.95, -0.66],
        [4.02, y + 1.95, -0.66],
      ],
      0.014,
      2,
      7
    ),
    "#cfa14e",
    brass
  );
  frame(b, 1.62, y + 1.75, 0.42, 0.34, "ship", "#8a5a34");
  rug(b, 3.25, 1, 1.0, 0.55, "rugBlue", 0.35);
  // A towel on a rail.
  b.solid.add(
    tube(
      [
        [1.3, y + 1.2, BACK + 0.1],
        [1.95, y + 1.2, BACK + 0.1],
      ],
      0.012,
      2,
      6
    ),
    "#cfa14e",
    brass
  );
  b.solid.add(block(0.4, 0.5, 0.04, 0.018), "#d9694a", cloth, {
    at: [1.6, y + 0.74, BACK + 0.11],
  });
}

function landing(b: Bench): void {
  const y = floorY(1);
  drawers(b, 8.5, 9.5, y, 0.76, "#8a4a2c", 3);
  b.solid.add(
    tube(
      [
        [4.62, y + 2.06, -1.14],
        [5.5, y + 2.06, -1.14],
      ],
      0.018,
      2,
      8
    ),
    "#cfa14e",
    brass
  );
  for (const x of [4.6, 5.52])
    b.solid.add(ball(0.035, 10), "#cfa14e", brass, {
      at: [x, y + 2.06, -1.14],
    });
  frame(b, 8.5, y + 1.72, 0.42, 0.54, "oval");
  frame(b, 9.05, y + 1.86, 0.5, 0.36, "ship");
  frame(b, 9.6, y + 1.68, 0.36, 0.46, "cat");
  frame(b, 11.7, y + 1.7, 0.4, 0.5, "hill", "#8a5a34");
  frame(b, 5.95, y + 1.72, 0.3, 0.4, "leaf");
  // A long runner all the way.
  for (let i = 0; i < 5; i += 1)
    b.solid.add(sheet(0.62, 1.66, 0.62, 1.6), "#ffffff", felt, {
      at: [5.2 + i * 1.66, y + 0.012, 0.5],
      turn: [-PI / 2, 0, PI / 2],
      print: printOf("runner"),
    });
  // Wall lamps.
  for (const x of [7.95, 12.55]) {
    b.solid.add(
      tube(
        [
          [x, y + 1.5, BACK + 0.02],
          [x, y + 1.46, BACK + 0.14],
          [x, y + 1.56, BACK + 0.16],
        ],
        0.014,
        8,
        6
      ),
      "#cfa14e",
      brass
    );
    b.solid.add(
      turned(
        [
          [0.1, 0],
          [0.06, 0.15],
        ],
        18
      ),
      "#f0b070",
      cloth,
      { at: [x, y + 1.56, BACK + 0.16], glow: 1.1 }
    );
  }
}

function bed(
  b: Bench,
  x0: number,
  x1: number,
  f: number,
  top: number,
  wood0: string,
  flip: number
): void {
  const y = floorY(f);
  const w = x1 - x0;
  const mid = (x0 + x1) / 2;
  const c = new Craft();
  const head = (x: number, h: number) => {
    for (const z of [-0.3, 0.3]) {
      c.add(
        curvy(
          [
            [0.03, 0],
            [0.04, 0.2],
            [0.033, h],
            [0.055, h + 0.05],
            [0.01, h + 0.1],
          ],
          14,
          10
        ),
        wood0,
        wood,
        { at: [x, 0, z] }
      );
    }
    c.add(block(0.045, h * 0.55, 0.6, 0.015), wood0, wood, {
      at: [x, h * 0.45, 0],
    });
  };
  head((-flip * w) / 2, top + 0.52);
  head((flip * w) / 2, top + 0.16);
  c.add(block(w, 0.2, 0.62, 0.02), wood0, wood, { at: [0, 0.16, 0] });
  c.add(block(w - 0.06, 0.2, 0.62, 0.06), "#f0e8d8", cloth, {
    at: [0, top - 0.24, 0],
  });
  b.solid.take(c, { at: [mid, y, Z_WALL] });
  b.soft.take(quilt(w * 0.72), {
    at: [mid + flip * 0.2, y + top + 0.045, Z_WALL],
  });
  b.solid.add(
    sculpt(
      (px, py, pz) =>
        Math.hypot(
          Math.max(0, Math.abs(px) - 0.1),
          py * 1.6,
          Math.max(0, Math.abs(pz) - 0.14)
        ) - 0.1,
      [-0.24, -0.1, -0.28, 0.24, 0.1, 0.28],
      0.03
    ),
    "#f6efe0",
    cloth,
    {
      at: [mid - flip * (w / 2 - 0.3), y + top + 0.0, Z_WALL],
      turn: [0, 0, flip * 0.25],
    }
  );
}

function bedroom(b: Bench): void {
  const y = floorY(1);
  drawers(b, 14.7, 15.45, y, 0.74, "#a8683a", 2);
  bed(b, 15.75, 17.5, 1, 0.62, "#8a4a2c", -1);
  frame(b, 15.1, y + 1.72, 0.44, 0.56, "oval");
  frame(b, 16.35, y + 1.78, 0.62, 0.44, "hill");
  frame(b, 17.15, y + 1.72, 0.34, 0.44, "leaf", "#8a5a34");
  rug(b, 16, 1, 1.9, 0.85, "rugBlue", 0.45);
  // Slippers, side by side.
  for (const x of [15.02, 15.2])
    b.solid.add(
      sculpt(
        melt(
          0.04,
          egg(0, 0.03, 0, 0.05, 0.03, 0.11),
          egg(0, 0.055, 0.045, 0.052, 0.04, 0.06)
        ),
        [-0.08, 0, -0.14, 0.08, 0.12, 0.14],
        0.02
      ),
      "#a33850",
      felt,
      { at: [x, y, -0.45] }
    );
}

function children(b: Bench): void {
  const y = floorY(2);
  bed(b, 2.7, 4.3, 2, 0.56, "#4f86a0", 1);
  table(b, 4.9, 5.9, y, 0.7, "#c98f54", 0.6);
  shelf(b, 4.75, 5.95, y + 1.5, "toys", 71);
  shelf(b, 2.1, 3.0, y + 1.82, "books", 72);
  // Bunting.
  const colors = ["#c4473a", "#e0a94c", "#3f7f88", "#ecdcba", "#7a4a86"];
  for (let i = 0; i < 13; i += 1) {
    const t = i / 12;
    const x = 1.9 + t * 6.9;
    const dip = Math.sin(t * PI * 2.999) ** 2 * 0.2;
    b.soft.add(
      turned(
        [
          [0.001, 0],
          [0.085, 0.17],
        ],
        3
      ),
      colors[i % 5],
      cloth,
      { at: [x, y + 2.15 - dip, BACK + 0.1], size: [1, 1, 0.1] }
    );
  }
  for (let j = 0; j < 3; j += 1)
    b.solid.add(
      tube(
        [0, 0.25, 0.5, 0.75, 1].map(
          (k) =>
            [
              1.75 + (j + k) * 2.4,
              y + 2.33 - Math.sin(k * PI) * 0.2,
              BACK + 0.1,
            ] as const
        ),
        0.007,
        12,
        5
      ),
      "#e9dcc0",
      felt
    );
  frame(b, 7.6, y + 1.3, 0.5, 0.4, "ship", "#c98f54");
  // Blocks, left out.
  for (const [x, z, c, a] of [
    [8.35, -0.9, "#c4473a", 0.3],
    [8.55, -0.8, "#3f7f88", -0.4],
    [8.44, -0.86, "#e0a94c", 0.1],
  ] as const)
    b.solid.add(block(0.15, 0.15, 0.15, 0.016), c, paint, {
      at: [x, y + (c === "#e0a94c" ? 0.15 : 0), z],
      turn: [0, a, 0],
    });
  rug(b, 4.3, 2, 2.1, 0.95, "rugBlue", 0.42);
}

function attic(b: Bench): void {
  const y = floorY(2);
  // Rafters.
  for (const x of [9.5, 11.4, 13.3, 15.2]) {
    b.solid.add(block(0.15, TALL, 0.12, 0.018), "#5a3c28", bare, {
      at: [x, y, BACK + 0.06],
    });
    b.solid.add(block(0.15, 0.16, DEPTH, 0.018), "#5a3c28", bare, {
      at: [x, y + TALL - 0.16, (BACK + FRONT) / 2],
    });
    for (const s of [-1, 1])
      b.solid.add(
        tube(
          [
            [x, y + TALL - 0.5, BACK + 0.12],
            [x + s * 0.36, y + TALL - 0.1, BACK + 0.12],
          ],
          0.045,
          2,
          6
        ),
        "#5a3c28",
        bare
      );
  }
  table(b, 12, 13, y, 0.7, "#7a5236", 0.6);
  table(b, 15.6, 16.3, y, 0.6, "#8a5a34", 0.52);
  // Old frames leaning, hat boxes, a dress-up rail.
  frame(b, 9.95, y + 0.34, 0.62, 0.66, "hill", "#9a7a3c", 0.05);
  frame(b, 10.3, y + 0.26, 0.44, 0.5, "oval", "#9a7a3c", -0.06);
  const hat = (x: number, h: number, r: number, c: string, up: number) => {
    b.solid.add(rod(r, r, h, 24), c, paper, { at: [x, y + up, -1.12] });
    b.solid.add(rod(r + 0.014, r + 0.014, 0.05, 24), "#ecdcba", paper, {
      at: [x, y + up + h - 0.02, -1.12],
    });
  };
  hat(14.85, 0.24, 0.25, "#a8567a", 0);
  hat(14.88, 0.2, 0.2, "#4f7a80", 0.27);
  hat(14.82, 0.14, 0.15, "#c98a3a", 0.5);
  b.solid.add(
    tube(
      [
        [15.55, y + 1.72, -1.1],
        [16.5, y + 1.72, -1.1],
      ],
      0.016,
      2,
      7
    ),
    "#cfa14e",
    brass
  );
  // A string of little lamps.
  const dots = ["#ffb45a", "#ff8a5a", "#ffd98a", "#8fd0c0"];
  for (let i = 0; i <= 18; i += 1) {
    const t = i / 18;
    const x = 9.4 + t * 6.9;
    b.solid.add(ball(0.027, 8), dots[i % 4], china, {
      at: [x, y + 2.2 - Math.sin(t * PI * 3.9999) ** 2 * 0.17, BACK + 0.2],
      glow: 1.5,
    });
  }
  for (let j = 0; j < 4; j += 1)
    b.solid.add(
      tube(
        [0, 0.25, 0.5, 0.75, 1].map(
          (k) =>
            [
              9.4 + (j + k) * 1.725,
              y + 2.24 - Math.sin(k * PI) * 0.17,
              BACK + 0.19,
            ] as const
        ),
        0.006,
        10,
        5
      ),
      "#2c1e18",
      felt
    );
  // Cobwebs are for houses nobody dusts. Gran dusts.
}

export interface Built {
  solid: Craft;
  soft: Craft;
}

export function buildHouse(house: House): Built {
  const b: Bench = { solid: new Craft(), soft: new Craft() };
  floors(b, house);
  walls(b, house);
  roof(b);
  stair(b, linkOf(house, "main"), "#6e3b24", "#8d2f2a");
  stair(b, linkOf(house, "back"), "#8a5a34", null);
  stair(b, linkOf(house, "up"), "#6e3b24", "#2c4b66");
  stair(b, linkOf(house, "loft"), "#7a5236", null);
  rails(b, house);
  slide(b, linkOf(house, "slide"));
  pendants(b, house);
  pantry(b);
  kitchen(b);
  hall(b);
  living(b);
  bathroom(b);
  landing(b);
  bedroom(b);
  children(b);
  attic(b);
  return b;
}

/* ---- The bits of the house that move ---- */

/** A door, hinged on its left edge along z. */
export function buildDoor(f: number): Craft {
  const c = new Craft();
  const color = ["#4d7a6c", "#a8567a", "#c98f54"][f];
  c.add(block(1.0, 1.96, 0.05, 0.012), color, paint, { at: [0.5, 0, 0] });
  for (const s of [-1, 1]) {
    for (const [x, y, w, h] of [
      [0.5, 0.2, 0.68, 0.66],
      [0.5, 1.06, 0.68, 0.7],
    ])
      c.add(block(w, h, 0.016, 0.006), color, paint, { at: [x, y, s * 0.028] });
    c.add(ball(0.035, 10), "#cfa14e", brass, { at: [0.9, 0.96, s * 0.06] });
  }
  return c;
}

/** The long-case clock: what it says is how long there is. */
export function buildLongClock(): {
  body: Craft;
  hour: Craft;
  minute: Craft;
  bob: Craft;
} {
  const w = "#6a3520";
  const body = new Craft();
  body.add(block(0.56, 0.5, 0.36, 0.02), w, wood);
  body.add(block(0.62, 0.05, 0.4, 0.016), w, wood, { at: [0, 0.48, 0] });
  for (const s of [-1, 1])
    body.add(block(0.09, 0.95, 0.28, 0.014), w, wood, {
      at: [s * 0.165, 0.52, 0],
    });
  body.add(block(0.4, 0.95, 0.04, 0.01), "#2a160e", wood, {
    at: [0, 0.52, -0.12],
  });
  body.add(block(0.58, 0.05, 0.38, 0.016), w, wood, { at: [0, 1.46, 0] });
  body.add(block(0.54, 0.52, 0.34, 0.02), w, wood, { at: [0, 1.5, 0] });
  body.add(
    sculpt(
      (x, y, z) =>
        Math.max(Math.hypot(x, y * 1.5) - 0.3, Math.abs(z) - 0.17, -y),
      [-0.34, -0.03, -0.2, 0.34, 0.26, 0.2],
      0.022
    ),
    w,
    wood,
    { at: [0, 2.01, 0] }
  );
  body.add(ball(0.04, 10), "#cfa14e", brass, {
    at: [0, 2.25, 0.02],
    size: [1, 1.4, 1],
  });
  body.add(
    turned(
      [
        [0.005, 0],
        [0.205, 0],
        [0.205, 0.012],
        [0.005, 0.016],
      ],
      32
    ),
    "#f6ecd0",
    china,
    { at: [0, 1.76, 0.172], turn: [PI / 2, 0, 0], glow: 0.35 }
  );
  body.add(ring(0.208, 0.018), "#cfa14e", brass, { at: [0, 1.76, 0.18] });
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * PI * 2;
    body.add(
      block(0.012, i % 3 ? 0.022 : 0.042, 0.005, 0.001),
      "#2c1e18",
      paint,
      {
        at: [Math.sin(a) * 0.168, 1.76 + Math.cos(a) * 0.168, 0.192],
        turn: [0, 0, -a],
      }
    );
  }
  const hour = new Craft().add(
    block(0.02, 0.1, 0.006, 0.003),
    "#2c1e18",
    paint,
    { at: [0, -0.01, 0] }
  );
  const minute = new Craft().add(
    block(0.014, 0.16, 0.006, 0.003),
    "#2c1e18",
    paint,
    { at: [0, -0.015, 0] }
  );
  const bob = new Craft();
  bob.add(rod(0.008, 0.008, 0.66, 6), "#cfa14e", brass, { at: [0, -0.66, 0] });
  bob.add(ball(0.075, 18), "#cfa14e", brass, {
    at: [0, -0.7, 0],
    size: [1, 1, 0.3],
  });
  return { body, hour, minute, bob };
}

export function buildKettle(): { body: Craft; lid: Craft } {
  const c = "#b9382f";
  const body = new Craft();
  body.add(
    curvy(
      [
        [0.005, 0],
        [0.13, 0.002],
        [0.15, 0.03],
        [0.14, 0.12],
        [0.085, 0.2],
        [0.06, 0.205],
      ],
      16,
      24
    ),
    c,
    { ...paint, rough: 0.2 }
  );
  body.add(
    tube(
      [
        [0.12, 0.08, 0],
        [0.2, 0.14, 0],
        [0.235, 0.2, 0],
      ],
      [0.034, 0.02],
      8,
      9
    ),
    c,
    { ...paint, rough: 0.2 }
  );
  body.add(
    tube(
      [
        [-0.1, 0.17, 0],
        [-0.09, 0.32, 0],
        [0.06, 0.33, 0],
        [0.09, 0.18, 0],
      ],
      0.015,
      14,
      7
    ),
    "#2a1a18",
    wood
  );
  const lid = new Craft();
  lid.add(
    curvy(
      [
        [0.066, 0],
        [0.05, 0.02],
        [0.01, 0.03],
      ],
      6,
      18
    ),
    c,
    { ...paint, rough: 0.2 }
  );
  lid.add(ball(0.019, 8), "#2a1a18", wood, { at: [0, 0.045, 0] });
  return { body, lid };
}

/** A curtain for one of the places to hide behind. */
export function buildCurtain(
  kind: string
): { craft: Craft; at: [number, number, number] } | null {
  const c = new Craft();
  if (kind === "curtain") {
    c.add(drape(0.86, 2.0, 6, 0.045), "#a33850", cloth);
    c.add(block(0.9, 0.05, 0.02, 0.006), "#e5bd68", felt, {
      at: [0, 0.06, 0.05],
    });
    return { craft: c, at: [0, 0.04, -1.14] };
  }
  if (kind === "understairs") {
    c.add(drape(0.68, 1.46, 5, 0.03), "#c98a3a", cloth);
    return { craft: c, at: [0, 0.03, -0.56] };
  }
  if (kind === "bath") {
    c.add(drape(1.24, 1.62, 8, 0.035), "#e8eee6", cloth);
    return { craft: c, at: [-0.05, 0.32, -0.66] };
  }
  if (kind === "coats") {
    c.take(buildCoat("#b8862f", 1.42, "#4a2c1e"), { size: [1.5, 1, 0.9] });
    return { craft: c, at: [-0.03, 0.24, -1.06] };
  }
  if (kind === "screen") {
    // Three panels, standing in a zigzag.
    for (let i = 0; i < 3; i += 1) {
      const p = new Craft();
      p.add(block(0.4, 1.56, 0.03, 0.01), "#2c4b5c", paper, {
        at: [0, 0.06, 0],
      });
      for (const s of [-1, 1])
        p.add(block(0.035, 1.68, 0.045, 0.01), "#cfa14e", wood, {
          at: [s * 0.2, 0, 0],
        });
      for (const y of [0.05, 1.62])
        p.add(block(0.4, 0.04, 0.045, 0.01), "#cfa14e", wood, {
          at: [0, y, 0],
        });
      p.add(
        tube(
          [
            [-0.1, 0.3, 0.02],
            [0.02, 0.7, 0.024],
            [-0.04, 1.1, 0.02],
            [0.08, 1.4, 0.02],
          ],
          0.01,
          12,
          5
        ),
        "#8a6a3a",
        felt
      );
      for (let k = 0; k < 6; k += 1)
        p.add(ball(0.045, 8), k % 2 ? "#e9a9a0" : "#f0d8c8", felt, {
          at: [Math.sin(k * 2.2 + i) * 0.11, 0.42 + k * 0.19, 0.022],
          size: [1, 1, 0.2],
        });
      c.take(p, {
        at: [(i - 1) * 0.36, 0, (i % 2) * 0.13],
        turn: [0, i % 2 ? -0.4 : 0.4, 0],
      });
    }
    return { craft: c, at: [0, 0, -0.66] };
  }
  return null;
}

/** A quilt over a bed, w long. */
function quilt(w: number): Craft {
  const c = new Craft();
  const form = (x: number, y: number, z: number) => {
    const over = Math.max(0, Math.abs(z) - 0.3);
    const top = Math.sin(x * 9 + z * 5) * 0.008 - over * 5.5;
    return Math.max(
      Math.abs(y - top + 0.02) * (over > 0 ? 0.22 : 0.9) - 0.022,
      Math.abs(x) - w / 2,
      Math.abs(z) - 0.37,
      -0.42 - y
    );
  };
  const q = sculpt(
    form,
    [-w / 2 - 0.03, -0.46, -0.42, w / 2 + 0.03, 0.3, 0.42],
    0.034
  );
  const p = q.getAttribute("position");
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 1) {
    uv[i * 2] = p.getX(i) / 0.95;
    uv[i * 2 + 1] = (p.getZ(i) - Math.min(0, p.getY(i))) / 0.95;
  }
  q.setAttribute("uv", new BufferAttribute(uv, 2));
  c.add(q, "#ffffff", cloth, { print: printOf("quilt") });
  return c;
}
