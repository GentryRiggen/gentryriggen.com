import type { KindId } from "@/lib/tattletale/types";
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
  felt,
  iron,
  knit,
  leather,
  paint,
  paper,
  ring,
  rod,
  rubber,
  turned,
  tube,
  wood,
} from "../craft/mesh";
import { egg, limb, melt, press, sculpt } from "../craft/sculpt";
import { BOAT_MODELS } from "./boat/things";

/**
 * The twenty-four things you can be. Each stands on y 0, faces you, and has a
 * shape you would know in the dark.
 */

export interface Model {
  craft: Craft;
  /** Where your eyes are when you are one: height, forward, half the gap. */
  eyes: readonly [number, number, number];
  /** Colour of the lids. */
  lid: string;
}

const PI = Math.PI;

const chair = (): Model => {
  const c = new Craft();
  const oak = "#a8683a";
  for (const x of [-0.2, 0.2]) {
    c.add(
      tube(
        [
          [x, 0.02, 0.19],
          [x * 0.96, 0.3, 0.185],
          [x * 0.9, 0.5, 0.17],
        ],
        [0.024, 0.034, 0.03],
        6
      ),
      oak,
      wood
    );
    c.add(
      tube(
        [
          [x * 1.06, 0.02, -0.2],
          [x, 0.5, -0.16],
          [x * 1.02, 0.98, -0.23],
        ],
        [0.024, 0.033, 0.026],
        9
      ),
      oak,
      wood
    );
    c.add(ball(0.036, 8), oak, wood, { at: [x * 1.02, 1, -0.235] });
  }
  c.add(
    tube(
      [
        [-0.19, 0.2, 0.185],
        [0.19, 0.2, 0.185],
      ],
      0.017,
      3,
      6
    ),
    oak,
    wood
  );
  c.add(
    tube(
      [
        [-0.2, 0.24, 0.17],
        [-0.2, 0.24, -0.17],
      ],
      0.016,
      3,
      6
    ),
    oak,
    wood
  );
  c.add(
    tube(
      [
        [0.2, 0.24, 0.17],
        [0.2, 0.24, -0.17],
      ],
      0.016,
      3,
      6
    ),
    oak,
    wood
  );
  c.add(block(0.5, 0.055, 0.45, 0.025), oak, wood, { at: [0, 0.48, 0] });
  c.add(block(0.44, 0.075, 0.39, 0.036), "#c4473a", felt, {
    at: [0, 0.525, 0.005],
  });
  for (const [y, h] of [
    [0.66, 0.065],
    [0.8, 0.075],
  ])
    c.add(
      tube(
        [
          [-0.2, y, -0.19],
          [0, y + 0.012, -0.235],
          [0.2, y, -0.19],
        ],
        h / 2,
        8,
        6
      ),
      oak,
      wood,
      { size: [1, 1, 1] }
    );
  c.add(
    tube(
      [
        [-0.22, 0.95, -0.22],
        [0, 0.99, -0.265],
        [0.22, 0.95, -0.22],
      ],
      [0.045, 0.06, 0.045],
      10,
      8
    ),
    oak,
    wood
  );
  return { craft: c, eyes: [0.95, -0.2, 0.075], lid: oak };
};

const lamp = (): Model => {
  const c = new Craft();
  c.add(
    curvy(
      [
        [0.01, 0],
        [0.19, 0.005],
        [0.18, 0.045],
        [0.07, 0.075],
        [0.03, 0.12],
      ],
      12
    ),
    "#b98a3e",
    brass
  );
  c.add(rod(0.02, 0.016, 1.12), "#b98a3e", brass, { at: [0, 0.1, 0] });
  for (const y of [0.42, 0.78])
    c.add(ball(0.034, 10), "#b98a3e", brass, {
      at: [0, y, 0],
      size: [1, 0.6, 1],
    });
  // The shade is the light: it glows when it is lit.
  c.add(
    turned(
      [
        [0.27, 1.16],
        [0.262, 1.2],
        [0.17, 1.58],
        [0.155, 1.62],
      ],
      26
    ),
    "#e8a64c",
    cloth,
    { glow: 0.95 }
  );
  c.add(ring(0.268, 0.014), "#8d3a2c", cloth, {
    at: [0, 1.17, 0],
    turn: [PI / 2, 0, 0],
    glow: 0.25,
  });
  c.add(ring(0.158, 0.012), "#8d3a2c", cloth, {
    at: [0, 1.61, 0],
    turn: [PI / 2, 0, 0],
    glow: 0.25,
  });
  for (let i = 0; i < 20; i += 1) {
    const a = (i / 20) * PI * 2;
    c.add(rod(0.005, 0.009, 0.055, 5), "#8d3a2c", felt, {
      at: [Math.sin(a) * 0.268, 1.1, Math.cos(a) * 0.268],
      glow: 0.2,
    });
  }
  c.add(
    tube(
      [
        [0.05, 1.2, 0.05],
        [0.055, 1.05, 0.07],
        [0.05, 0.98, 0.06],
      ],
      0.005,
      5,
      5
    ),
    "#d9c9a0",
    felt
  );
  c.add(ball(0.017, 8), "#d9c9a0", wood, { at: [0.05, 0.97, 0.06] });
  return { craft: c, eyes: [1.38, 0.215, 0.07], lid: "#d99a48" };
};

const teapot = (): Model => {
  const c = new Craft();
  const glaze = "#3f7fa0";
  c.add(
    curvy(
      [
        [0.005, 0],
        [0.11, 0.005],
        [0.12, 0.02],
        [0.185, 0.1],
        [0.2, 0.175],
        [0.155, 0.265],
        [0.09, 0.292],
      ],
      18,
      26
    ),
    glaze,
    china
  );
  c.add(
    curvy(
      [
        [0.1, 0.285],
        [0.095, 0.302],
        [0.055, 0.335],
        [0.018, 0.342],
      ],
      8,
      22
    ),
    glaze,
    china
  );
  c.add(ball(0.025, 10), "#f0e4c8", china, { at: [0, 0.362, 0] });
  c.add(
    tube(
      [
        [0.15, 0.12, 0],
        [0.225, 0.15, 0],
        [0.245, 0.235, 0],
        [0.295, 0.27, 0],
      ],
      [0.046, 0.034, 0.024, 0.021],
      14,
      10
    ),
    glaze,
    china
  );
  c.add(
    tube(
      [
        [-0.15, 0.24, 0],
        [-0.255, 0.265, 0],
        [-0.275, 0.16, 0],
        [-0.17, 0.095, 0],
      ],
      0.019,
      16,
      8
    ),
    glaze,
    china
  );
  c.add(ring(0.199, 0.006), "#f0e4c8", china, {
    at: [0, 0.18, 0],
    turn: [PI / 2, 0, 0],
  });
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * PI * 2;
    c.add(ball(0.019, 8), "#f0e4c8", china, {
      at: [Math.sin(a) * 0.186, 0.12, Math.cos(a) * 0.186],
      size: [1, 1, 0.35],
      turn: [0, a, 0],
    });
  }
  return { craft: c, eyes: [0.215, 0.175, 0.052], lid: glaze };
};

