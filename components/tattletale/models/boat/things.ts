import { BufferAttribute, BufferGeometry, Color } from "three";
import {
  ball,
  block,
  brass,
  china,
  cloth,
  Craft,
  curvy,
  felt,
  leather,
  paint,
  ring,
  rod,
  rubber,
  tube,
  turned,
  wood,
  type Stuff,
} from "../../craft/mesh";
import { egg, limb, melt, sculpt } from "../../craft/sculpt";
import type { KindId } from "@/lib/tattletale/types";
import type { Model } from "../things";

/**
 * What only the boat has. Each stands on y 0 and faces you, and is known by
 * its outline alone.
 */
export type Aboard = Extract<
  KindId,
  | "lifebelt"
  | "lantern"
  | "rope"
  | "deckchair"
  | "hat"
  | "pelican"
  | "spyglass"
  | "accordion"
>;

const PI = Math.PI;
const GILT = "#dca94c";
const gloss: Stuff = { ...paint, rough: 0.25 };
const oiled: Stuff = { ...wood, rough: 0.36 };

/** Painted, point by point. */
function tint(
  g: BufferGeometry,
  how: (x: number, y: number, z: number) => string
): BufferGeometry {
  const p = g.getAttribute("position");
  const out = new Float32Array(p.count * 3);
  const c = new Color();
  for (let i = 0; i < p.count; i += 1)
    c.set(how(p.getX(i), p.getY(i), p.getZ(i))).toArray(out, i * 3);
  return g.setAttribute("color", new BufferAttribute(out, 3));
}

const lifebelt = (): Model => {
  const c = new Craft();
  const r = 0.243;
  // Red and white in eight, each a little fuller in its middle.
  for (let i = 0; i < 8; i += 1) {
    const isBand = i % 2 === 1;
    const wide = isBand ? 0.3 : PI / 2 - 0.3;
    const mid = (Math.floor(i / 2) * PI) / 2 + (isBand ? PI / 4 : 0);
    const way = Array.from({ length: 7 }, (_, k) => {
      const a = mid + (k / 6 - 0.5) * wide;
      return [Math.cos(a) * r, Math.sin(a) * r, 0] as const;
    });
    c.add(
      tube(way, isBand ? 0.101 : 0.097, 12, 14),
      isBand ? "#f7efdc" : "#dc4330",
      isBand ? cloth : gloss,
      { at: [0, 0.35, 0], size: [1, 1, 0.86] }
    );
  }
  // A rope round it, caught at each band.
  for (let i = 0; i < 4; i += 1) {
    const a = PI / 4 + (i * PI) / 2;
    const b = a + PI / 2;
    const on = (t: number, out: number) =>
      [
        Math.cos(a + (b - a) * t) * out,
        0.35 + Math.sin(a + (b - a) * t) * out,
        0.02,
      ] as const;
    c.add(
      tube(
        [
          on(0, 0.335),
          on(0.25, 0.35),
          on(0.5, 0.342),
          on(0.75, 0.35),
          on(1, 0.335),
        ],
        0.011,
        14,
        6
      ),
      "#e9cf94",
      felt
    );
    c.add(ball(0.022, 8), "#e9cf94", felt, {
      at: [Math.cos(a) * 0.338, 0.35 + Math.sin(a) * 0.338, 0.02],
    });
  }
  return {
    craft: c.upright(wood.is),
    eyes: [0.592, 0.083, 0.07],
    lid: "#dc4330",
  };
};

const lantern = (): Model => {
  const c = new Craft();
  c.add(
    curvy(
      [
        [0.155, 0],
        [0.165, 0.02],
        [0.15, 0.06],
        [0.115, 0.085],
      ],
      10,
      24
    ),
    GILT,
    brass
  );
  c.add(
    curvy(
      [
        [0.095, 0],
        [0.122, 0.06],
        [0.12, 0.14],
        [0.085, 0.215],
      ],
      14,
      24
    ),
    "#ffd894",
    { ...china, rough: 0.12 },
    { at: [0, 0.085, 0], glow: 1.15 }
  );
  c.add(
    curvy(
      [
        [0.14, 0],
        [0.135, 0.03],
        [0.07, 0.07],
        [0.06, 0.1],
        [0.075, 0.115],
        [0.02, 0.13],
      ],
      14,
      24
    ),
    GILT,
    brass,
    { at: [0, 0.3, 0] }
  );
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * PI * 2 + PI / 6;
    c.add(rod(0.008, 0.008, 0.23, 6), GILT, brass, {
      at: [Math.sin(a) * 0.14, 0.075, Math.cos(a) * 0.14],
    });
  }
  c.add(ring(0.14, 0.009), GILT, brass, {
    at: [0, 0.115, 0],
    turn: [PI / 2, 0, 0],
  });
  // A handle, fallen a bit to one side.
  c.add(
    tube(
      [
        [-0.142, 0.31, 0],
        [-0.13, 0.42, -0.01],
        [0.0, 0.485, -0.02],
        [0.13, 0.42, -0.01],
        [0.142, 0.31, 0],
      ],
      0.011,
      18,
      7
    ),
    "#8a5230",
    oiled
  );
  return { craft: c.upright(wood.is), eyes: [0.2, 0.118, 0.052], lid: GILT };
};

