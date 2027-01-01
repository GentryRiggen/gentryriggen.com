import { BufferAttribute, BufferGeometry } from "three";
import { dice } from "../craft/detail";
import {
  ball,
  bare,
  block,
  brass,
  clay,
  cloth,
  Craft,
  curvy,
  felt,
  iron,
  knit,
  paint,
  paper,
  ring,
  rod,
  tube,
  turned,
  wood,
} from "../craft/mesh";
import { egg, limb, melt, sculpt } from "../craft/sculpt";
import type { Glow } from "../craft/sky";
import { POOLS } from "../craft/stuff";

/**
 * Round the house: felt hills, a village gone to bed, and the front garden,
 * which runs down the hill towards you. The sky over it is craft/sky.ts.
 */

const PI = Math.PI;
const SNOW = "#cfdcf2";
const DARK = "#22262e";

function hill(
  c: Craft,
  z: number,
  base: number,
  high: number,
  wave: number,
  color: string,
  x0: number,
  x1: number
): (x: number) => number {
  const top = (x: number) =>
    base +
    high * (0.55 + 0.45 * Math.sin(x * wave + z)) +
    0.35 * Math.sin(x * wave * 2.7 + z * 3);
  const n = 90;
  const pos: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= n; i += 1) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = top(x);
    pos.push(
      x,
      -9,
      z + 2.2,
      x,
      y - 0.5,
      z + 0.6,
      x,
      y - 0.1,
      z + 0.12,
      x,
      y,
      z - 0.35
    );
    if (i)
      for (let j = 0; j < 3; j += 1) {
        const a = (i - 1) * 4 + j;
        index.push(a, a + 4, a + 1, a + 4, a + 5, a + 1);
      }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  c.add(g, color, felt);
  return top;
}

function tree(tall: number, seed: number, near: boolean): Craft {
  const c = new Craft();
  const roll = dice(seed);
  c.add(rod(0.06 * tall, 0.04 * tall, tall * 0.3, 7), "#3d2a20", bare);
  const tiers = near ? 5 : 3;
  for (let i = 0; i < tiers; i += 1) {
    const t = i / tiers;
    const r = tall * 0.3 * (1 - t * 0.8);
    const y = tall * (0.16 + t * 0.66);
    const h = tall * (0.34 - t * 0.1);
    const g = turned(
      [
        [r, 0],
        [r * 0.9, h * 0.06],
        [r * 0.45, h * 0.5],
        [0.002, h],
      ],
      near ? 14 : 9
    );
    const p = g.getAttribute("position");
    for (let k = 0; k < p.count; k += 1) {
      const a = Math.atan2(p.getX(k), p.getZ(k));
      const s = 1 + Math.cos(a * 7 + i) * 0.11;
      p.setXYZ(
        k,
        p.getX(k) * s,
        p.getY(k) - (1 - p.getY(k) / h) * Math.cos(a * 7 + i) * 0.05 * tall,
        p.getZ(k) * s
      );
    }
    g.computeVertexNormals();
    c.add(g, near ? ["#23453f", "#284f45"][i % 2] : "#22405a", felt, {
      at: [0, y, 0],
      turn: [0, roll() * 3, 0],
    });
    const s = turned(
      [
        [r * 0.74, h * 0.2],
        [r * 0.5, h * 0.47],
        [0.002, h * 1.05],
      ],
      near ? 12 : 8
    );
    s.scale(1.07, 1, 1.07);
    c.add(s, SNOW, felt, {
      at: [0, y + 0.012 * tall, 0],
      turn: [0, roll() * 3, 0],
      pile: near ? 0.5 : 0,
    });
  }
  return c;
}

