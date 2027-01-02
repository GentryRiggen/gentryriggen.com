import { BufferAttribute } from "three";
import type { House } from "@/lib/tattletale/types";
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
  plate,
  tube,
  turned,
  wood,
  type Stuff,
} from "../craft/mesh";
import { printOf, type PrintName } from "../craft/prints";
import { egg, limb, melt, sculpt } from "../craft/sculpt";
import { BACK, floorY, FRONT, STOREY, TALL, Z_WALL } from "../engine/layout";
import { hang } from "./pictures";
import { type Band, foreRoom, type Paper, sideWall } from "./fourth";
import { buildStairs, holesIn } from "./stairs";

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
  fores: Craft[];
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
  attic: ["boards", 2.2, "#c9a27c"],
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
    b.solid.add(block(x1 - x0 + 0.32, 0.026, 0.02, 0.007), "#d8a94e", brass, {
      at: [(x0 + x1) / 2, y - 0.024, FRONT + 0.008],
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
    const own: Paper = { print, size: [pw, ph], stuff };
    const panel = PANELS[r.id];
    const [tile, per, tint] = FLOOR[r.id];
    const fore = new Craft();
    b.fores.push(fore);
    const isAttic = r.id === "attic";
    const bands: Band[] = isAttic
      ? []
      : [
          ...(panel
            ? [
                { y0: 0, y1: 0.92, out: 0.02, color: panel, stuff: paint },
                { y0: 0.9, y1: 0.97, out: 0.06, color: panel, stuff: paint },
              ]
            : []),
          {
            y0: 0,
            y1: 0.15,
            out: 0.05,
            color: panel ?? TRIM,
            stuff: paint,
          },
          {
            y0: TALL - 0.075,
            y1: TALL,
            out: 0.06,
            color: TRIM,
            stuff: paint,
          },
          {
            y0: TALL - 0.28,
            y1: TALL - 0.245,
            out: 0.03,
            color: TRIM,
            stuff: paint,
          },
        ];
    const trim = { color: TRIM, stuff: paint };
    for (const s of [-1, 1] as const) {
      const isSlide = r.id === (s < 0 ? "living" : "hall");
      sideWall(b.solid, house, r, s, own, bands, trim, isSlide);
    }
    foreRoom(fore, house, r, {
      paper: own,
      bands,
      trim,
      floor: {
        print: printOf(tile),
        per,
        tint,
        stuff:
          tile === "boards"
            ? { ...bare, rough: 0.5 }
            : { ...china, rough: 0.3 },
      },
      over: {
        color: r.f === 2 ? "#8a6a4c" : "#d6c7a8",
        stuff: r.f === 2 ? bare : paper,
      },
    });
    if (isAttic) continue;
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
    b.solid.add(block(0.2, DOOR, 0.06, 0.012), TRIM, paint, {
      at: [d.x, y, -0.02],
    });
    // The post on your side is turned out: a foot, a flute or two, a block.
    const near = (w: number, h: number, up: number, out = 0, tint = TRIM) =>
      b.solid.add(block(w, h, 0.06, 0.01), tint, paint, {
        at: [d.x, y + up, FRONT - 0.03 + out],
      });
    near(0.15, DOOR - 0.1, 0);
    near(0.19, 0.2, 0, 0.012);
    near(0.19, 0.15, DOOR - 0.12, 0.012);
    for (const s of [-1, 1])
      b.solid.add(block(0.016, DOOR - 0.5, 0.012, 0.005), "#b79a70", paint, {
        at: [d.x + s * 0.03, y + 0.28, FRONT],
      });
    b.solid.add(ball(0.045, 12), "#d8a94e", brass, {
      at: [d.x, y + DOOR - 0.045, FRONT + 0.012],
      size: [1, 1, 0.35],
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

/** The layers of a sheet of ply, as the saw leaves them. */
const PLY = ["#eec791", "#d3a068", "#e9bf86", "#cd995f", "#eec791"];

/**
 * Where the saw went. Floors and walls are ply, edge on; the outside walls are
 * brick, with the plaster on the warm side of them.
 */
function sawn(b: Bench, house: House): void {
  const z = FRONT + 0.0035;
  const layers = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    isUp: boolean,
    n = 5
  ) => {
    const [w, h] = [(x1 - x0) / (isUp ? n : 1), (y1 - y0) / (isUp ? 1 : n)];
    for (let i = 0; i < n; i += 1)
      b.solid.add(sheet(w, h), PLY[i % PLY.length], isUp ? paper : bare, {
        at: [
          x0 + w * (isUp ? i + 0.5 : 0.5),
          y0 + (isUp ? 0 : h * i),
          z + (i % 2) * 0.0015,
        ],
      });
  };
  for (const f of [0, 1, 2]) {
    const rooms = house.rooms.filter((r) => r.f === f);
    const more = f === 2 ? 1.6 : 0.03;
    layers(
      Math.min(...rooms.map((r) => r.x0)) - more,
      Math.max(...rooms.map((r) => r.x1)) + more,
      floorY(f) - (STOREY - TALL) + 0.004,
      floorY(f) - 0.01,
      false
    );
  }
  for (const d of house.doors)
    layers(
      d.x - 0.06,
      d.x + 0.06,
      floorY(d.f) + DOOR + 0.04,
      floorY(d.f) + TALL + 0.004,
      true,
      4
    );
  for (const [x, s] of [
    [1.6, -1],
    [16.6, 1],
  ])
    layers(
      Math.min(x, x + s * 0.12),
      Math.max(x, x + s * 0.12),
      floorY(2),
      floorY(2) + TALL,
      true,
      4
    );
  // Brick, a header and a stretcher by turns, in a bed of pale mortar.
  const roll = dice(51);
  const top = STOREY * 2 - 0.22;
  for (const [x, s] of [
    [0, -1],
    [18.2, 1],
  ]) {
    b.solid.add(block(0.24, top, 0.05, 0.004), "#e6d6b8", clay, {
      at: [x + s * 0.12, 0, FRONT - 0.021],
    });
    for (let j = 0; j * 0.124 < top - 0.1; j += 1) {
      const long = j % 2 ? 0.1 : 0.19;
      const cuts = j % 2 ? [0.082, 0.19] : [0.132];
      for (const c of cuts) {
        const v = roll();
        b.solid.add(
          block(long, 0.1, 0.05, 0.016),
          v > 0.72 ? "#c9664a" : v > 0.3 ? "#b4523c" : "#9c4434",
          clay,
          {
            at: [x + s * c, j * 0.124 + 0.012, FRONT - 0.014 + roll() * 0.006],
          }
        );
      }
    }
  }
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
  hall: { x: 10.4, drop: 0.42, color: "#ffb56a", shade: "#d9a24a" },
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
  hang(b.solid, { x: 3.74, y: 1.64, w: 0.34, h: 0.44, of: "pear", in: "oak" });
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
  b.solid.add(rod(0.011, 0.011, 0.74, 8), "#d8a94e", brass, {
    at: [11.235, 1.47, -0.475],
    turn: [0, 0, PI / 2],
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
  b.solid.take(d, { at: [8.99, 0, BACK + 0.05], size: [0.72, 0.92, 1] });
  // The post has been.
  b.solid.add(block(0.5, 0.02, 0.24, 0.006), "#8d6a4a", felt, {
    at: [8.95, 0, -1.3],
  });
  b.solid.add(block(0.17, 0.008, 0.11, 0.002), "#f6efe0", paper, {
    at: [8.93, 0.02, -1.25],
    turn: [0, 0.4, 0],
  });
  hang(b.solid, {
    x: 9.74,
    y: 1.95,
    w: 0.36,
    h: 0.36,
    of: "button",
    in: "oak",
  });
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
  for (const p of [
    { x: 15.92, y: 1.72, w: 0.56, h: 0.46, of: "ship", in: "gilt" },
    {
      x: 16.55,
      y: 1.8,
      w: 0.44,
      h: 0.52,
      of: "teapot",
      in: "gilt",
      isRound: true,
    },
    { x: 17.12, y: 1.7, w: 0.4, h: 0.52, of: "lamp", in: "dark", tilt: 0.045 },
  ] as const)
    hang(b.solid, p);
  // Somebody lives behind the skirting.
  mouseDoor(b, 14.86);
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
  hang(b.solid, {
    x: 1.62,
    y: y + 1.77,
    w: 0.46,
    h: 0.38,
    of: "whale",
    in: "blue",
  });
  // A paper boat, moored to the edge of the bath.
  b.solid.add(
    plate(
      [
        [-0.11, 0.05],
        [-0.07, 0],
        [0.07, 0],
        [0.11, 0.05],
        [0.03, 0.045],
        [0, 0.12],
        [-0.03, 0.045],
      ],
      0.05
    ),
    "#f6efe0",
    paper,
    { at: [3.72, y + 0.625, Z_WALL + 0.26], turn: [0, -0.3, 0.06] }
  );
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

const SCONCES = [8.17, 12.5] as const;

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
  for (const p of [
    {
      x: 9.1,
      y: 1.7,
      w: 0.42,
      h: 0.54,
      of: "young",
      in: "gilt",
      isRound: true,
    },
    { x: 9.68, y: 1.84, w: 0.44, h: 0.38, of: "sausages", in: "dark" },
    { x: 10.24, y: 1.68, w: 0.36, h: 0.48, of: "duck", in: "gilt" },
    {
      x: 11.72,
      y: 1.68,
      w: 0.46,
      h: 0.46,
      of: "pumpkin",
      in: "oak",
      tilt: -0.03,
    },
    { x: 5.86, y: 1.72, w: 0.32, h: 0.32, of: "eye", in: "slim" },
  ] as const)
    hang(b.solid, { ...p, y: y + p.y });
  // A long runner all the way.
  for (let i = 0; i < 5; i += 1)
    b.solid.add(sheet(0.62, 1.66, 0.62, 1.6), "#ffffff", felt, {
      at: [5.2 + i * 1.66, y + 0.012, 0.5],
      turn: [-PI / 2, 0, PI / 2],
      print: printOf("runner"),
    });
  // Wall lamps.
  for (const x of SCONCES) {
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
  for (const p of [
    {
      x: 15.06,
      y: 1.74,
      w: 0.44,
      h: 0.44,
      of: "puppy",
      in: "gilt",
      isRound: true,
    },
    { x: 16.3, y: 1.74, w: 0.58, h: 0.42, of: "moustache", in: "dark" },
    { x: 17.14, y: 1.72, w: 0.32, h: 0.46, of: "lighthouse", in: "slim" },
  ] as const)
    hang(b.solid, { ...p, y: y + p.y });
  // Her other nightcap, on the bedpost.
  b.solid.add(
    sculpt(
      melt(
        0.03,
        limb(0, 0, 0, 0.085, 0.05, 0.14, 0, 0.05),
        limb(0.05, 0.14, 0, 0.05, 0.17, 0.06, 0.03, 0.02)
      ),
      [-0.11, -0.03, -0.11, 0.24, 0.22, 0.11],
      0.018
    ),
    "#d98a80",
    knit,
    { at: [15.75, y + 0.78, Z_WALL + 0.3] }
  );
  b.solid.add(ball(0.035, 9), "#f6efe0", felt, {
    at: [15.935, y + 0.83, Z_WALL + 0.335],
  });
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
  for (const p of [
    { x: 7.42, y: 1.44, w: 0.42, h: 0.42, of: "rocket", in: "red" },
    {
      x: 8.16,
      y: 1.36,
      w: 0.36,
      h: 0.44,
      of: "crayon",
      in: "pinned",
      tilt: 0.07,
    },
  ] as const)
    hang(b.solid, { ...p, y: y + p.y });
  chart(b, 6.42, y);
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

/** Who is how tall, and since when. */
function chart(b: Bench, x: number, y: number): void {
  b.solid.add(block(0.15, 1.24, 0.016, 0.004), "#f4ead2", paper, {
    at: [x, y + 0.34, BACK + 0.02],
  });
  for (let i = 0; i < 12; i += 1)
    b.solid.add(
      block(i % 4 ? 0.045 : 0.085, 0.012, 0.006, 0.002),
      i % 4 ? "#8a5a34" : "#c4473a",
      paint,
      { at: [x - (i % 4 ? 0.05 : 0.03), y + 0.42 + i * 0.1, BACK + 0.03] }
    );
  for (const [h, c] of [
    [0.77, "#3f7f88"],
    [1.02, "#7a4a86"],
    [1.43, "#e0a94c"],
  ] as const)
    b.solid.add(
      plate(
        [
          [0, 0],
          [0.1, 0.045],
          [0.1, -0.045],
        ],
        0.01
      ),
      c,
      felt,
      { at: [x + 0.02, y + h, BACK + 0.03] }
    );
}

/** A mouse's front door, and its wreath. */
function mouseDoor(b: Bench, x: number): void {
  const z = BACK + 0.06;
  const arch = (w: number, h: number): [number, number][] => [
    [-w, 0],
    ...Array.from({ length: 9 }, (_, i): [number, number] => {
      const a = PI - (i / 8) * PI;
      return [Math.cos(a) * w, h - w + Math.sin(a) * w];
    }),
    [w, 0],
  ];
  b.solid.add(plate(arch(0.085, 0.215), 0.02), "#8a5a34", wood, {
    at: [x, 0, z],
  });
  b.solid.add(plate(arch(0.063, 0.188), 0.012), "#c4473a", paint, {
    at: [x, 0, z + 0.015],
  });
  b.solid.add(ring(0.026, 0.009), "#4d8055", felt, {
    at: [x, 0.125, z + 0.032],
  });
  b.solid.add(ball(0.008, 6), "#e5bd68", brass, {
    at: [x + 0.04, 0.08, z + 0.03],
  });
  b.solid.add(block(0.13, 0.008, 0.07, 0.003), "#c9a468", felt, {
    at: [x, 0, z + 0.08],
  });
}

function kite(b: Bench, x: number, y: number): void {
  const c = new Craft();
  const [w, up, low] = [0.3, 0.3, 0.46];
  for (const [p, q, color] of [
    [[-w, 0], [0, up], "#c4473a"],
    [[w, 0], [0, up], "#e9b04a"],
    [[-w, 0], [0, -low], "#e9b04a"],
    [[w, 0], [0, -low], "#c4473a"],
  ] as const)
    c.add(
      plate(
        [[0, 0], p, q].sort(
          (m, n) =>
            Math.atan2(m[1] + 0.01, m[0]) - Math.atan2(n[1] + 0.01, n[0])
        ) as [number, number][],
        0.008
      ),
      color,
      paper
    );
  c.add(block(0.014, up + low, 0.014, 0.004), "#8a5a34", wood, {
    at: [0, -low, 0.012],
  });
  c.add(block(w * 2, 0.014, 0.014, 0.004), "#8a5a34", wood, {
    at: [0, -0.007, 0.014],
  });
  const tail = [
    [0, -low, 0.01],
    [0.1, -low - 0.14, 0.02],
    [-0.02, -low - 0.28, 0.02],
    [0.12, -low - 0.42, 0.02],
  ] as const;
  c.add(tube(tail, 0.006, 16, 5), "#ecdcba", felt);
  for (const [i, t] of tail.slice(1).entries())
    for (const s of [-1, 1])
      c.add(ball(0.04, 7), ["#3f7f88", "#c4473a", "#e9b04a"][i], cloth, {
        at: [t[0] + s * 0.035, t[1], 0.03],
        size: [1, 0.6, 0.3],
        turn: [0, 0, s * 0.3],
      });
  b.solid.take(c, { at: [x, y, BACK + 0.09], turn: [0, 0, -0.38] });
}

/** A paper star with a lamp in it, from some winter or other. */
function star(b: Bench, x: number, y: number): void {
  const top = floorY(2) + TALL;
  b.solid.add(rod(0.006, 0.006, top - y, 5), "#3a2a22", cloth, {
    at: [x, y, LANTERN.z],
  });
  const c = new Craft();
  c.add(ball(0.11, 10), "#ffcf86", paper, { glow: 1.1 });
  const point = (x1: number, y1: number, z1: number, long: number) => {
    const r = Math.hypot(x1, z1);
    c.add(rod(0.085, 0.002, long, 4).translate(0, 0.06, 0), "#ffc070", paper, {
      turn: [Math.atan2(r, y1) * (z1 >= 0 ? 1 : -1), 0, 0],
      glow: 0.75,
    });
  };
  point(0, 1, 0, 0.24);
  point(0, -1, 0, 0.24);
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * PI * 2 + 0.3;
    c.add(rod(0.08, 0.002, 0.2, 4).translate(0, 0.07, 0), "#ffb866", paper, {
      turn: [0, a, PI / 2],
      glow: 0.7,
    });
    if (i % 3 === 1) continue;
    for (const s of [-1, 1])
      c.add(
        rod(0.075, 0.002, 0.17, 4).translate(0, 0.07, 0),
        "#ffc67c",
        paper,
        { turn: [0, a + 0.5, PI / 2 + s * 0.85], glow: 0.7 }
      );
  }
  b.solid.take(c, { at: [x, y, LANTERN.z] });
}

const LANTERN = { x: 15.0, y: floorY(2) + 1.95, z: -0.2 };

/** Lights that are always there, besides the lamp on each ceiling. */
export const LANTERNS: Readonly<
  Record<
    string,
    { x: number; y: number; z: number; color: string; much: number }
  >
> = {
  attic: { ...LANTERN, color: "#ffb466", much: 1 },
  landing: {
    x: SCONCES[1],
    y: floorY(1) + 1.6,
    z: -0.9,
    color: "#ffb070",
    much: 0.6,
  },
};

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
  // Hat boxes, a dress-up rail.
  kite(b, 14.1, y + 1.45);
  star(b, LANTERN.x, LANTERN.y);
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
  // What is left of the dressing up: a boa, a scarf and a mask.
  for (let i = 0; i < 15; i += 1) {
    const t = i / 14;
    b.solid.add(ball(0.05, 7), i % 2 ? "#b5527e" : "#c9688f", felt, {
      at: [
        15.72 + t * 0.34,
        y + 1.74 - Math.sin(t * PI) * 0.5,
        -1.08 + (i % 3) * 0.01,
      ],
    });
  }
  for (let i = 0; i < 9; i += 1)
    b.solid.add(
      block(0.12, 0.07, 0.03, 0.01),
      i % 2 ? "#ecdcba" : "#3f7f88",
      knit,
      { at: [16.3, y + 1.68 - i * 0.07, -1.06] }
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
  /** The front part of each room: see fourth.ts. */
  fores: readonly Craft[];
}

export function buildHouse(house: House): Built {
  const b: Bench = {
    solid: new Craft(),
    soft: new Craft(),
    fores: [],
  };
  floors(b, house);
  walls(b, house);
  roof(b);
  sawn(b, house);
  b.solid.take(buildStairs(house));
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
    c.add(drape(0.65, 1.43, 5, 0.022), "#c98a3a", cloth);
    return { craft: c, at: [-0.035, 0.03, -0.49] };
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