const umbrellas = (): Model => {
  const c = new Craft();
  c.add(
    curvy(
      [
        [0.01, 0],
        [0.15, 0.005],
        [0.155, 0.05],
        [0.14, 0.25],
        [0.165, 0.48],
        [0.178, 0.5],
        [0.16, 0.495],
        [0.14, 0.4],
      ],
      18,
      24
    ),
    "#2f6a62",
    china
  );
  for (const y of [0.08, 0.44])
    c.add(ring(y < 0.2 ? 0.152 : 0.164, 0.009), "#c79a46", brass, {
      at: [0, y, 0],
      turn: [PI / 2, 0, 0],
    });
  const one = (
    x: number,
    z: number,
    lean: number,
    color: string,
    top: number
  ) => {
    c.add(rod(0.016, 0.046, 0.42, 8), color, cloth, {
      at: [x, 0.33, z],
      turn: [0, 0, lean],
    });
    const [dx, dy] = [-Math.sin(lean), Math.cos(lean)];
    const at = (k: number): [number, number, number] => [
      x + dx * k,
      0.33 + dy * k,
      z,
    ];
    c.add(tube([at(0.4), at(0.46), at(top)], 0.009, 5, 6), "#8a5a34", wood);
    const e = at(top);
    c.add(
      tube(
        [
          e,
          [e[0], e[1] + 0.05, z],
          [e[0] + 0.045, e[1] + 0.075, z],
          [e[0] + 0.075, e[1] + 0.03, z],
        ],
        0.013,
        10,
        7
      ),
      "#8a5a34",
      wood
    );
  };
  one(-0.055, 0, 0.16, "#c0483c", 0.52);
  one(0.05, -0.03, -0.12, "#e0b04c", 0.55);
  one(0.01, 0.055, 0.02, "#40536e", 0.47);
  return { craft: c, eyes: [0.28, 0.142, 0.055], lid: "#2f6a62" };
};

const plant = (): Model => {
  const c = new Craft();
  c.add(
    curvy(
      [
        [0.01, 0],
        [0.13, 0.004],
        [0.14, 0.05],
        [0.19, 0.27],
        [0.215, 0.285],
        [0.215, 0.33],
        [0.19, 0.33],
        [0.185, 0.3],
      ],
      16,
      24
    ),
    "#bb5a34",
    clay
  );
  c.add(ball(0.18, 12), "#3a251a", felt, {
    at: [0, 0.285, 0],
    size: [1, 0.18, 1],
  });
  // A rubber plant's big leaves, one at a time up the stem.
  c.add(
    tube(
      [
        [0, 0.28, 0],
        [0.02, 0.6, 0.01],
        [-0.02, 0.98, 0],
      ],
      [0.021, 0.012],
      8,
      7
    ),
    "#5a7a48",
    felt
  );
  for (let i = 0; i < 11; i += 1) {
    const a = i * 2.4;
    const y = 0.42 + i * 0.056;
    const long = 0.31 - i * 0.011;
    const up = 0.35 + i * 0.07;
    const g = sculptLeaf(long, 0.088 - i * 0.002);
    c.add(g, i % 3 ? "#3f7d4d" : "#56965a", felt, {
      at: [Math.sin(a) * 0.015, y, Math.cos(a) * 0.015],
      turn: [0, a, 0],
    });
    c.add(
      tube(
        [
          [0, y, 0],
          [Math.sin(a) * 0.04, y + up * 0.04, Math.cos(a) * 0.04],
        ],
        0.009,
        3,
        5
      ),
      "#5a7a48",
      felt
    );
  }
  return { craft: c, eyes: [0.19, 0.172, 0.06], lid: "#bb5a34" };
};

/** A leaf that rises, and droops at its tip, along z. */
function sculptLeaf(long: number, wide: number) {
  return sculpt(
    (x, y, z) => {
      const t = Math.max(0, Math.min(1, z / long));
      const w = wide * Math.pow(Math.sin(PI * Math.pow(t, 0.72)), 0.8) + 0.004;
      const rise = Math.sin(t * 2.3) * long * 0.42;
      const fold = Math.abs(x) * 0.35;
      const gap = Math.max(-z, z - long, 0);
      return (
        Math.max((Math.abs(x) - w) * 0.8, Math.abs(y - rise - fold) - 0.011) +
        gap * 0.9
      );
    },
    [-wide - 0.03, -0.05, -0.03, wide + 0.03, long * 0.5 + 0.08, long + 0.03],
    0.0165
  );
}