function cottage(w: number, h: number, seed: number): Craft {
  const c = new Craft();
  const roll = dice(seed);
  c.add(
    block(w, h, 1.2, 0.03),
    ["#4b4a66", "#57485c", "#3f5268"][seed % 3],
    paper
  );
  for (const s of [-1, 1])
    c.add(block(w * 0.64, 0.14, 1.5, 0.05), SNOW, felt, {
      at: [s * w * 0.26, h + w * 0.15, 0],
      turn: [0, 0, -s * 0.62],
    });
  const gable = turned(
    [
      [w * 0.5, 0],
      [0.002, w * 0.36],
    ],
    4
  );
  c.add(gable, "#4b4a66", paper, {
    at: [0, h, 0],
    size: [1.35, 1, 0.9],
    turn: [0, PI4, 0],
  });
  for (let i = 0; i < 4; i += 1) {
    if (roll() < 0.25) continue;
    c.add(block(w * 0.15, h * 0.2, 0.05, 0.01), "#ffbe62", paper, {
      at: [
        (i % 2 ? 1 : -1) * w * 0.22,
        h * (0.14 + Math.floor(i / 2) * 0.42),
        0.6,
      ],
      glow: 1.1,
    });
  }
  c.add(block(0.2, 0.5, 0.2, 0.02), "#4a3030", clay, {
    at: [w * 0.28, h + w * 0.16, -0.2],
  });
  return c;
}
const PI4 = Math.PI / 4;


/** The way up from the gate, and round the side of the house. */
const PATH: readonly (readonly [number, number])[] = [
  [11.4, 16],
  [9.9, 11.5],
  [7.7, 8.6],
  [6.1, 6.2],
  [4.1, 4.5],
  [1.6, 3.5],
  [-1.2, 2.9],
  [-3.2, 1.4],
  [-4.1, -2],
];
const WAY = PATH.slice(1).flatMap(([x, z], i) => {
  const [a, b] = PATH[i];
  return Array.from(
    { length: 9 },
    (_, k) => [a + ((x - a) * k) / 9, b + ((z - b) * k) / 9] as const
  );
});
const offPath = (x: number, z: number): number =>
  Math.min(...WAY.map(([a, b]) => Math.hypot((x - a) * 0.86, z - b)));

/** How high the snow is there. */
export function groundAt(x: number, z: number): number {
  const out = Math.max(0, z - 1.7);
  const bump =
    Math.sin(x * 0.7 + z * 0.35) * 0.055 +
    Math.sin(x * 1.9 + z) * 0.03 +
    Math.sin(z * 1.1 + x * 0.23) * 0.07 * Math.min(1, out);
  const bank =
    0.35 * Math.exp(-((x + 1.1) ** 2) / 1.2) +
    0.4 * Math.exp(-((x - 19.4) ** 2) / 1.4);
  // Blown up against the stones, here more and there less.
  const drift =
    0.13 *
    Math.exp(-((z - 1.25) ** 2) / 0.06) *
    (0.5 + 0.5 * Math.sin(x * 1.15 + Math.sin(x * 0.55) * 2.4));
  return (
    -0.47 +
    bump +
    drift +
    bank * Math.exp(-((z - 0.2) ** 2) / 3) -
    out * 0.3 * (1 - 0.25 * Math.exp(-out * 0.8))
  );
}