const rope = (): Model => {
  const c = new Craft();
  const hemp: Stuff = { ...cloth, rough: 0.92 };
  // One rope, wound: each turn lies on the last, nearly.
  const way: [number, number, number][] = [];
  const turns = 4;
  for (let i = 0; i <= turns * 12; i += 1) {
    const t = i / (turns * 12);
    const a = t * turns * PI * 2;
    const r = 0.253 - t * 0.045 + Math.sin(i * 1.7) * 0.004;
    way.push([Math.sin(a) * r, 0.055 + t * 0.262, Math.cos(a) * r * 0.94]);
  }
  const g = tube(way, 0.053, 190, 9);
  const uv = g.getAttribute("uv");
  const light = new Color("#dcb878");
  const dark = new Color("#a87c42");
  const k = new Color();
  const out = new Float32Array(uv.count * 3);
  for (let i = 0; i < uv.count; i += 1) {
    // The lay of it: strands go round as they go along.
    const s = Math.sin((uv.getX(i) * 3 + uv.getY(i) * 110) * PI * 2);
    k.lerpColors(dark, light, 0.5 + s * 0.5).toArray(out, i * 3);
  }
  g.setAttribute("color", new BufferAttribute(out, 3));
  c.add(g, "#ffffff", hemp);
  // The end comes over the top and down the front, whipped with red.
  c.add(
    tube(
      [
        [-0.17, 0.3, 0.08],
        [-0.14, 0.375, 0.16],
        [-0.17, 0.3, 0.29],
        [-0.2, 0.12, 0.31],
        [-0.19, 0.04, 0.34],
      ],
      0.042,
      20,
      9
    ),
    "#d0a866",
    hemp
  );
  c.add(
    tube(
      [
        [-0.197, 0.13, 0.312],
        [-0.198, 0.075, 0.318],
      ],
      0.048,
      3,
      9
    ),
    "#c8402e",
    felt
  );
  return {
    craft: c.upright(wood.is),
    eyes: [0.2, 0.292, 0.06],
    lid: "#dcb878",
  };
};

