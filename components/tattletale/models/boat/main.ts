import {
  ball,
  block,
  brass,
  china,
  Craft,
  cloth,
  curvy,
  drape,
  felt,
  paint,
  paper,
  plate,
  ring,
  rod,
  tube,
  turned,
} from "../../craft/mesh";
import { egg, limb, melt, sculpt } from "../../craft/sculpt";
import { BACK, floorY, Z_WALL } from "../../engine/layout";
import { CREAM, GILT, VARNISH, type Bench } from "./hull";
import {
  bottle,
  bunting,
  glass,
  gloss,
  hooks,
  lampion,
  oiled,
  PI,
  rug,
  sconce,
  shelf,
  table,
  WALL,
} from "./joinery";
import { hangOwn } from "./pictures";

/** The main deck: the captain's own room, the way in, the saloon, and air. */

const Y = floorY(1);

/** A ship in a bottle, which took all winter. */
function bottled(c: Craft, x: number, y: number, z: number): void {
  c.add(
    curvy(
      [
        [0.002, 0],
        [0.1, 0.015],
        [0.115, 0.09],
        [0.11, 0.3],
        [0.045, 0.4],
        [0.04, 0.48],
      ],
      16,
      18
    ),
    "#a8cfc8",
    glass,
    {
      at: [x - 0.24, y + 0.135, z - 0.05],
      turn: [0, 0, -PI / 2],
      size: [1, 1, 0.5],
    }
  );
  c.add(rod(0.036, 0.042, 0.05, 10), "#c99a62", felt, {
    at: [x + 0.23, y + 0.135, z - 0.05],
    turn: [0, 0, -PI / 2],
  });
  // In front of the glass, as in a picture of one.
  const o = z + 0.015;
  c.add(
    plate(
      [
        [-0.13, 0.03],
        [0.13, 0.03],
        [0.1, -0.025],
        [-0.1, -0.025],
      ],
      0.02
    ),
    "#7a3b22",
    oiled,
    { at: [x - 0.05, y + 0.1, o] }
  );
  c.add(
    plate(
      [
        [-0.19, 0],
        [0.17, 0],
        [0.15, -0.03],
        [-0.16, -0.03],
      ],
      0.022
    ),
    "#3f7d9a",
    paint,
    { at: [x - 0.04, y + 0.085, o] }
  );
  for (const [dx, h] of [
    [-0.06, 0.09],
    [0.0, 0.11],
    [0.055, 0.075],
  ] as const)
    c.add(
      plate(
        [
          [-0.026, 0],
          [0.03, 0],
          [0.016, h],
          [-0.018, h],
        ],
        0.008
      ),
      "#f7ecd2",
      paper,
      { at: [x - 0.05 + dx, y + 0.132, o + 0.004] }
    );
  for (const s of [-1, 1])
    c.add(block(0.03, 0.05, 0.16, 0.01), VARNISH, oiled, {
      at: [x - 0.05 + s * 0.14, y, z - 0.03],
    });
}