function garden(c: Craft): void {
  const xs: number[] = [];
  for (let x = -24; x < 44; x += x > -4 && x < 23 ? 0.24 : 1) xs.push(x);
  const zs = [-7, -5, -3.2, -2, -1, 0, 0.7, 1.05];
  for (let z = 1.25; z < 17; z += 0.14 + Math.max(0, z - 4) * 0.05) zs.push(z);
  const pos: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  zs.forEach((z, j) =>
    xs.forEach((x, i) => {
      const d = z > -3 && x < 14 ? offPath(x, z) : 9;
      const trod = Math.max(0, 1 - (d / 0.56) ** 4);
      const lip = 0.05 * Math.exp(-((d - 0.74) ** 2) / 0.03);
      pos.push(x, groundAt(x, z) - trod * 0.09 + lip, z);
      const k = 1 - trod * 0.34;
      col.push(k, k * (1 - trod * 0.03), k * (1 - trod * 0.02));
      if (i && j) {
        const o = j * xs.length + i;
        const u = o - xs.length;
        index.push(u - 1, o - 1, u, u, o - 1, o);
      }
    })
  );
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  c.add(g, SNOW, felt, { pile: 0.35 });

  const roll = dice(29);
  // Stepping stones, swept clean.
  for (let i = 3; i < WAY.length - 4; i += 1) {
    const [x, z] = WAY[i];
    const [nx, nz] = WAY[i + 1];
    c.add(
      rod(0.25 + roll() * 0.05, 0.23 + roll() * 0.05, 0.05, 9),
      ["#77809a", "#6b7390", "#838ba0"][i % 3],
      clay,
      {
        at: [x, groundAt(x, z) - 0.085, z],
        turn: [0.28, Math.atan2(nx - x, nz - z) + roll() * 0.3, 0],
        size: [1.12, 1, 0.78],
      }
    );
  }

  // The stones the house stands on.
  for (let x = -0.12; x < 18.3; ) {
    const w = 0.3 + roll() * 0.34;
    c.add(
      block(w - 0.025, 0.34, 0.2, 0.05),
      ["#5b6070", "#676a78", "#535a6c", "#6e6a72"][Math.floor(roll() * 4)],
      clay,
      { at: [x + w / 2, -0.56, 1.06 + roll() * 0.03] }
    );
    x += w;
  }

  // A low hedge here and there against the wall, well under a snowy blanket.
  for (const [x, w] of [
    [-0.15, 0.6],
    [3.15, 0.95],
    [7.85, 0.8],
    [12.35, 0.95],
    [18.25, 0.7],
  ] as const) {
    const n = Math.round(w / 0.16);
    for (let i = 0; i < n * 2; i += 1) {
      const px = x + (roll() - 0.5) * w;
      c.add(ball(0.1, 8), i % 2 ? "#23493f" : "#1c3b38", felt, {
        at: [px, -0.37 + roll() * 0.05, 1.5 + roll() * 0.12],
        size: [1.2, 1, 1],
      });
      if (i % 3 === 0)
        c.add(ball(0.017, 6), "#d5443c", paint, {
          at: [px + 0.03, -0.33 + roll() * 0.06, 1.68],
        });
    }
    c.add(
      sculpt(
        egg(0, 0, 0, w * 0.52, 0.075, 0.15),
        [-w * 0.56, -0.09, -0.18, w * 0.56, 0.1, 0.18],
        0.045
      ),
      SNOW,
      felt,
      { at: [x, -0.265, 1.53], pile: 0.5 }
    );
  }

  fence(c, -11, -2.9, 3.55);
  fence(c, 15.1, 29, 3.5);
  // Farther down the hill, for a picture that is taller than it is wide.
  fence(c, -3, 7.2, 9.6);
  fence(c, 11.9, 25, 9.8);

  // Lanterns along the way, and two lamp posts on the lane.
  for (const [x, , z] of [POOLS[2], POOLS[3], POOLS[4], POOLS[5]])
    c.take(lantern(), { at: [x, groundAt(x, z), z] });
  for (const [x, , z] of [POOLS[0], POOLS[1]])
    c.take(lampPost(), { at: [x, groundAt(x, z), z] });

  c.take(snowGran(), {
    at: [2.05, groundAt(2.05, 2.5) - 0.02, 2.5],
    turn: [0, 0.28, 0],
    size: 0.47,
  });
  c.take(sled(), {
    at: [15.5, groundAt(15.5, 2.75) + 0.01, 2.75],
    turn: [0.18, 0.5, 0.03],
  });
  c.take(washing(), { at: [20.9, groundAt(21, 0.4) - 0.1, 0.5] });
  c.take(postBox(), { at: [-2.45, groundAt(-2.45, 3.6), 3.6] });

  // Somebody small was here before you: a bird, and a fox.
  const prints = (
    from: readonly [number, number],
    to: readonly [number, number],
    n: number,
    r: number
  ) => {
    for (let i = 0; i < n; i += 1) {
      const k = i / (n - 1);
      const x = from[0] + (to[0] - from[0]) * k;
      const z =
        from[1] +
        (to[1] - from[1]) * k +
        Math.sin(k * 5) * 0.16 +
        (i % 2 ? r : -r) * 1.4;
      c.add(ball(r, 7), "#7f93bd", felt, {
        at: [x, groundAt(x, z) + 0.004, z],
        size: [1.3, 0.16, 1],
      });
    }
  };
  prints([6.9, 2.6], [12.9, 3.35], 30, 0.032);
  prints([16.9, 5.6], [10.6, 6.9], 30, 0.034);
}