const deckchair = (): Model => {
  const c = new Craft();
  const oak = "#c08046";
  // Two frames crossed, and cloth slung between them.
  const bar = (
    a: readonly [number, number, number],
    b: readonly [number, number, number],
    r = 0.022
  ) => c.add(tube([a, b], r, 3, 8), oak, oiled);
  for (const s of [-1, 1]) {
    bar([s * 0.31, 0.02, 0.28], [s * 0.31, 0.97, -0.3], 0.025);
    bar([s * 0.27, 0.02, -0.26], [s * 0.27, 0.46, 0.27], 0.022);
    c.add(ball(0.03, 9), GILT, brass, {
      at: [s * 0.325, 0.29, 0.05],
      size: [0.6, 1, 1],
    });
    c.add(ball(0.034, 9), oak, oiled, { at: [s * 0.31, 0.975, -0.3] });
  }
  bar([-0.31, 0.95, -0.29], [0.31, 0.95, -0.29]);
  bar([-0.27, 0.44, 0.25], [0.27, 0.44, 0.25]);
  bar([-0.31, 0.1, 0.23], [0.31, 0.1, 0.23], 0.018);
  const path = [
    [0.955, -0.262],
    [0.8, -0.215],
    [0.62, -0.14],
    [0.45, -0.035],
    [0.36, 0.08],
    [0.375, 0.19],
    [0.45, 0.276],
  ] as const;
  const STRIPES = [
    "#f6ead0",
    "#e9a23c",
    "#f6ead0",
    "#2f7a8a",
    "#f6ead0",
    "#e9a23c",
    "#f6ead0",
  ];
  STRIPES.forEach((color, i) => {
    const w = 0.5 / STRIPES.length;
    const g = new BufferGeometry();
    const pos: number[] = [];
    const index: number[] = [];
    const n = 18;
    const at = (t: number) => {
      const k = t * (path.length - 1);
      const j = Math.min(path.length - 2, Math.floor(k));
      const f = k - j;
      const s = f * f * (3 - 2 * f) * 0.35 + f * 0.65;
      return [
        path[j][0] + (path[j + 1][0] - path[j][0]) * s,
        path[j][1] + (path[j + 1][1] - path[j][1]) * s,
      ];
    };
    for (let r = 0; r <= n; r += 1) {
      const [y, z] = at(r / n);
      const sag = Math.sin((r / n) * PI) * 0.018;
      for (const e of [0, 1]) {
        const x = -0.25 + (i + e) * w;
        pos.push(x, y - sag * Math.cos(x * 6), z - sag * Math.cos(x * 6));
      }
      if (r) {
        const o = r * 2;
        index.push(o - 2, o, o + 1, o - 2, o + 1, o - 1);
      }
    }
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute(
      "uv",
      new BufferAttribute(
        new Float32Array(
          Array.from({ length: (n + 1) * 2 }, (_, k) => [
            (i + (k % 2)) * w,
            Math.floor(k / 2) / n,
          ]).flat()
        ),
        2
      )
    );
    g.setIndex(index);
    g.computeVertexNormals();
    c.add(g, color, cloth);
  });
  // A pillow on a strap, where a head goes.
  c.add(
    sculpt(
      (x, y, z) =>
        Math.hypot(
          Math.max(0, Math.abs(x) - 0.17),
          Math.max(0, Math.abs(y) - 0.02),
          z * 1.3
        ) - 0.046,
      [-0.25, -0.1, -0.08, 0.25, 0.1, 0.08],
      0.022
    ),
    "#dc4b38",
    felt,
    { at: [0, 0.79, -0.165], turn: [-0.42, 0, 0] }
  );
  return {
    craft: c.upright(wood.is),
    eyes: [0.795, -0.11, 0.07],
    lid: "#dc4b38",
  };
};

const hat = (): Model => {
  const c = new Craft();
  const navy = "#22335c";
  c.add(
    turned(
      [
        [0.005, 0],
        [0.13, 0],
        [0.135, 0.018],
        [0.06, 0.035],
        [0.022, 0.06],
        [0.026, 0.14],
        [0.02, 0.22],
        [0.07, 0.25],
      ],
      20
    ),
    "#a8683a",
    oiled
  );
  // White on top, and as wide as the sea.
  c.add(
    sculpt(
      (x, y, z) => {
        const r = Math.hypot(x, z * 1.04);
        const top = 0.475 + z * 0.05 - r * 0.06;
        return (
          Math.max(
            Math.hypot(
              Math.max(0, r - 0.13),
              Math.max(0, Math.abs(y - top + 0.045) - 0.01)
            ) - 0.055,
            0.36 - y
          ) * 0.8
        );
      },
      [-0.23, 0.33, -0.23, 0.23, 0.54, 0.23],
      0.021
    ),
    "#fbf5e6",
    felt
  );
  c.add(rod(0.142, 0.152, 0.085, 28), navy, felt, { at: [0, 0.285, 0] });
  c.add(ring(0.151, 0.008), GILT, brass, {
    at: [0, 0.3, 0],
    turn: [PI / 2, 0, 0],
  });
  // The peak, polished.
  c.add(
    sculpt(
      (x, y, z) =>
        Math.max(
          Math.hypot(x, z) - 0.21,
          -(z - 0.075),
          Math.abs(y - 0.29 + (z - 0.1) * 0.42) - 0.008
        ) * 0.75,
      [-0.22, 0.2, 0.06, 0.22, 0.34, 0.24],
      0.016
    ),
    "#161c2c",
    { ...rubber, rough: 0.12 }
  );
  // An anchor; it says who is in charge.
  const z = 0.185;
  c.add(ball(0.03, 12), GILT, brass, {
    at: [0, 0.432, z - 0.008],
    size: [1.1, 1.25, 0.35],
  });
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i += 1)
      c.add(ball(0.013, 7), GILT, brass, {
        at: [s * (0.04 + i * 0.013), 0.41 + i * 0.016, z - 0.012 - i * 0.004],
        size: [1.4, 0.8, 0.5],
      });
  return { craft: c.upright(wood.is), eyes: [0.335, 0.148, 0.056], lid: navy };
};