const teddy = (): Model => {
  const c = new Craft();
  const fur = "#b8793f";
  const body = melt(
    0.07,
    egg(0, 0.25, 0, 0.2, 0.23, 0.17),
    egg(0, 0.57, 0.02, 0.185, 0.17, 0.165),
    egg(-0.15, 0.7, 0, 0.066, 0.066, 0.045),
    egg(0.15, 0.7, 0, 0.066, 0.066, 0.045),
    limb(-0.17, 0.39, 0.03, 0.062, -0.27, 0.2, 0.12, 0.068),
    limb(0.17, 0.39, 0.03, 0.062, 0.27, 0.2, 0.12, 0.068),
    limb(-0.12, 0.1, 0.08, 0.088, -0.19, 0.08, 0.27, 0.085),
    limb(0.12, 0.1, 0.08, 0.088, 0.19, 0.08, 0.27, 0.085)
  );
  c.add(
    sculpt(body, [-0.37, -0.03, -0.21, 0.37, 0.79, 0.38], 0.021),
    fur,
    felt
  );
  c.add(
    sculpt(
      melt(0.03, egg(0, 0.525, 0.165, 0.088, 0.07, 0.06)),
      [-0.12, 0.43, 0.08, 0.12, 0.62, 0.25],
      0.016
    ),
    "#e3bf8c",
    felt
  );
  c.add(ball(0.03, 10), "#3a221a", felt, {
    at: [0, 0.56, 0.222],
    size: [1.15, 0.8, 0.7],
  });
  c.add(
    tube(
      [
        [-0.03, 0.505, 0.218],
        [0, 0.492, 0.226],
        [0.03, 0.505, 0.218],
      ],
      0.006,
      6,
      5
    ),
    "#3a221a",
    felt
  );
  for (const s of [-1, 1]) {
    c.add(ball(0.055, 10), "#e3bf8c", felt, {
      at: [s * 0.196, 0.078, 0.347],
      size: [1, 1, 0.28],
    });
    c.add(ball(0.04, 9), "#e3bf8c", felt, {
      at: [s * 0.152, 0.7, 0.036],
      size: [1, 1, 0.35],
    });
  }
  for (const y of [0.17, 0.27, 0.37])
    c.add(
      tube(
        [
          [-0.018, y, 0.172],
          [0.018, y + 0.004, 0.172],
        ],
        0.005,
        3,
        5
      ),
      "#6a3d22",
      felt
    );
  // A bow, a little squashed.
  for (const s of [-1, 1])
    c.add(
      sculpt(
        egg(s * 0.062, 0.425, 0.175, 0.064, 0.042, 0.026),
        [-0.14, 0.37, 0.13, 0.14, 0.48, 0.22],
        0.016
      ),
      "#b23a3a",
      cloth
    );
  c.add(ball(0.024, 8), "#b23a3a", cloth, { at: [0, 0.425, 0.19] });
  return { craft: c, eyes: [0.615, 0.152, 0.072], lid: fur };
};

const stool = (): Model => {
  const c = new Craft();
  const red = "#3d7c86";
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * PI * 2 + PI / 2 - PI / 3;
    const [x, z] = [Math.cos(a), Math.sin(a)];
    c.add(
      tube(
        [
          [x * 0.215, 0.015, z * 0.2],
          [x * 0.11, 0.53, z * 0.1],
        ],
        [0.023, 0.031],
        5,
        9
      ),
      red,
      paint
    );
    const b = a + (PI * 2) / 3;
    c.add(
      tube(
        [
          [x * 0.17, 0.2, z * 0.16],
          [Math.cos(b) * 0.17, 0.2, Math.sin(b) * 0.16],
        ],
        0.013,
        3,
        6
      ),
      red,
      paint
    );
  }
  c.add(
    curvy(
      [
        [0.005, 0.535],
        [0.2, 0.53],
        [0.225, 0.55],
        [0.222, 0.595],
        [0.18, 0.615],
        [0.005, 0.6],
      ],
      14,
      26
    ),
    "#c98f54",
    wood
  );
  return { craft: c, eyes: [0.572, 0.21, 0.07], lid: "#c98f54" };
};

const bin = (): Model => {
  const c = new Craft();
  const cane = "#c79b5c";
  c.add(
    turned(
      [
        [0.005, 0.01],
        [0.145, 0.01],
        [0.192, 0.42],
      ],
      24
    ),
    "#8d6434",
    bare
  );
  // Wicker: canes up, and a few hoops round.
  for (let i = 0; i < 22; i += 1) {
    const a = (i / 22) * PI * 2;
    c.add(
      tube(
        [
          [Math.sin(a) * 0.15, 0.01, Math.cos(a) * 0.15],
          [Math.sin(a) * 0.198, 0.43, Math.cos(a) * 0.198],
        ],
        0.011,
        2,
        5
      ),
      cane,
      bare
    );
  }
  for (let j = 0; j < 7; j += 1)
    c.add(ring(0.158 + j * 0.0068, 0.0095), j % 2 ? cane : "#b2844a", bare, {
      at: [0, 0.05 + j * 0.06, 0],
      turn: [PI / 2, 0, 0],
    });
  c.add(ring(0.203, 0.019), "#a87238", bare, {
    at: [0, 0.43, 0],
    turn: [PI / 2, 0, 0],
  });
  for (const [x, y, z, r] of [
    [-0.07, 0.41, 0.03, 0.075],
    [0.07, 0.4, 0.05, 0.068],
    [0.01, 0.44, -0.05, 0.07],
  ])
    c.add(
      sculpt(
        (a, b, d) =>
          egg(x, y, z, r)(a, b, d) +
          Math.sin(a * 70) * Math.sin(b * 64) * Math.sin(d * 75) * 0.011,
        [x - 0.11, y - 0.11, z - 0.11, x + 0.11, y + 0.11, z + 0.11],
        0.017
      ),
      "#f0e9d8",
      paper
    );
  return { craft: c, eyes: [0.27, 0.187, 0.06], lid: cane };
};

const clock = (): Model => {
  const c = new Craft();
  const w = "#7d3f26";
  c.add(block(0.42, 0.045, 0.2, 0.015), w, wood);
  c.add(
    sculpt(
      (x, y, z) =>
        Math.max(
          Math.hypot(x, Math.max(0, y - 0.215)) -
            0.168 +
            Math.max(0, 0.215 - y) * 0.06,
          Math.abs(z) - 0.075,
          0.035 - y
        ) + 0.004,
      [-0.22, 0, -0.11, 0.22, 0.43, 0.11],
      0.0165
    ),
    w,
    wood
  );
  c.add(
    turned(
      [
        [0.005, 0],
        [0.13, 0],
        [0.13, 0.012],
        [0.005, 0.02],
      ],
      28
    ),
    "#f3ead0",
    china,
    { at: [0, 0.225, 0.075], turn: [PI / 2, 0, 0], glow: 0.06 }
  );
  c.add(ring(0.132, 0.013), "#cfa14e", brass, { at: [0, 0.225, 0.086] });
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * PI * 2;
    c.add(block(0.008, i % 3 ? 0.014 : 0.026, 0.004, 0.001), "#2c1e18", paint, {
      at: [Math.sin(a) * 0.108, 0.225 + Math.cos(a) * 0.108 - 0.008, 0.094],
    });
  }
  c.add(ball(0.03, 10), "#cfa14e", brass, {
    at: [0, 0.415, 0],
    size: [1, 1.2, 1],
  });
  for (const s of [-1, 1])
    c.add(ball(0.022, 8), "#cfa14e", brass, { at: [s * 0.17, 0.012, 0.07] });
  c.add(block(0.011, 0.07, 0.005, 0.002), "#2c1e18", paint, {
    at: [0.014, 0.225, 0.098],
    turn: [0, 0, -0.9],
  });
  c.add(block(0.009, 0.095, 0.005, 0.002), "#2c1e18", paint, {
    at: [0, 0.225, 0.1],
    turn: [0, 0, 0.25],
  });
  return { craft: c, eyes: [0.255, 0.095, 0.05], lid: "#f3ead0" };
};