function fence(c: Craft, x0: number, x1: number, z: number): void {
  const roll = dice(Math.round(x0 * 13 + z * 7 + 200));
  for (let x = x0; x <= x1; x += 0.235) {
    const y = groundAt(x, z);
    const h = 0.5 + roll() * 0.05;
    c.add(block(0.125, h, 0.04, 0.018), "#a9b0c6", bare, {
      at: [x, y - 0.04, z],
      turn: [0, 0, (roll() - 0.5) * 0.09],
    });
    c.add(ball(0.07, 7), SNOW, felt, {
      at: [x, y + h - 0.05, z],
      size: [1.05, 0.62, 0.8],
      pile: 0.7,
    });
  }
  for (const up of [0.13, 0.33])
    c.add(
      tube(
        Array.from({ length: 9 }, (_, i) => {
          const x = x0 + ((x1 - x0) * i) / 8;
          return [x, groundAt(x, z) + up, z - 0.04] as const;
        }),
        0.024,
        16,
        5
      ),
      "#949cb6",
      bare
    );
}

/** A lamp on a stake, as high as a welly. */
function lantern(): Craft {
  const c = new Craft();
  c.add(rod(0.02, 0.02, 0.36, 6), DARK, iron);
  c.add(block(0.17, 0.02, 0.17, 0.006), DARK, iron, { at: [0, 0.35, 0] });
  c.add(block(0.115, 0.16, 0.115, 0.01), "#ffb85e", paper, {
    at: [0, 0.37, 0],
    glow: 1.7,
  });
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ])
    c.add(rod(0.008, 0.008, 0.17, 5), DARK, iron, {
      at: [x * 0.068, 0.37, z * 0.068],
    });
  c.add(rod(0.125, 0.02, 0.09, 4), DARK, iron, {
    at: [0, 0.535, 0],
    turn: [0, PI4, 0],
  });
  c.add(ball(0.095, 9), SNOW, felt, {
    at: [0, 0.6, 0],
    size: [1, 0.42, 1],
    pile: 0.8,
  });
  return c;
}

/** One by the lane: a lamp that hangs from a crook, and swings. */
function lampPost(): Craft {
  const c = new Craft();
  c.add(
    turned(
      [
        [0.13, 0],
        [0.12, 0.08],
        [0.06, 0.16],
        [0.05, 0.3],
        [0.036, 0.34],
        [0.032, 2.5],
        [0.05, 2.53],
        [0.02, 2.6],
      ],
      12
    ),
    DARK,
    iron
  );
  c.add(
    tube(
      [
        [0, 2.45, 0],
        [0.02, 2.82, 0],
        [0.24, 2.96, 0],
        [0.45, 2.84, 0],
        [0.45, 2.72, 0],
      ],
      0.022,
      16,
      7
    ),
    DARK,
    iron
  );
  c.add(
    tube(
      [
        [0.02, 2.5, 0],
        [0.13, 2.62, 0],
        [0.2, 2.9, 0],
      ],
      0.014,
      8,
      6
    ),
    DARK,
    iron
  );
  const lamp = new Craft();
  lamp.add(rod(0.008, 0.008, 0.1, 5), DARK, iron, { at: [0, -0.1, 0] });
  lamp.add(rod(0.19, 0.03, 0.13, 6), DARK, iron, { at: [0, -0.22, 0] });
  lamp.add(rod(0.09, 0.135, 0.27, 6), "#ffb85e", paper, {
    at: [0, -0.49, 0],
    glow: 1.9,
  });
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * PI * 2;
    lamp.add(
      tube(
        [
          [Math.sin(a) * 0.14, -0.22, Math.cos(a) * 0.14],
          [Math.sin(a) * 0.095, -0.49, Math.cos(a) * 0.095],
        ],
        0.01,
        1,
        5
      ),
      DARK,
      iron
    );
  }
  lamp.add(rod(0.03, 0.1, 0.06, 6), DARK, iron, { at: [0, -0.55, 0] });
  lamp.add(ball(0.16, 10), SNOW, felt, {
    at: [0, -0.13, 0],
    size: [1, 0.42, 1],
    pile: 0.9,
  });
  c.take(lamp, { at: [0.45, 2.72, 0], bend: 0.34 });
  c.add(ball(0.1, 9), SNOW, felt, {
    at: [0.24, 2.985, 0],
    size: [1.5, 0.45, 0.7],
    pile: 0.8,
  });
  return c;
}