function captain({ solid: c }: Bench): void {
  table(c, 0.3, 1.25, Y, 0.74, VARNISH, "#2f6b4f");
  shelf(c, 0.36, 1.22, Y + 1.42, 0.26);
  bottled(c, 0.66, Y + 1.42, WALL + 0.13);
  // A brass hand-bell's worth of trophies: second prize, for knots.
  c.add(
    curvy(
      [
        [0.05, 0],
        [0.05, 0.015],
        [0.012, 0.04],
        [0.012, 0.09],
        [0.05, 0.13],
        [0.066, 0.21],
      ],
      14,
      14
    ),
    "#dfe3e2",
    { ...brass, rough: 0.15 },
    { at: [1.08, Y + 1.42, WALL + 0.1] }
  );
  for (const s of [-1, 1])
    c.add(ring(0.032, 0.007), "#dfe3e2", brass, {
      at: [1.08 + s * 0.07, Y + 1.58, WALL + 0.1],
      size: [0.8, 1, 1],
    });
  // Himself, under a light of his own.
  hangOwn(c, {
    x: 1.98,
    y: Y + 1.72,
    w: 0.66,
    h: 0.66,
    of: "captain",
    frame: "gilt",
  });
  c.add(
    tube(
      [
        [1.98, Y + 2.13, WALL],
        [1.98, Y + 2.24, WALL + 0.12],
        [1.98, Y + 2.2, WALL + 0.24],
      ],
      0.01,
      10,
      6
    ),
    GILT,
    brass
  );
  c.add(rod(0.032, 0.032, 0.36, 12).translate(0, -0.18, 0), GILT, brass, {
    at: [1.98, Y + 2.19, WALL + 0.25],
    turn: [0, 0, PI / 2],
  });
  c.add(block(0.32, 0.014, 0.03, 0.004), "#ffe2a8", paper, {
    at: [1.98, Y + 2.15, WALL + 0.25],
    glow: 2,
  });
  hangOwn(c, {
    x: 2.86,
    y: Y + 1.86,
    w: 0.46,
    h: 0.46,
    of: "knots",
    frame: "rope",
    tilt: 0.02,
  });
  // The one that didn't get away, dressed for dinner.
  const f = new Craft();
  f.add(
    plate(
      Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * PI * 2;
        return [Math.cos(a) * 0.36, Math.sin(a) * 0.16] as const;
      }),
      0.025
    ),
    VARNISH,
    oiled
  );
  f.add(
    sculpt(
      melt(
        0.04,
        egg(0.02, 0, 0, 0.23, 0.085, 0.05),
        limb(-0.16, 0, 0, 0.03, -0.25, 0.0, 0, 0.018)
      ),
      [-0.32, -0.13, -0.08, 0.3, 0.13, 0.08],
      0.024
    ),
    "#5f93a0",
    { ...china, rough: 0.2 },
    { at: [0, 0, 0.06] }
  );
  for (const s of [-1, 1])
    f.add(rod(0.05, 0.008, 0.1, 4), "#3f6f80", gloss, {
      at: [-0.22, s * 0.012, 0.06],
      turn: [0, 0, PI / 2 - s * 0.6],
      size: [1, 1, 0.25],
    });
  f.add(rod(0.05, 0.01, 0.07, 4), "#3f6f80", gloss, {
    at: [0.0, 0.07, 0.06],
    turn: [0, 0, 0.5],
    size: [1.4, 1, 0.2],
  });
  f.add(ball(0.026, 10), "#fbf4ea", china, { at: [0.17, 0.022, 0.1] });
  f.add(ball(0.013, 8), "#1c1a18", china, { at: [0.176, 0.02, 0.122] });
  f.add(ring(0.032, 0.005), GILT, brass, { at: [0.17, 0.022, 0.116] });
  for (const s of [-1, 1])
    f.add(rod(0.034, 0.006, 0.05, 4), "#c8402e", felt, {
      at: [0.1 + s * 0.05, -0.07, 0.115],
      turn: [0, 0, s * (PI / 2)],
      size: [1, 1, 0.35],
    });
  f.add(ball(0.013, 7), "#8a2a20", felt, { at: [0.1, -0.07, 0.125] });
  c.take(f, { at: [2.85, Y + 1.22, WALL - 0.01], turn: [0, 0, 0.03] });
  sconce(c, 3.72, Y + 1.74, "#ffbe78");
  rug(c, 1.55, Y, 1.9, 0.86, "checks", "#e2c38a", 0.32);
}

function foyer({ solid: c, soft }: Bench): void {
  // Oilskins: the hooks are the set's, and what hangs there isn't.
  hooks(c, [7.5, 7.7, 7.9], Y + 1.74, CREAM);
  // Everybody's wellingtons have gone: what is left is where they stood.
  c.add(block(0.64, 0.02, 0.3, 0.008), "#54707a", felt, { at: [7.7, Y, -1.2] });
  // The way in has its name over it, and flags for a holiday.
  bunting(
    soft,
    [4.34, Y + 2.46, -1.22],
    [5.9, Y + 2.46, -1.22],
    0.1,
    ["#c8503a", "#f2e6c8", "#3f7d86", "#e9a23c"],
    0.12
  );
  sconce(c, 7.7, Y + 2.16, "#ffdca0", 0.3);
  rug(c, 5.5, Y, 1.02, 1.02, "compass", "#e2c38a", 0.38, true);
}