const books = (): Model => {
  const c = new Craft();
  const rows = [
    ["#8e3030", 0.44, 0.08, 0.3, 0.05],
    ["#2f5d55", 0.4, 0.062, 0.28, -0.11],
    ["#d09a3f", 0.37, 0.095, 0.27, 0.13],
    ["#3a4f78", 0.34, 0.055, 0.25, -0.05],
    ["#a5552f", 0.31, 0.085, 0.24, 0.2],
  ] as const;
  let y = 0;
  for (const [color, w, h, d, turn] of rows) {
    const b = new Craft();
    b.add(block(w, h * 0.16, d, 0.006), color, leather);
    b.add(block(w, h * 0.16, d, 0.006), color, leather, {
      at: [0, h * 0.84, 0],
    });
    b.add(block(w, h * 0.98, 0.02, 0.009), color, leather, {
      at: [0, 0.001, d / 2 - 0.006],
    });
    b.add(block(w - 0.03, h * 0.72, d - 0.035, 0.004), "#eadfc2", paper, {
      at: [0, h * 0.14, -0.008],
    });
    for (const s of [-0.36, 0.36])
      b.add(block(0.014, h * 0.8, 0.006, 0.002), "#dcb765", brass, {
        at: [w * s, h * 0.1, d / 2 + 0.005],
      });
    b.add(block(w * 0.38, h * 0.3, 0.005, 0.002), "#dcb765", brass, {
      at: [0, h * 0.34, d / 2 + 0.005],
    });
    c.take(b, { at: [turn * 0.06, y, 0], turn: [0, turn, 0] });
    y += h + 0.002;
  }
  c.add(block(0.022, 0.1, 0.004, 0.001), "#c4473a", cloth, {
    at: [0.1, 0.19, 0.145],
    turn: [0.1, 0.1, 0.1],
  });
  return { craft: c, eyes: [0.19, 0.142, 0.06], lid: "#d09a3f" };
};

const duck = (): Model => {
  const c = new Craft();
  const y = "#f0b62c";
  c.add(
    sculpt(
      melt(
        0.055,
        egg(0, 0.105, -0.01, 0.145, 0.1, 0.17),
        egg(0, 0.25, 0.055, 0.098, 0.094, 0.094),
        limb(0, 0.12, -0.13, 0.05, 0, 0.19, -0.2, 0.014),
        egg(0.13, 0.125, -0.02, 0.03, 0.055, 0.09),
        egg(-0.13, 0.125, -0.02, 0.03, 0.055, 0.09)
      ),
      [-0.2, -0.02, -0.25, 0.2, 0.37, 0.2],
      0.0155
    ),
    y,
    rubber
  );
  c.add(
    sculpt(
      melt(
        0.02,
        egg(0, 0.232, 0.155, 0.046, 0.014, 0.05),
        egg(0, 0.22, 0.145, 0.038, 0.012, 0.04)
      ),
      [-0.07, 0.19, 0.08, 0.07, 0.26, 0.22],
      0.0105
    ),
    "#dd5b24",
    rubber
  );
  for (const s of [-1, 1])
    c.add(ball(0.016, 8), "#1d1410", rubber, { at: [s * 0.046, 0.283, 0.132] });
  return { craft: c, eyes: [0.285, 0.137, 0.045], lid: y };
};

const cushion = (): Model => {
  const c = new Craft();
  const plum = "#7a4a86";
  const form = (x: number, y: number, z: number) => {
    const [u, v] = [x / 0.25, (y - 0.2) / 0.2];
    const k = Math.max(0, 1 - u * u) * Math.max(0, 1 - v * v);
    const edge = Math.max(
      Math.abs(u) - 0.94 - v * v * 0.1,
      Math.abs(v) - 0.94 - u * u * 0.1
    );
    const dent = 0.03 * Math.exp(-((u * u + v * v) * 9));
    return (
      Math.max(
        edge * 0.2,
        Math.abs(z) - 0.012 - Math.pow(k, 0.45) * 0.105 + dent
      ) * 0.8
    );
  };
  c.add(
    sculpt(form, [-0.29, -0.04, -0.15, 0.29, 0.44, 0.15], 0.0175),
    plum,
    cloth,
    { turn: [-0.12, 0, 0] }
  );
  c.add(ball(0.024, 9), "#e5bd68", cloth, {
    at: [0, 0.195, 0.065],
    size: [1, 1, 0.6],
  });
  for (const [x, y] of [
    [-1, 0.01],
    [1, 0.01],
    [-1, 0.4],
    [1, 0.4],
  ]) {
    c.add(ball(0.019, 7), "#e5bd68", felt, {
      at: [x * 0.252, y, (0.2 - y) * 0.12],
    });
    c.add(rod(0.016, 0.006, 0.05, 6), "#e5bd68", felt, {
      at: [x * 0.275, y - 0.03, (0.2 - y) * 0.12],
      turn: [0, 0, x * 0.4],
    });
  }
  return { craft: c, eyes: [0.28, 0.09, 0.07], lid: plum };
};

const vase = (): Model => {
  const c = new Craft();
  c.add(
    curvy(
      [
        [0.005, 0],
        [0.08, 0.004],
        [0.085, 0.02],
        [0.15, 0.13],
        [0.15, 0.21],
        [0.075, 0.33],
        [0.062, 0.37],
        [0.1, 0.415],
        [0.09, 0.414],
        [0.055, 0.37],
      ],
      24,
      26
    ),
    "#eee5d2",
    china
  );
  for (const [y, r] of [
    [0.035, 0.1],
    [0.3, 0.093],
    [0.385, 0.075],
  ])
    c.add(ring(r, 0.006), "#2f5aa0", china, {
      at: [0, y, 0],
      turn: [PI / 2, 0, 0],
    });
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * PI * 2 + 0.5;
    c.add(ball(0.03, 9), "#2f5aa0", china, {
      at: [Math.sin(a) * 0.143, 0.165, Math.cos(a) * 0.143],
      size: [0.75, 1.25, 0.25],
      turn: [0, a, 0],
    });
  }
  for (const [x, z, h, col] of [
    [-0.07, 0.02, 0.15, "#d9694a"],
    [0.075, 0, 0.13, "#e9b25a"],
    [0.005, -0.03, 0.19, "#c9476a"],
  ] as const) {
    c.add(
      tube(
        [
          [x * 0.3, 0.36, z],
          [x * 0.8, 0.4 + h * 0.4, z],
          [x, 0.38 + h, z],
        ],
        0.007,
        5,
        5
      ),
      "#5a7a48",
      felt
    );
    c.add(
      sculpt(
        (a, b, d) =>
          egg(0, 0, 0, 0.052, 0.04, 0.052)(a, b, d) +
          Math.cos(Math.atan2(a, d) * 7) * 0.007,
        [-0.07, -0.06, -0.07, 0.07, 0.06, 0.07],
        0.0125
      ),
      col,
      felt,
      { at: [x, 0.385 + h, z] }
    );
  }
  return { craft: c, eyes: [0.2, 0.135, 0.048], lid: "#eee5d2" };
};