/** Somebody has made Gran out of snow. She has seen worse. */
function snowGran(): Craft {
  const c = new Craft();
  c.add(
    sculpt(
      melt(
        0.07,
        egg(0, 0.34, 0, 0.44, 0.38, 0.4),
        egg(0, 0.86, 0, 0.3, 0.27, 0.28),
        egg(0, 1.23, 0, 0.2, 0.19, 0.19),
        egg(0, 1.47, -0.03, 0.11, 0.1, 0.1)
      ),
      [-0.5, -0.1, -0.5, 0.5, 1.62, 0.5],
      0.055
    ),
    "#dbe5f6",
    felt
  );
  c.add(
    turned(
      [
        [0.032, 0],
        [0.002, 0.26],
      ],
      8
    ),
    "#e0762a",
    clay,
    { at: [0, 1.2, 0.17], turn: [PI4 * 1.9, 0, 0.2] }
  );
  for (const s of [-1, 1]) {
    c.add(ball(0.024, 7), "#1d1714", clay, { at: [s * 0.08, 1.28, 0.175] });
    c.add(ring(0.07, 0.012), "#c39a4a", brass, { at: [s * 0.08, 1.28, 0.19] });
    c.add(rod(0.016, 0.008, 0.5, 5), "#3d2a20", bare, {
      at: [s * 0.24, 0.9, 0],
      turn: [0, 0, -s * 1.1],
    });
    // Her needles.
    c.add(rod(0.009, 0.009, 0.3, 5), "#c4473a", paint, {
      at: [s * -0.09, 1.38, -0.03],
      turn: [0, 0, s * 0.85],
    });
  }
  c.add(
    sculpt(
      melt(
        0.02,
        limb(-0.17, 1.05, 0.12, 0.055, 0.17, 1.05, 0.12, 0.055),
        limb(0.12, 1.02, 0.18, 0.055, 0.16, 0.7, 0.28, 0.065)
      ),
      [-0.3, 0.6, 0, 0.3, 1.16, 0.4],
      0.034
    ),
    "#9a3f86",
    knit
  );
  return c;
}

function sled(): Craft {
  const c = new Craft();
  const red = { ...paint, rough: 0.3 };
  for (const s of [-1, 1])
    c.add(
      tube(
        [
          [-0.42, 0.02, s * 0.14],
          [0.36, 0.02, s * 0.14],
          [0.52, 0.09, s * 0.14],
          [0.5, 0.2, s * 0.14],
        ],
        0.016,
        12,
        6
      ),
      "#3a3f4c",
      iron
    );
  for (const z of [-0.12, 0, 0.12])
    c.add(block(0.82, 0.026, 0.1, 0.01), "#c23b30", red, {
      at: [0, 0.13, z],
    });
  for (const x of [-0.28, 0.24])
    c.add(block(0.045, 0.12, 0.32, 0.01), "#8a5a34", wood, { at: [x, 0.02, 0] });
  c.add(
    tube(
      [
        [0.5, 0.2, -0.13],
        [0.72, 0.1, -0.02],
        [0.86, 0.02, 0.1],
        [0.72, 0, 0.24],
      ],
      0.01,
      12,
      5
    ),
    "#e2cfa0",
    felt
  );
  c.add(
    sculpt(
      egg(0, 0, 0, 0.3, 0.05, 0.13),
      [-0.33, -0.06, -0.15, 0.33, 0.07, 0.15],
      0.045
    ),
    SNOW,
    felt,
    { at: [-0.12, 0.17, 0], pile: 0.8 }
  );
  return c;
}

/** Long johns, frozen as stiff as a board. */
function washing(): Craft {
  const c = new Craft();
  for (const x of [0, 2.5]) {
    c.add(rod(0.035, 0.028, 1.5, 7), "#5e4a3c", bare, { at: [x, 0, 0] });
    c.add(ball(0.07, 8), SNOW, felt, {
      at: [x, 1.52, 0],
      size: [1, 0.55, 1],
      pile: 0.8,
    });
  }
  const line: [number, number, number][] = [
    [0, 1.42, 0],
    [1.25, 1.3, 0],
    [2.5, 1.42, 0],
  ];
  c.add(tube(line, 0.008, 12, 5), "#d8cdb4", felt);
  const johns = (color: string): Craft => {
    const j = new Craft();
    j.add(block(0.34, 0.3, 0.05, 0.022), color, cloth, { at: [0, -0.3, 0] });
    for (const s of [-1, 1]) {
      j.add(block(0.15, 0.48, 0.05, 0.022), color, cloth, {
        at: [s * 0.1, -0.74, 0],
        turn: [0, 0, s * 0.07],
      });
      j.add(ball(0.014, 6), "#e0a94c", wood, { at: [s * 0.13, 0.01, 0.02] });
    }
    return j;
  };
  c.take(johns("#b8443a"), { at: [0.55, 1.37, 0], bend: 0.22 });
  c.take(johns("#d9cfb8"), { at: [1.1, 1.32, 0], bend: 0.22, size: 0.8 });
  const sock = (color: string) => {
    const k = new Craft();
    k.add(block(0.1, 0.3, 0.045, 0.02), color, knit, { at: [0, -0.3, 0] });
    k.add(block(0.2, 0.09, 0.045, 0.02), color, knit, { at: [0.05, -0.37, 0] });
    return k;
  };
  c.take(sock("#4f7f8a"), { at: [1.62, 1.33, 0], bend: 0.3 });
  c.take(sock("#8a5a8c"), { at: [1.98, 1.37, 0], bend: 0.3 });
  return c;
}