function saloon({ solid: c, soft }: Bench): void {
  // The sofa: red velvet and buttons, and brass feet.
  const plush = "#b8383c";
  const s = new Craft();
  s.add(
    sculpt(
      (x, y, z) => {
        // Three humps along the top of the back.
        const hump = 0.66 + 0.09 * Math.abs(Math.cos(x * 3.4));
        return (
          Math.max(
            Math.hypot(
              Math.max(0, Math.abs(x) - 0.55),
              Math.max(0, y - hump + 0.1),
              Math.max(0, Math.abs(z) - 0.05)
            ) - 0.13,
            0.1 - y
          ) * 0.85
        );
      },
      [-0.78, 0.04, -0.26, 0.78, 0.9, 0.26],
      0.038
    ),
    plush,
    felt,
    { at: [0, 0, -0.27] }
  );
  for (let i = 0; i < 5; i += 1)
    for (let j = 0; j < 2; j += 1)
      s.add(ball(0.016, 7), GILT, brass, {
        at: [(i - 2) * 0.24 + (j ? 0.12 : 0) - 0.06, 0.56 + j * 0.11, -0.087],
        size: [1, 1, 0.5],
      });
  s.add(block(1.3, 0.2, 0.6, 0.05), "#a33036", felt, { at: [0, 0.14, 0.02] });
  for (const x of [-0.31, 0.31])
    s.add(block(0.62, 0.17, 0.56, 0.07), "#c64a48", felt, {
      at: [x, 0.33, 0.06],
    });
  for (const x of [-1, 1]) {
    s.add(
      sculpt(
        melt(
          0.05,
          limb(0, 0.56, -0.2, 0.105, 0, 0.56, 0.24, 0.105),
          egg(0, 0.3, 0.02, 0.085, 0.28, 0.27)
        ),
        [-0.14, 0.02, -0.36, 0.14, 0.72, 0.4],
        0.034
      ),
      plush,
      felt,
      { at: [x * 0.72, 0, 0] }
    );
    s.add(rod(0.07, 0.07, 0.02, 14), GILT, brass, {
      at: [x * 0.72, 0.56, 0.33],
      turn: [PI / 2, 0, 0],
    });
    s.add(rod(0.03, 0.045, 0.11, 10), GILT, brass, { at: [x * 0.64, 0, 0.26] });
  }
  s.add(drape(1.28, 0.08, 26, 0.008), "#e2b45c", felt, {
    at: [0, 0.08, 0.325],
  });
  c.take(s, { at: [11.65, Y, -0.86] });
  // Something very large, painted by somebody who was there.
  hangOwn(c, {
    x: 11.66,
    y: Y + 1.5,
    w: 0.92,
    h: 0.72,
    of: "kraken",
    frame: "gilt",
  });
  // Curtains for two portholes, no bigger than napkins.
  for (const x of [9.84, 10.46]) {
    c.add(
      tube(
        [
          [x - 0.32, Y + 1.8, WALL + 0.07],
          [x + 0.32, Y + 1.8, WALL + 0.07],
        ],
        0.01,
        2,
        6
      ),
      GILT,
      brass
    );
    for (const k of [-1, 1])
      for (const [up, h, from, to] of [
        [0.3, 0.3, 0.13, 0.05],
        [0, 0.3, 0.05, 0.12],
      ]) {
        // Gathered at the waist, by hand.
        const g = drape(1, h, 2, 0.018);
        const p = g.getAttribute("position");
        for (let i = 0; i < p.count; i += 1) {
          const t = Math.max(0, Math.min(1, p.getY(i) / h));
          const w = to + (from - to) * Math.pow(up ? t : 1 - t, 0.7);
          const wide = up ? w : 0.05 + (0.12 - 0.05) * Math.pow(1 - t, 0.7);
          p.setX(i, k * (0.3 - (0.5 - p.getX(i) * k) * wide));
        }
        g.computeVertexNormals();
        soft.add(g, plush, cloth, {
          at: [x, Y + 1.2 + up, WALL + 0.07],
        });
      }
    for (const k of [-1, 1])
      soft.add(block(0.06, 0.02, 0.05, 0.008), "#e2b45c", felt, {
        at: [x + k * 0.276, Y + 1.49, WALL + 0.07],
      });
  }
  // Behind the bar: cordials, all colours, with a lamp at the back of them.
  c.add(block(0.8, 0.5, 0.012, 0.004), "#ffd084", paper, {
    at: [12.99, Y + 1.32, BACK + 0.035],
    glow: 0.85,
  });
  shelf(c, 12.58, 13.4, Y + 1.32, 0.2);
  const drinks = [
    "#c8402e",
    "#e9962e",
    "#4f9a6a",
    "#3f7db0",
    "#a8487a",
    "#e0c040",
  ];
  drinks.forEach((color, i) =>
    bottle(
      c,
      [12.67 + i * 0.128, Y + 1.32, WALL + 0.09],
      color,
      [0.3, 0.24, 0.33, 0.26, 0.31, 0.22][i],
      0.42,
      [0.9, 1.1, 0.85, 1.15, 0.9, 1.1][i]
    )
  );
  for (const x of [12.56, 13.42])
    c.add(block(0.04, 0.62, 0.2, 0.01), VARNISH, oiled, {
      at: [x, Y + 1.26, BACK + 0.13],
    });
  rug(c, 11.1, Y, 2.3, 0.84, "saloonRug", "#e2c38a", 0.34);
}