const boots = (): Model => {
  const c = new Craft();
  const red = "#b3322c";
  for (const s of [-1, 1]) {
    const b = new Craft();
    const form = press(
      0.02,
      melt(
        0.07,
        limb(0, 0.12, -0.05, 0.082, 0, 0.5, -0.06, 0.09),
        limb(0, 0.075, -0.04, 0.075, 0, 0.07, 0.11, 0.08)
      ),
      egg(0, 0.56, -0.06, 0.073, 0.1, 0.073),
      (x, y) => y - 0.02,
      (_x, y) => 0.52 - y
    );
    b.add(
      sculpt(form, [-0.13, 0, -0.18, 0.13, 0.56, 0.23], 0.0175),
      red,
      rubber
    );
    b.add(block(0.155, 0.032, 0.1, 0.014), "#2a1a18", rubber, {
      at: [0, 0, -0.065],
    });
    b.add(block(0.15, 0.022, 0.17, 0.01), "#2a1a18", rubber, {
      at: [0, 0, 0.09],
    });
    b.add(ring(0.088, 0.012), "#e8dfc8", rubber, {
      at: [0, 0.51, -0.06],
      turn: [PI / 2, 0, 0],
    });
    c.take(b, {
      at: [s * 0.115, 0, 0],
      turn: [0, s * 0.16, s > 0 ? -0.05 : 0],
    });
  }
  return { craft: c, eyes: [0.36, 0.05, 0.115], lid: red };
};

const pumpkin = (): Model => {
  const c = new Craft();
  const form = (x: number, y: number, z: number) => {
    const a = Math.atan2(x, z);
    const rib = Math.pow(Math.abs(Math.cos(a * 5)), 0.6) * 0.03;
    const r = Math.hypot(x, z);
    const dip = 0.07 * Math.exp(-(r * r) / 0.01);
    return (
      (Math.hypot(r / 1.24, (y - 0.22) * 1.02) -
        0.205 -
        rib * Math.min(1, r * 6) +
        (y > 0.22 ? dip : 0)) *
      0.85
    );
  };
  c.add(
    sculpt(form, [-0.35, -0.02, -0.35, 0.35, 0.5, 0.35], 0.0195),
    "#dd7423",
    clay
  );
  c.add(
    tube(
      [
        [0, 0.37, 0],
        [0.01, 0.45, 0],
        [0.06, 0.51, 0.02],
      ],
      [0.045, 0.028, 0.034],
      8,
      7
    ),
    "#6f7a3c",
    felt
  );
  c.add(
    tube(
      [
        [0.03, 0.44, 0.02],
        [0.12, 0.47, 0.08],
        [0.17, 0.42, 0.1],
        [0.2, 0.46, 0.08],
      ],
      0.008,
      14,
      5
    ),
    "#6f7a3c",
    felt
  );
  return { craft: c, eyes: [0.27, 0.262, 0.075], lid: "#dd7423" };
};

const cello = (): Model => {
  const c = new Craft();
  const v = "#9c4a1f";
  const form = (x: number, y: number, z: number) => {
    const upper = Math.hypot(x / 0.98, (y - 0.78) * 1.05) - 0.155;
    const lower = Math.hypot(x / 1.05, (y - 0.4) * 0.95) - 0.215;
    const waist = Math.hypot(Math.abs(x) - 0.235, (y - 0.625) * 1.1) - 0.1;
    const k = 0.09;
    const h = Math.max(0, k - Math.abs(upper - lower)) / k;
    let d = Math.min(upper, lower) - h * h * k * 0.5;
    d = Math.max(d, -waist);
    const bulge = 0.066 + 0.02 * Math.max(0, 1 - (x * x) / 0.03);
    return Math.max(d, Math.abs(z) - bulge) * 0.85;
  };
  c.add(sculpt(form, [-0.27, 0.14, -0.11, 0.27, 0.99, 0.11], 0.0175), v, {
    ...wood,
    rough: 0.28,
  });
  c.add(rod(0.007, 0.007, 0.2, 6), "#aaa", iron);
  c.add(block(0.05, 0.58, 0.03, 0.01), "#211512", wood, {
    at: [0, 0.82, 0.095],
  });
  c.add(
    tube(
      [
        [0, 1.36, 0.08],
        [0, 1.48, 0.06],
        [0, 1.52, 0.02],
      ],
      [0.028, 0.026],
      6,
      8
    ),
    v,
    wood
  );
  c.add(ring(0.032, 0.015), v, wood, {
    at: [0, 1.52, 0.045],
    turn: [0, PI / 2, 0],
  });
  for (const [x, y] of [
    [-1, 1.42],
    [1, 1.45],
    [-1, 1.48],
    [1, 1.39],
  ])
    c.add(rod(0.009, 0.014, 0.06, 7), "#211512", wood, {
      at: [x * 0.02, y, 0.065],
      turn: [0, 0, (x * -PI) / 2],
    });
  c.add(block(0.1, 0.055, 0.016, 0.006), "#d8b27c", wood, {
    at: [0, 0.53, 0.095],
  });
  c.add(block(0.055, 0.19, 0.02, 0.01), "#211512", wood, {
    at: [0, 0.27, 0.09],
  });
  for (const x of [-0.016, -0.005, 0.006, 0.017])
    c.add(
      tube(
        [
          [x, 0.44, 0.112],
          [x, 0.58, 0.125],
          [x * 0.8, 1.4, 0.118],
        ],
        0.0026,
        4,
        4
      ),
      "#e9dfc4",
      iron
    );
  for (const s of [-1, 1])
    c.add(
      tube(
        [
          [s * 0.095, 0.47, 0.084],
          [s * 0.078, 0.53, 0.09],
          [s * 0.095, 0.6, 0.084],
        ],
        0.007,
        8,
        5
      ),
      "#160c08",
      wood
    );
  return { craft: c, eyes: [0.8, 0.086, 0.078], lid: v };
};