function postBox(): Craft {
  const c = new Craft();
  c.add(rod(0.035, 0.035, 0.62, 7), "#5e4a3c", bare);
  c.add(
    curvy(
      [
        [0.12, 0],
        [0.125, 0.02],
        [0.125, 0.24],
        [0.1, 0.32],
        [0.005, 0.34],
      ],
      12,
      16
    ),
    "#c23b30",
    { ...paint, rough: 0.3 },
    { at: [0, 0.58, 0] }
  );
  c.add(block(0.13, 0.022, 0.02, 0.004), "#2a1a18", paint, {
    at: [0, 0.79, 0.112],
  });
  c.add(ball(0.125, 9), SNOW, felt, {
    at: [0, 0.91, 0],
    size: [1, 0.4, 1],
    pile: 0.9,
  });
  return c;
}

/** Where a lamp burns out of doors. */
export const GLOWS: readonly Glow[] = [
  ...POOLS.slice(0, 2).map(
    ([x, y, z]): Glow => ({
      at: [x + 0.45, y - 0.06, z],
      size: 2.9,
      power: 0.6,
      hang: 0.11,
    })
  ),
  ...POOLS.slice(2).map(
    ([x, , z]): Glow => ({
      at: [x, groundAt(x, z) + 0.45, z],
      size: 1.25,
      power: 0.5,
    })
  ),
  { at: [-13.5, 1.0, -6], size: 3.4, power: 0.3 },
  { at: [-9.8, 0.9, -6], size: 2.8, power: 0.28 },
  { at: [25.2, 0.9, -6], size: 3.2, power: 0.3 },
  { at: [29.5, 0.8, -6], size: 3.4, power: 0.28 },
];

export function buildOutside(): Craft {
  const c = new Craft();
  const roll = dice(11);
  hill(c, -17, 1.3, 2.6, 0.16, "#5a74ac", -45, 64);
  const mid = hill(c, -11, 0.2, 1.6, 0.21, "#8098c8", -38, 56);
  const near = hill(c, -6, -0.5, 0.75, 0.24, "#a9bce0", -30, 48);
  garden(c);
  for (let i = 0; i < 26; i += 1) {
    const x = -34 + i * 3.5 + roll() * 2;
    c.take(tree(1.7 + roll() * 1.3, i + 3, false), {
      at: [x, mid(x) - 0.25, -11.3],
    });
  }
  for (const [x, w, h, s] of [
    [-13.5, 2.2, 1.9, 1],
    [-9.8, 1.7, 1.5, 2],
    [25.2, 2.1, 1.8, 3],
    [29.5, 2.5, 1.6, 4],
  ] as const)
    c.take(cottage(w, h, s), { at: [x, near(x) - 0.45, -7] });
  for (const [x, z, t] of [
    [-3.4, -3.2, 3.9],
    [-6.3, -2, 4.9],
    [-9.6, -3.4, 3.8],
    [-13, -1.6, 5],
    [21.6, -3.1, 4.1],
    [24.9, -1.8, 5.3],
    [28.6, -3, 3.9],
    [32, -2, 4.7],
    [-17, -3, 4.2],
    [36, -2.6, 5],
  ] as const)
    c.take(tree(t, Math.round(x * 3 + 100), true), {
      at: [x, groundAt(x, z), z],
      turn: [0, x, 0],
      bend: 0.032,
    });
  return c;
}