const pelican = (): Model => {
  const c = new Craft();
  const white = "#fbf3e6";
  c.add(
    tint(
      sculpt(
        melt(
          0.07,
          egg(0, 0.36, -0.02, 0.235, 0.235, 0.2),
          limb(0, 0.5, 0.02, 0.11, 0, 0.73, -0.01, 0.07),
          egg(0, 0.81, 0.05, 0.1, 0.095, 0.1),
          egg(0, 0.27, -0.22, 0.1, 0.06, 0.1)
        ),
        [-0.29, 0.08, -0.35, 0.29, 0.94, 0.24],
        0.022
      ),
      (_, y) => (y > 0.72 ? "#fff6e0" : y < 0.24 ? "#f0dcc4" : "#ffffff")
    ),
    white,
    felt
  );
  // Wings, folded, with a dark edge.
  for (const s of [-1, 1]) {
    c.add(
      sculpt(
        egg(0, 0, 0, 0.06, 0.2, 0.15),
        [-0.09, -0.23, -0.18, 0.09, 0.23, 0.18],
        0.022
      ),
      "#efe3d2",
      felt,
      { at: [s * 0.225, 0.37, -0.01], turn: [0, 0, s * 0.2] }
    );
    for (let i = 0; i < 3; i += 1)
      c.add(ball(0.05, 9), "#4a4650", felt, {
        at: [s * (0.235 + i * 0.008), 0.24 - i * 0.025, 0.05 - i * 0.05],
        size: [0.55, 1.3, 0.7],
        turn: [0, 0, s * 0.2],
      });
  }
  // The bill: as long as it is, and a bag under it for what may turn up.
  c.add(
    sculpt(
      melt(
        0.04,
        limb(0, 0.77, 0.14, 0.05, 0, 0.45, 0.27, 0.016),
        egg(0, 0.585, 0.17, 0.066, 0.12, 0.06)
      ),
      [-0.1, 0.4, 0.06, 0.1, 0.85, 0.32],
      0.018
    ),
    "#f2a63a",
    { ...rubber, rough: 0.4 }
  );
  c.add(
    tube(
      [
        [0, 0.79, 0.185],
        [0, 0.62, 0.262],
        [0, 0.455, 0.298],
        [0, 0.432, 0.285],
      ],
      [0.034, 0.028, 0.02, 0.012],
      14,
      9
    ),
    "#e07a30",
    gloss
  );
  for (let i = 0; i < 4; i += 1)
    c.add(rod(0.016, 0.002, 0.1, 6), white, felt, {
      at: [(i - 1.5) * 0.02, 0.88, -0.02 - i * 0.008],
      turn: [-0.5 - i * 0.12, 0, (1.5 - i) * 0.3],
    });
  for (const s of [-1, 1]) {
    c.add(rod(0.02, 0.022, 0.15, 8), "#e88a34", gloss, {
      at: [s * 0.1, 0.01, 0.02],
    });
    c.add(
      sculpt(
        (x, y, z) =>
          Math.max(
            Math.hypot(x / (0.55 + z * 3.2), (z - 0.05) * 0.9) - 0.1,
            Math.abs(y - 0.016) - 0.014
          ) * 0.5,
        [-0.13, -0.005, -0.07, 0.13, 0.045, 0.19],
        0.017
      ),
      "#f2a63a",
      gloss,
      { at: [s * 0.11, 0, 0.03], turn: [0, s * 0.3, 0] }
    );
  }
  return {
    craft: c.upright(wood.is),
    eyes: [0.845, 0.137, 0.058],
    lid: "#fff6e0",
  };
};