const hatstand = (): Model => {
  const c = new Craft();
  const w = "#6e4027";
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * PI * 2 + PI / 4;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    c.add(
      tube(
        [
          [x * 0.26, 0.02, z * 0.2],
          [x * 0.15, 0.1, z * 0.12],
          [0, 0.3, 0],
        ],
        [0.024, 0.024, 0.03],
        8,
        7
      ),
      w,
      wood
    );
    for (const [y, o] of [
      [1.45, 0],
      [1.22, 0.6],
    ] as const) {
      const [u, v] = [Math.sin(a + o), Math.cos(a + o)];
      c.add(
        tube(
          [
            [0, y, 0],
            [u * 0.14, y + 0.0, v * 0.12],
            [u * 0.22, y + 0.11, v * 0.18],
          ],
          [0.018, 0.015],
          9,
          7
        ),
        w,
        wood
      );
      c.add(ball(0.027, 8), w, wood, { at: [u * 0.225, y + 0.12, v * 0.185] });
    }
  }
  c.add(
    curvy(
      [
        [0.03, 0.25],
        [0.045, 0.3],
        [0.026, 0.4],
        [0.026, 1],
        [0.042, 1.06],
        [0.026, 1.12],
        [0.026, 1.5],
        [0.05, 1.58],
        [0.02, 1.66],
        [0.002, 1.69],
      ],
      30,
      14
    ),
    w,
    wood
  );
  // A bowler, and a scarf somebody left.
  c.add(
    curvy(
      [
        [0.15, 1.5],
        [0.155, 1.508],
        [0.1, 1.515],
        [0.103, 1.56],
        [0.085, 1.63],
        [0.004, 1.655],
      ],
      14,
      22
    ),
    "#33302f",
    felt,
    // The turn is about its foot, and carries it out to the peg.
    { at: [-0.04, 0.045, 0.12], turn: [0, 0, -0.14] }
  );
  c.add(
    tube(
      [
        [-0.16, 1.36, 0.13],
        [-0.19, 1.1, 0.16],
        [-0.17, 0.82, 0.15],
      ],
      [0.045, 0.05, 0.055],
      9,
      7
    ),
    "#c65a3a",
    knit,
    { size: [1, 1, 0.9] }
  );
  c.add(
    tube(
      [
        [-0.16, 1.36, 0.13],
        [-0.12, 1.15, 0.09],
        [-0.13, 0.98, 0.09],
      ],
      [0.04, 0.045],
      9,
      7
    ),
    "#e0a94c",
    knit
  );
  return { craft: c, eyes: [1.06, 0.045, 0.05], lid: w };
};

const globe = (): Model => {
  const c = new Craft();
  const w = "#7b4526";
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * PI * 2;
    c.add(
      tube(
        [
          [Math.sin(a) * 0.2, 0.012, Math.cos(a) * 0.18],
          [Math.sin(a) * 0.08, 0.1, Math.cos(a) * 0.07],
          [0, 0.19, 0],
        ],
        [0.022, 0.026],
        7,
        7
      ),
      w,
      wood
    );
  }
  c.add(
    curvy(
      [
        [0.03, 0.14],
        [0.045, 0.19],
        [0.022, 0.24],
        [0.03, 0.27],
      ],
      10,
      12
    ),
    w,
    wood
  );
  const land = (x: number, y: number, z: number) => {
    const n =
      Math.sin(x * 15 + 1.5) +
      Math.sin(y * 17 + z * 9) +
      Math.sin(z * 14 - x * 8 + 2);
    return n > 0.55 ? "#9cae6a" : n > 0.35 ? "#d3c48a" : null;
  };
  c.add(
    sculpt(
      egg(0, 0, 0, 0.225),
      [-0.26, -0.26, -0.26, 0.26, 0.26, 0.26],
      0.0185,
      land
    ),
    "#dfeef2",
    { ...china, rough: 0.35 },
    { at: [0, 0.53, 0], turn: [0.1, 0.4, -0.35] }
  );
  c.add(ring(0.262, 0.011, PI * 1.15), "#c79a46", brass, {
    at: [0, 0.53, 0],
    turn: [0, 0, -PI * 0.62],
  });
  c.add(ball(0.019, 8), "#c79a46", brass, { at: [0.085, 0.775, 0] });
  const g = c;
  return { craft: g, eyes: [0.575, 0.222, 0.07], lid: "#5d93a8" };
};

const can = (): Model => {
  const c = new Craft();
  const z = "#5d8a6a";
  c.add(
    curvy(
      [
        [0.005, 0],
        [0.14, 0.003],
        [0.148, 0.02],
        [0.14, 0.27],
        [0.1, 0.305],
        [0.085, 0.3],
      ],
      16,
      24
    ),
    z,
    { ...paint, metal: 0 }
  );
  for (const y of [0.025, 0.265])
    c.add(ring(0.147, 0.009), "#4a7058", paint, {
      at: [0, y, 0],
      turn: [PI / 2, 0, 0],
    });
  c.add(
    tube(
      [
        [0.12, 0.06, 0],
        [0.21, 0.13, 0],
        [0.29, 0.35, 0],
      ],
      [0.036, 0.02],
      10,
      9
    ),
    z,
    paint
  );
  c.add(
    turned(
      [
        [0.02, 0],
        [0.056, 0.05],
        [0.054, 0.062],
        [0.002, 0.07],
      ],
      16
    ),
    "#c79a46",
    brass,
    { at: [0.285, 0.335, 0], turn: [0, 0, -0.55] }
  );
  c.add(
    tube(
      [
        [-0.12, 0.25, 0],
        [-0.21, 0.33, 0],
        [-0.245, 0.2, 0],
        [-0.14, 0.07, 0],
      ],
      0.014,
      14,
      7
    ),
    z,
    paint
  );
  c.add(
    tube(
      [
        [-0.09, 0.29, 0],
        [-0.04, 0.44, 0],
        [0.05, 0.44, 0],
        [0.09, 0.29, 0],
      ],
      0.014,
      14,
      7
    ),
    z,
    paint
  );
  return { craft: c, eyes: [0.19, 0.143, 0.055], lid: z };
};