/** A gull that has been here before. */
function gull(c: Craft, x: number, y: number, z: number): void {
  const g = new Craft();
  g.add(
    sculpt(
      melt(
        0.04,
        egg(0, 0.16, 0, 0.15, 0.085, 0.08),
        limb(-0.1, 0.2, 0, 0.05, -0.12, 0.3, 0, 0.052),
        limb(0.1, 0.17, 0, 0.04, 0.24, 0.2, 0, 0.012)
      ),
      [-0.22, 0.04, -0.12, 0.3, 0.4, 0.12],
      0.024
    ),
    "#fbf4ea",
    felt
  );
  for (const s of [-1, 1])
    g.add(
      sculpt(
        melt(0.02, egg(0.04, 0.18, 0, 0.13, 0.05, 0.02)),
        [-0.12, 0.1, -0.05, 0.2, 0.26, 0.05],
        0.02
      ),
      "#9fb0ba",
      felt,
      { at: [0.01, 0, s * 0.075], turn: [0, 0, 0.14] }
    );
  g.add(rod(0.018, 0.002, 0.09, 7), "#f0a030", gloss, {
    at: [-0.165, 0.305, 0],
    turn: [0, 0, PI / 2 + 0.1],
  });
  g.add(ball(0.012, 7), "#1c1a18", china, { at: [-0.145, 0.325, 0.04] });
  for (const s of [-1, 1])
    g.add(rod(0.007, 0.007, 0.09, 5), "#f0a030", gloss, {
      at: [0.0 + s * 0.03, 0, s * 0.02],
    });
  // Half a scone.
  g.add(
    turned(
      [
        [0, 0],
        [0.05, 0],
        [0.055, 0.03],
        [0.03, 0.05],
        [0, 0.052],
      ],
      14
    ),
    "#dba65c",
    felt,
    { at: [-0.25, 0.262, 0], turn: [0, 0, 0.1] }
  );
  c.take(g, { at: [x, y, z] });
}

function sundeck({ solid: c, soft }: Bench): void {
  // A slatted seat against the side.
  for (let i = 0; i < 4; i += 1)
    c.add(
      block(0.68, 0.035, 0.12, 0.012),
      i % 2 ? "#e0a860" : "#cf9450",
      oiled,
      {
        at: [15.45, Y + 0.465, Z_WALL - 0.22 + i * 0.145],
      }
    );
  for (const s of [-1, 1]) {
    c.add(block(0.05, 0.47, 0.5, 0.014), "#2f7a8a", gloss, {
      at: [15.45 + s * 0.28, Y, Z_WALL],
    });
    c.add(ring(0.1, 0.014), GILT, brass, {
      at: [15.45 + s * 0.28, Y + 0.24, Z_WALL + 0.265],
    });
  }
  gull(c, 16.75, Y + 1.36, BACK + 0.04);
  // Where the sail is hung: a boom of its own.
  c.add(rod(0.028, 0.022, 1.0, 9).translate(0, -0.5, 0), "#c98a4c", oiled, {
    at: [17.68, Y + 2.02, -1.0],
    turn: [0, 0, PI / 2],
  });
  for (const s of [-1, 1]) {
    c.add(ball(0.035, 9), GILT, brass, {
      at: [17.68 + s * 0.5, Y + 2.02, -1.0],
    });
    c.add(rod(0.008, 0.008, 0.42, 5), "#e6d2a0", felt, {
      at: [17.68 + s * 0.42, Y + 2.03, -1.0],
    });
  }
  // Lanterns of paper along the back.
  for (const [x, color, h] of [
    [14.6, "#ff9a5a", 1.9],
    [16.15, "#f2c45a", 1.84],
    [17.0, "#e8785a", 1.96],
  ] as const) {
    lampion(soft, [x, Y + h, -1.2], 0.12, color, 1.05);
    soft.add(rod(0.005, 0.005, 2.5 - h, 4), "#e6d2a0", felt, {
      at: [x, Y + h + 0.1, -1.2],
    });
  }
  rug(c, 15.3, Y, 1.6, 0.72, "stripes", "#efe2c4", 0.38);
}

export function buildMain(b: Bench): void {
  captain(b);
  foyer(b);
  saloon(b);
  sundeck(b);
}