const spyglass = (): Model => {
  const c = new Craft();
  const oak = "#a8683a";
  const top = [0, 1.06, 0] as const;
  for (const [x, z] of [
    [-0.27, 0.14],
    [0.27, 0.14],
    [0.0, -0.26],
  ]) {
    c.add(
      tube(
        [
          [x * 0.18, 1.04, z * 0.18],
          [x * 0.62, 0.5, z * 0.62],
          [x, 0.03, z],
        ],
        [0.03, 0.026, 0.017],
        8,
        8
      ),
      oak,
      oiled
    );
    c.add(rod(0.006, 0.02, 0.07, 8), GILT, brass, { at: [x, 0, z] });
    c.add(ball(0.032, 9), GILT, brass, {
      at: [x * 0.6, 0.52, z * 0.6],
      size: [1, 0.7, 1],
    });
  }
  c.add(
    turned(
      [
        [0.06, 0],
        [0.075, 0.02],
        [0.04, 0.05],
        [0.045, 0.13],
      ],
      16
    ),
    GILT,
    brass,
    { at: [0, 1.0, 0] }
  );
  // The glass, pointed at whatever it was.
  const g = new Craft();
  g.add(
    turned(
      [
        [0.03, -0.36],
        [0.052, -0.355],
        [0.052, -0.33],
        [0.036, -0.32],
        [0.04, -0.2],
        [0.054, -0.195],
        [0.055, -0.17],
        [0.05, -0.165],
      ],
      20
    ),
    GILT,
    brass
  );
  g.add(
    rod(0.062, 0.075, 0.34, 22),
    "#7a2f2a",
    { ...leather, rough: 0.5 },
    {
      at: [0, -0.165, 0],
    }
  );
  for (const y of [-0.165, 0.0, 0.16])
    g.add(
      rod(0.072 + (y + 0.165) * 0.04, 0.074 + (y + 0.165) * 0.04, 0.03, 22),
      GILT,
      brass,
      { at: [0, y, 0] }
    );
  g.add(
    turned(
      [
        [0.078, 0.18],
        [0.08, 0.3],
        [0.1, 0.31],
        [0.102, 0.36],
        [0.088, 0.362],
        [0.086, 0.345],
        [0.002, 0.34],
      ],
      24
    ),
    GILT,
    brass
  );
  g.add(
    rod(0.084, 0.084, 0.006, 22),
    "#9fd0dc",
    { ...china, rough: 0.05 },
    {
      at: [0, 0.345, 0],
      glow: 0.12,
    }
  );
  c.take(g, { at: [top[0], 1.235, top[2] + 0.02], turn: [0.25, 0, -1.12] });
  return {
    craft: c.upright(wood.is),
    eyes: [1.245, 0.1, 0.052],
    lid: "#7a2f2a",
  };
};

const accordion = (): Model => {
  const c = new Craft();
  const red = "#c23a34";
  // Bellows: folds of card, a cream edge to each.
  const n = 9;
  for (let i = 0; i < n; i += 1) {
    const x = (i / (n - 1) - 0.5) * 0.25;
    const arc = (1 - Math.pow((i / (n - 1) - 0.5) * 2, 2)) * 0.018;
    c.add(
      block(0.026, 0.36, 0.2, 0.012),
      i % 2 ? "#f2e6c8" : "#2b3a5e",
      i % 2 ? cloth : leather,
      {
        at: [x, 0.03 + arc, 0],
        size: i % 2 ? [0.5, 1.03, 1.06] : 1,
        turn: [0, 0, -(i / (n - 1) - 0.5) * 0.24],
      }
    );
  }
  for (const s of [-1, 1]) {
    c.add(block(0.115, 0.42, 0.235, 0.03), red, gloss, {
      at: [s * 0.188, 0, 0],
      turn: [0, 0, -s * 0.12],
    });
    c.add(block(0.122, 0.022, 0.242, 0.008), GILT, brass, {
      at: [s * 0.21, 0.36, 0],
      turn: [0, 0, -s * 0.12],
    });
    c.add(block(0.122, 0.022, 0.242, 0.008), GILT, brass, {
      at: [s * 0.172, 0.05, 0],
      turn: [0, 0, -s * 0.12],
    });
  }
  // Keys down one side, buttons down the other.
  for (let i = 0; i < 7; i += 1) {
    const k = 0.1 + i * 0.037;
    const x = 0.176 + k * 0.118;
    c.add(block(0.062, 0.031, 0.02, 0.005), "#fbf5e6", china, {
      at: [x + 0.018, k, 0.122],
      turn: [0, 0, -0.12],
    });
    if (i % 3 !== 2)
      c.add(block(0.034, 0.016, 0.018, 0.004), "#1c1a20", china, {
        at: [x + 0.004, k + 0.024, 0.134],
        turn: [0, 0, -0.12],
      });
  }
  for (let i = 0; i < 5; i += 1)
    for (const d of [0, 1]) {
      const k = 0.115 + i * 0.05 + d * 0.02;
      c.add(ball(0.0125, 8), "#fbf5e6", china, {
        at: [-0.172 - k * 0.118 - 0.022 + d * 0.042, k, 0.12],
      });
    }
  // A strap over the top.
  c.add(
    tube(
      [
        [-0.2, 0.41, 0],
        [-0.1, 0.442, 0],
        [0.1, 0.442, 0],
        [0.2, 0.41, 0],
      ],
      0.016,
      12,
      6
    ),
    "#8a5230",
    leather,
    { size: [1, 1, 1.6] }
  );
  return {
    craft: c.upright(wood.is),
    eyes: [0.285, 0.112, 0.056],
    lid: "#2b3a5e",
  };
};

export const BOAT_MODELS: Readonly<Record<Aboard, () => Model>> = {
  lifebelt,
  lantern,
  rope,
  deckchair,
  hat,
  pelican,
  spyglass,
  accordion,
};