const dummy = (): Model => {
  const c = new Craft();
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * PI * 2;
    c.add(
      tube(
        [
          [Math.sin(a) * 0.2, 0.015, Math.cos(a) * 0.18],
          [Math.sin(a) * 0.12, 0.11, Math.cos(a) * 0.1],
          [0, 0.18, 0],
        ],
        [0.02, 0.024],
        7,
        7
      ),
      "#4a2c1e",
      wood
    );
  }
  c.add(rod(0.022, 0.022, 0.6), "#4a2c1e", wood, { at: [0, 0.14, 0] });
  const form = melt(
    0.13,
    egg(0, 1.17, 0, 0.17, 0.17, 0.125),
    egg(0, 0.77, 0, 0.19, 0.14, 0.15),
    egg(0, 0.97, 0, 0.115, 0.18, 0.095),
    limb(0, 1.28, 0, 0.058, 0, 1.36, 0, 0.052)
  );
  c.add(
    sculpt(
      (x, y, z) => Math.max(form(x, y, z), 0.67 - y, y - 1.39),
      [-0.25, 0.64, -0.2, 0.25, 1.42, 0.2],
      0.02
    ),
    "#dcc39b",
    cloth
  );
  c.add(
    curvy(
      [
        [0.055, 1.385],
        [0.05, 1.4],
        [0.02, 1.42],
        [0.026, 1.45],
        [0.003, 1.48],
      ],
      10,
      14
    ),
    "#4a2c1e",
    wood
  );
  c.add(
    tube(
      [
        [-0.15, 1.26, 0.07],
        [0, 1.18, 0.14],
        [0.12, 1.02, 0.12],
        [0.1, 0.85, 0.13],
      ],
      0.011,
      16,
      5
    ),
    "#e5bd68",
    felt
  );
  for (const y of [1.15, 1.05, 0.95, 0.85])
    c.add(ball(0.009, 6), "#8d3a2c", paint, {
      at: [0, y, y > 1 ? 0.125 : 0.118],
    });
  for (const s of [-1, 1])
    c.add(ring(0.052, 0.006), "#8d3a2c", felt, {
      at: [s * 0.158, 1.2, 0],
      turn: [0, s * 1.25, 0],
    });
  return { craft: c, eyes: [1.2, 0.128, 0.062], lid: "#dcc39b" };
};

const horse = (): Model => {
  const c = new Craft();
  const grey = "#d9d2c4";
  const form = melt(
    0.07,
    limb(-0.17, 0.53, 0, 0.125, 0.14, 0.53, 0, 0.13),
    limb(0.17, 0.58, 0, 0.1, 0.27, 0.81, 0, 0.07),
    limb(0.27, 0.83, 0, 0.072, 0.41, 0.72, 0, 0.05),
    limb(0.15, 0.45, 0.075, 0.05, 0.29, 0.17, 0.09, 0.03),
    limb(0.15, 0.45, -0.075, 0.05, 0.29, 0.17, -0.09, 0.03),
    limb(-0.18, 0.45, 0.075, 0.056, -0.29, 0.17, 0.09, 0.03),
    limb(-0.18, 0.45, -0.075, 0.056, -0.29, 0.17, -0.09, 0.03),
    limb(0.25, 0.9, 0.035, 0.022, 0.245, 0.96, 0.04, 0.008),
    limb(0.25, 0.9, -0.035, 0.022, 0.245, 0.96, -0.04, 0.008)
  );
  const dapple = (x: number, y: number, z: number) =>
    Math.sin(x * 40) * Math.sin(y * 44 + x * 9) * Math.cos(z * 30) > 0.42
      ? "#8d949c"
      : null;
  c.add(
    sculpt(form, [-0.38, 0.11, -0.2, 0.5, 1.0, 0.2], 0.0205, dapple),
    grey,
    paint
  );
  for (const z of [-0.13, 0.13]) {
    c.add(
      tube(
        [
          [-0.47, 0.19, z],
          [-0.25, 0.065, z],
          [0, 0.032, z],
          [0.25, 0.065, z],
          [0.47, 0.19, z],
        ],
        0.027,
        18,
        8
      ),
      "#b3322c",
      paint
    );
  }
  for (const x of [-0.29, 0.29])
    c.add(
      tube(
        [
          [x, 0.1, -0.13],
          [x, 0.1, 0.13],
        ],
        0.018,
        3,
        7
      ),
      "#e0b04c",
      paint
    );
  // Wool for a mane and a tail.
  for (let i = 0; i < 9; i += 1) {
    const t = i / 8;
    c.add(ball(0.04 - Math.abs(t - 0.5) * 0.012, 8), "#4a3a30", knit, {
      at: [0.255 - t * 0.14, 0.935 - t * 0.28, Math.sin(i * 2) * 0.016],
      size: [1, 1.2, 1.15],
    });
  }
  c.add(
    tube(
      [
        [-0.28, 0.58, 0],
        [-0.38, 0.55, 0],
        [-0.41, 0.34, 0.01],
      ],
      [0.028, 0.04, 0.016],
      9,
      7
    ),
    "#4a3a30",
    knit
  );
  c.add(
    sculpt(
      (x, y, z) =>
        Math.max(egg(-0.02, 0.56, 0, 0.13, 0.115, 0.145)(x, y, z), 0.58 - y),
      [-0.18, 0.55, -0.17, 0.14, 0.7, 0.17],
      0.0185
    ),
    "#a33838",
    felt
  );
  c.add(
    tube(
      [
        [0.36, 0.79, 0.07],
        [0.3, 0.75, 0.085],
        [0.12, 0.66, 0.1],
      ],
      0.007,
      8,
      5
    ),
    "#e0b04c",
    leather
  );
  c.add(ring(0.06, 0.007), "#e0b04c", leather, {
    at: [0.385, 0.745, 0],
    turn: [0, PI / 2 - 0.3, 0],
  });
  for (const s of [-1, 1])
    c.add(ball(0.014, 7), "#1d1410", rubber, { at: [0.315, 0.84, s * 0.062] });
  return { craft: c, eyes: [0.56, 0.13, 0.06], lid: grey };
};

const gramophone = (): Model => {
  const c = new Craft();
  const w = "#6f3a22";
  c.add(block(0.46, 0.05, 0.4, 0.018), w, wood);
  c.add(block(0.4, 0.2, 0.34, 0.012), w, wood, { at: [0, 0.05, 0] });
  c.add(block(0.46, 0.035, 0.4, 0.015), w, wood, { at: [0, 0.245, 0] });
  c.add(block(0.27, 0.1, 0.01, 0.004), "#8a512e", wood, { at: [0, 0.1, 0.17] });
  c.add(
    rod(0.155, 0.155, 0.012, 28),
    "#171313",
    { ...rubber, rough: 0.28 },
    { at: [0.02, 0.285, 0.03] }
  );
  c.add(rod(0.05, 0.05, 0.014, 18), "#c4473a", paper, {
    at: [0.02, 0.285, 0.03],
  });
  c.add(
    tube(
      [
        [-0.17, 0.28, -0.14],
        [-0.18, 0.43, -0.15],
        [-0.1, 0.5, -0.1],
        [0.02, 0.45, 0.02],
        [0.05, 0.32, 0.06],
      ],
      [0.018, 0.016, 0.012],
      16,
      7
    ),
    "#cfa14e",
    brass
  );
  // The horn: petals of brass, leaning out at you.
  const petals = sculptHorn();
  c.add(
    petals,
    "#d3a44d",
    { ...brass, rough: 0.33 },
    { at: [-0.14, 0.45, -0.13], turn: [0.95, 0, -0.16] }
  );
  c.add(
    tube(
      [
        [0.2, 0.16, 0],
        [0.27, 0.16, 0],
        [0.27, 0.1, 0.02],
        [0.31, 0.1, 0.02],
      ],
      0.011,
      10,
      6
    ),
    "#cfa14e",
    brass
  );
  return { craft: c, eyes: [0.155, 0.18, 0.06], lid: w };
};

function sculptHorn() {
  const rows = 14;
  const g = turned(
    Array.from({ length: rows + 1 }, (_, i) => {
      const t = i / rows;
      return [0.02 + Math.pow(t, 2.3) * 0.255, t * 0.44] as const;
    }),
    32
  );
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i += 1) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const t = y / 0.44;
    const k = 1 + Math.abs(Math.cos(Math.atan2(x, z) * 4)) * 0.13 * t * t;
    p.setXYZ(i, x * k, y, z * k);
  }
  g.computeVertexNormals();
  return g;
}

const wool = (): Model => {
  const c = new Craft();
  c.add(
    turned(
      [
        [0.005, 0.005],
        [0.17, 0.005],
        [0.205, 0.17],
      ],
      24
    ),
    "#7d5330",
    bare
  );
  for (let j = 0; j < 5; j += 1)
    c.add(ring(0.18 + j * 0.0075, 0.02), j % 2 ? "#b98a55" : "#a5743f", bare, {
      at: [0, 0.022 + j * 0.036, 0],
      turn: [PI / 2, 0, 0],
    });
  c.add(
    tube(
      [
        [-0.21, 0.17, 0],
        [-0.17, 0.33, 0],
        [0, 0.41, 0],
        [0.17, 0.33, 0],
        [0.21, 0.17, 0],
      ],
      0.013,
      18,
      7
    ),
    "#b98a55",
    bare
  );
  const clew = (x: number, y: number, z: number, r: number, color: string) => {
    c.add(ball(r * 0.95, 14), color, knit, { at: [x, y, z] });
    for (let i = 0; i < 7; i += 1)
      c.add(ring(r * (0.93 + (i % 3) * 0.02), r * 0.085), color, knit, {
        at: [x, y, z],
        turn: [i * 0.9, i * 1.3, i * 0.5],
      });
  };
  clew(-0.085, 0.215, 0.06, 0.098, "#c4473a");
  clew(0.095, 0.21, 0.05, 0.09, "#e0a94c");
  clew(0.01, 0.235, -0.075, 0.1, "#3f7f88");
  for (const [x, l] of [
    [-0.05, 0.35],
    [0.03, -0.3],
  ]) {
    c.add(rod(0.006, 0.008, 0.36, 6), "#d8c8a8", wood, {
      at: [x, 0.19, 0.02],
      turn: [0.1, 0, l],
    });
    c.add(ball(0.016, 7), "#8d3a2c", paint, {
      at: [x - Math.sin(l) * 0.36, 0.19 + Math.cos(l) * 0.355, 0.055],
    });
  }
  c.add(
    tube(
      [
        [-0.06, 0.15, 0.15],
        [-0.05, 0.13, 0.215],
        [-0.09, 0.04, 0.225],
        [-0.02, 0.008, 0.26],
        [0.08, 0.008, 0.25],
      ],
      0.008,
      20,
      5
    ),
    "#c4473a",
    knit
  );
  return { craft: c, eyes: [0.105, 0.205, 0.058], lid: "#a5743f" };
};

const broom = (): Model => {
  const c = new Craft();
  c.add(
    tube(
      [
        [0, 0.34, 0],
        [0.008, 0.9, 0],
        [0, 1.45, 0],
      ],
      0.02,
      8,
      8
    ),
    "#c0894f",
    wood
  );
  c.add(ball(0.026, 8), "#b3322c", paint, { at: [0, 1.45, 0] });
  for (let i = 0; i < 34; i += 1) {
    const a = i * 2.4;
    const r = Math.sqrt(i / 34);
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
    c.add(
      tube(
        [
          [x * 0.045, 0.4, z * 0.04],
          [x * 0.09, 0.22, z * 0.06],
          [x * 0.17, 0.005, z * 0.085],
        ],
        0.0135,
        4,
        5
      ),
      i % 3 ? "#d9ad5e" : "#c39345",
      bare
    );
  }
  for (const y of [0.34, 0.38])
    c.add(ring(0.056, 0.011), "#b3322c", felt, {
      at: [0, y, 0],
      turn: [PI / 2, 0, 0],
    });
  c.add(ring(0.09, 0.009), "#b3322c", felt, {
    at: [0, 0.235, 0],
    turn: [PI / 2, 0, 0],
    size: [1, 0.72, 1],
  });
  return { craft: c, eyes: [0.16, 0.085, 0.052], lid: "#d9ad5e" };
};

export const MODELS: Readonly<Record<KindId, () => Model>> = {
  ...BOAT_MODELS,
  chair,
  lamp,
  teapot,
  umbrellas,
  plant,
  teddy,
  stool,
  bin,
  clock,
  books,
  duck,
  cushion,
  vase,
  boots,
  pumpkin,
  cello,
  hatstand,
  globe,
  can,
  dummy,
  horse,
  gramophone,
  wool,
  broom,
};
