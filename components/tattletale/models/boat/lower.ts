import {
  ball,
  bare,
  block,
  brass,
  china,
  cloth,
  Craft,
  curvy,
  drape,
  felt,
  iron,
  paint,
  paper,
  ring,
  rod,
  sheet,
  tube,
  turned,
} from "../../craft/mesh";
import { egg, melt, sculpt } from "../../craft/sculpt";
import { BACK, Z_WALL } from "../../engine/layout";
import { CREAM, GILT, IRON, RED, SEA_GREEN, VARNISH, type Bench } from "./hull";
import {
  bottle,
  bunting,
  glass,
  gloss,
  hooks,
  hoop,
  oiled,
  PI,
  rug,
  sconce,
  shelf,
  table,
  WALL,
} from "./joinery";
import { hangOwn } from "./pictures";
import { boatPrint } from "./prints";

/** The lower deck: where you sleep, wash, eat, and where it is all kept. */

/** A pillow, or anything else that somebody sat on. */
const puff = (w: number, h: number, d: number) =>
  sculpt(
    (x, y, z) =>
      Math.hypot(
        Math.max(0, Math.abs(x) - w / 2 + h * 0.4),
        y,
        Math.max(0, Math.abs(z) - d / 2 + h * 0.4)
      ) -
      h * 0.5,
    [-w * 0.62, -h, -d * 0.66, w * 0.62, h, d * 0.66],
    Math.max(0.022, h * 0.3)
  );

function bunks({ solid: c, soft }: Bench): void {
  const [x0, x1] = [3.78, 5.0];
  const mid = (x0 + x1) / 2;
  const w = x1 - x0;
  const NAVY = "#28406b";
  // Two berths, one over the other, with a post at each corner.
  for (const x of [x0, x1])
    for (const z of [-1.46, -0.6]) {
      c.add(block(0.07, 2.06, 0.07, 0.018), VARNISH, oiled, { at: [x, 0, z] });
      if (z > -1) c.add(ball(0.05, 10), GILT, brass, { at: [x, 2.1, z] });
    }
  for (const [y, isUp] of [
    [0.62, false],
    [1.56, true],
  ] as const) {
    c.add(block(w, 0.14, 0.05, 0.014), VARNISH, oiled, {
      at: [mid, y - 0.17, -0.6],
    });
    c.add(block(w, 0.05, 0.9, 0.01), VARNISH, oiled, {
      at: [mid, y - 0.13, -1.03],
    });
    c.add(block(w - 0.08, 0.1, 0.84, 0.04), "#e9dfc6", cloth, {
      at: [mid, y - 0.09, -1.04],
    });
    // A quilt, turned down at the pillow end.
    c.add(
      block(w * 0.7, 0.075, 0.9, 0.034),
      isUp ? "#b8402f" : "#ffffff",
      felt,
      {
        at: [mid + 0.14, y - 0.05, -1.01],
        ...(isUp ? {} : { print: -1 }),
      }
    );
    const front = sheet(w * 0.7, isUp ? 0.17 : 0.13, 1.1, 1.1);
    c.add(front, "#ffffff", cloth, {
      at: [mid + 0.14, y - (isUp ? 0.16 : 0.12), -0.545],
      print: boatPrint("quilt"),
    });
    const top = sheet(w * 0.7, 0.86, 1.1, 1.1);
    c.add(top, "#ffffff", cloth, {
      at: [mid + 0.14, y + 0.029, -0.57],
      turn: [-PI / 2, 0, 0],
      print: boatPrint("quilt"),
    });
    c.add(block(0.09, 0.082, 0.92, 0.036), "#f4ecd8", felt, {
      at: [mid - w * 0.24, y - 0.05, -1.01],
    });
    soft.add(puff(0.3, 0.13, 0.56), "#f7f0df", felt, {
      at: [x0 + 0.21, y + 0.06, -1.05],
      turn: [0, 0, 0.12],
    });
  }
  // A lee board keeps the one on top in.
  c.add(block(w, 0.09, 0.03, 0.012), NAVY, gloss, { at: [mid, 1.67, -0.59] });
  for (let i = 0; i < 5; i += 1)
    c.add(ball(0.018, 7), "#f2d9a0", paint, {
      at: [x0 + 0.2 + i * 0.2, 1.715, -0.572],
      size: [1, 1, 0.5],
    });
  // Striped curtain, tied back.
  c.add(
    tube(
      [
        [x0 + 0.02, 1.34, -0.57],
        [x1 - 0.02, 1.34, -0.57],
      ],
      0.011,
      2,
      6
    ),
    GILT,
    brass
  );
  for (const [x, s] of [
    [x0 + 0.13, 1],
    [x1 - 0.12, -1],
  ])
    for (let i = 0; i < 4; i += 1)
      soft.add(
        drape(0.065, 0.66, 1, 0.022),
        i % 2 ? "#f1e6cf" : "#c4503c",
        cloth,
        {
          at: [x + (i - 1.5) * 0.05, 0.67, -0.56],
          turn: [0, 0, s * (i - 1.5) * 0.035],
        }
      );
  // A ladder up, of rope and rungs.
  for (const z of [-0.5]) {
    for (const s of [-1, 1])
      c.add(
        tube(
          [
            [x1 - 0.2 + s * 0.11, 1.7, z],
            [x1 - 0.19 + s * 0.11, 0.9, z + 0.03],
            [x1 - 0.2 + s * 0.11, 0.14, z + 0.01],
          ],
          0.012,
          12,
          6
        ),
        "#e0c995",
        felt
      );
    for (let i = 0; i < 6; i += 1)
      c.add(
        rod(0.017, 0.017, 0.28, 8).translate(0, -0.14, 0),
        "#c98a4c",
        oiled,
        { at: [x1 - 0.195, 0.24 + i * 0.26, z + 0.02], turn: [0, 0, PI / 2] }
      );
  }
  // Pinned over the bunk: a long way from home.
  hangOwn(c, {
    x: 4.42,
    y: 1.06,
    w: 0.3,
    h: 0.3,
    of: "edge",
    frame: "none",
    tilt: 0.05,
  });
  // The dog has one of its own.
  hooks(c, [1.38, 1.62, 1.86], 1.02);
  const vest = new Craft();
  for (const s of [-1, 1])
    vest.add(block(0.11, 0.24, 0.07, 0.03), "#ee8a34", cloth, {
      at: [s * 0.065, -0.26, 0],
      turn: [0, 0, s * 0.06],
    });
  for (const y of [-0.2, -0.1])
    vest.add(block(0.27, 0.025, 0.085, 0.008), "#f6ead0", cloth, {
      at: [0, y, 0],
    });
  vest.add(ring(0.045, 0.012), "#ee8a34", cloth, { at: [0, 0.0, 0] });
  // Cut out of felt: one bone.
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      vest.add(ball(0.014, 7), "#f6ead0", felt, {
        at: [0.065 + s * 0.026, -0.06 + t * 0.01, 0.036],
      });
  vest.add(block(0.05, 0.016, 0.012, 0.004), "#f6ead0", felt, {
    at: [0.065, -0.068, 0.038],
  });
  c.take(vest, { at: [1.62, 1.02, BACK + 0.14] });
  // A towel, and a pair of goggles.
  soft.add(drape(0.16, 0.42, 2, 0.02), "#4f8f95", cloth, {
    at: [1.38, 0.62, BACK + 0.13],
  });
  for (const s of [-1, 1])
    c.add(ring(0.038, 0.011), "#c8402e", paint, {
      at: [1.86 + s * 0.045, 0.96, BACK + 0.14],
    });
  rug(c, 3.1, 0, 1.5, 0.66, "stripes", "#efe2c4", 0.34);
}

function washroom({ solid: c, soft }: Bench): void {
  // A tin bath, painted, with a brass lip.
  const t = new Craft();
  t.add(
    sculpt(
      (px, py, pz) => {
        const flare = (py - 0.3) * (0.16 + 0.1 * Math.abs(px));
        const r =
          Math.hypot(Math.max(0, Math.abs(px) - 0.36), pz * 1.02) - flare;
        return (
          Math.max(
            r - 0.27,
            0.08 - py,
            py - 0.56,
            -Math.max(r - 0.225, 0.14 - py)
          ) * 0.85
        );
      },
      [-0.76, 0.04, -0.42, 0.76, 0.62, 0.42],
      0.032
    ),
    "#3c8f8a",
    gloss
  );
  t.add(
    tube(
      [
        [-0.64, 0.58, 0.14],
        [-0.36, 0.565, 0.32],
        [0.36, 0.565, 0.32],
        [0.64, 0.58, 0.14],
      ],
      0.024,
      18,
      8
    ),
    GILT,
    brass
  );
  for (const y of [0.22, 0.42])
    t.add(
      tube(
        [
          [-0.56, y, 0.13],
          [-0.34, y - 0.005, 0.245 + y * 0.1],
          [0.34, y - 0.005, 0.245 + y * 0.1],
          [0.56, y, 0.13],
        ],
        0.008,
        16,
        5
      ),
      "#f0e4c8",
      paint
    );
  for (const s of [-1, 1])
    t.add(ball(0.055, 9), GILT, brass, {
      at: [s * 0.4, 0.05, 0.2],
      size: [0.9, 1.1, 0.9],
    });
  c.take(t, { at: [6.75, 0, Z_WALL + 0.02] });
  // The rail the curtain runs on, and the shower it is for: a watering can.
  c.add(
    tube(
      [
        [6.05, 2.0, -0.66],
        [7.42, 2.0, -0.66],
      ],
      0.014,
      2,
      7
    ),
    GILT,
    brass
  );
  for (const x of [6.07, 7.4])
    c.add(rod(0.01, 0.01, 0.5, 6), GILT, brass, { at: [x, 2.02, -0.66] });
  // A washstand, with a basin let into it.
  table(c, 7.5, 8.1, 0, 0.8, "#f2ead6", undefined, 0.5);
  c.add(
    curvy(
      [
        [0.05, -0.13],
        [0.16, -0.1],
        [0.2, 0],
      ],
      8,
      20
    ),
    "#eef0ea",
    china,
    { at: [7.8, 0.66, -1.0] }
  );
  // Dentures have a glass of their own; brushes are in a row by size.
  c.add(block(0.34, 0.022, 0.1, 0.006), GILT, brass, {
    at: [8.16, 1.16, WALL + 0.04],
  });
  c.add(rod(0.036, 0.042, 0.1, 12), "#bfe0dc", glass, {
    at: [8.07, 1.18, WALL + 0.05],
  });
  c.add(block(0.045, 0.02, 0.03, 0.007), "#fbf4ea", china, {
    at: [8.07, 1.2, WALL + 0.06],
  });
  for (const [i, color] of ["#c8503a", "#e9a23c", "#4f8f95"].entries()) {
    const h = 0.15 - i * 0.03;
    c.add(rod(0.008, 0.008, h, 6), color, paint, {
      at: [8.18 + i * 0.055, 1.18, WALL + 0.05],
    });
    c.add(block(0.016, 0.035, 0.03, 0.004), "#fbf4ea", felt, {
      at: [8.18 + i * 0.055, 1.17 + h, WALL + 0.06],
    });
  }
  // A towel on a ring.
  hoop(c, 5.94, 1.24, 0.085);
  for (let i = 0; i < 4; i += 1)
    soft.add(
      drape(0.17 + i * 0.004, 0.14, 2, 0.02),
      i % 2 ? "#c8503a" : "#f4ecd8",
      cloth,
      { at: [5.94, 0.63 + i * 0.14, WALL + 0.06] }
    );
  // A mat.
  c.add(block(0.94, 0.03, 0.42, 0.014), "#e8785a", felt, {
    at: [6.75, 0, -0.1],
  });
  for (let i = 0; i < 9; i += 1)
    for (const s of [-1, 1])
      c.add(ball(0.022, 6), "#f6d9b0", felt, {
        at: [6.35 + i * 0.1, 0.026, -0.1 + s * 0.17],
        size: [1, 0.6, 1],
      });
}

function pan(c: Craft, x: number, y: number, r: number, turn: number): void {
  const o = new Craft();
  o.add(
    turned(
      [
        [0, 0],
        [r * 0.92, 0],
        [r, 0.01],
        [r, 0.07],
        [r * 1.04, 0.075],
      ],
      24
    ),
    "#d9753c",
    { ...brass, rough: 0.2 },
    { turn: [-PI / 2, 0, 0], at: [0, -r - 0.1, 0.075] }
  );
  o.add(block(0.026, 0.17, 0.014, 0.005), IRON, iron, { at: [0, -0.14, 0.03] });
  c.take(o, { at: [x, y, WALL + 0.05], turn: [0, 0, turn] });
}

function galley({ solid: c, soft }: Bench): void {
  table(c, 10.8, 12.05, 0, 0.74, "#b8743c", undefined);
  // An oilcloth over it, in checks.
  c.add(sheet(1.24, 0.56, 0.5, 0.5), "#f4dcc4", paint, {
    at: [11.425, 0.744, -0.72],
    turn: [-PI / 2, 0, 0],
  });
  for (let i = 0; i < 12; i += 1)
    for (let j = 0; j < 5; j += 1)
      if ((i + j) % 2)
        c.add(sheet(0.104, 0.112), "#c8503a", paint, {
          at: [10.857 + i * 0.1035, 0.746, -0.72 - j * 0.112],
          turn: [-PI / 2, 0, 0],
        });
  // Two rings on a counter; under it, pans on open shelves.
  const [x0, x1] = [12.15, 12.95];
  const mid = (x0 + x1) / 2;
  c.add(block(0.86, 0.06, 0.66, 0.014), "#efe6d0", china, {
    at: [mid, 0.84, Z_WALL],
  });
  c.add(block(0.88, 0.035, 0.02, 0.008), GILT, brass, {
    at: [mid, 0.855, Z_WALL + 0.34],
  });
  for (const x of [x0 + 0.02, x1 - 0.02])
    c.add(block(0.05, 0.84, 0.6, 0.012), SEA_GREEN, gloss, {
      at: [x, 0, Z_WALL],
    });
  for (const y of [0.05, 0.42])
    c.add(block(0.76, 0.03, 0.56, 0.008), SEA_GREEN, gloss, {
      at: [mid, y, Z_WALL],
    });
  for (const [x, r, h, color] of [
    [12.34, 0.13, 0.19, "#d9753c"],
    [12.68, 0.15, 0.13, "#3f5f86"],
  ] as const) {
    c.add(
      rod(r, r, h, 20),
      color,
      { ...brass, rough: 0.24 },
      {
        at: [x, 0.45, Z_WALL + 0.06],
      }
    );
    c.add(rod(r * 1.05, r * 0.95, 0.02, 20), color, brass, {
      at: [x, 0.45 + h, Z_WALL + 0.06],
    });
    c.add(ball(0.022, 8), IRON, iron, { at: [x, 0.49 + h, Z_WALL + 0.06] });
  }
  for (let i = 0; i < 4; i += 1)
    c.add(
      turned(
        [
          [0, 0],
          [0.06, 0],
          [0.13, 0.05],
          [0.135, 0.055],
        ],
        18
      ),
      i % 2 ? "#f4ecd8" : "#8fb8b0",
      china,
      { at: [12.4, 0.08 + i * 0.022, Z_WALL + 0.06] }
    );
  c.add(
    curvy(
      [
        [0.09, 0],
        [0.13, 0.1],
        [0.1, 0.22],
        [0.11, 0.24],
      ],
      10,
      18
    ),
    "#e0c08a",
    china,
    { at: [12.72, 0.08, Z_WALL + 0.06] }
  );
  c.add(ring(0.09, 0.016), IRON, iron, {
    at: [12.34, 0.925, -0.9],
    turn: [PI / 2, 0, 0],
  });
  for (let i = 0; i < 4; i += 1)
    c.add(block(0.2, 0.014, 0.014, 0.004), IRON, iron, {
      at: [12.34, 0.93, -0.9],
      turn: [0, (i * PI) / 4, 0],
    });
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * PI * 2;
    c.add(rod(0.011, 0.002, 0.035, 5), "#6fb6ff", paper, {
      at: [12.34 + Math.cos(a) * 0.06, 0.905, -0.9 + Math.sin(a) * 0.06],
      glow: 2,
    });
  }
  // Pans, biggest first, on a brass rail.
  c.add(
    tube(
      [
        [12.12, 1.78, WALL + 0.06],
        [13.02, 1.78, WALL + 0.06],
      ],
      0.011,
      2,
      6
    ),
    GILT,
    brass
  );
  pan(c, 12.26, 1.79, 0.13, 0.03);
  pan(c, 12.56, 1.79, 0.105, -0.05);
  pan(c, 12.81, 1.79, 0.08, 0.04);
  c.add(block(0.03, 0.22, 0.012, 0.005), "#b8743c", oiled, {
    at: [12.97, 1.5, WALL + 0.07],
  });
  c.add(ball(0.04, 10), "#b8743c", oiled, {
    at: [12.97, 1.49, WALL + 0.07],
    size: [1, 1.3, 0.4],
  });
  // Mugs under a shelf, all swinging the same way, and jars on it.
  shelf(c, 10.66, 11.1, 1.52, 0.22, SEA_GREEN);
  for (const [i, [color, h]] of (
    [
      ["#e9a23c", 0.17],
      ["#c8503a", 0.13],
      ["#8f9f5a", 0.19],
    ] as const
  ).entries()) {
    const x = 10.75 + i * 0.13;
    c.add(rod(0.046, 0.046, h, 14), color, glass, {
      at: [x, 1.52, WALL + 0.07],
      glow: 0.08,
    });
    c.add(rod(0.05, 0.05, 0.025, 14), "#f2e6c8", cloth, {
      at: [x, 1.52 + h, WALL + 0.07],
    });
  }
  for (const [i, color] of ["#f4ecd8", "#c8503a", "#4f8f95"].entries()) {
    const x = 10.76 + i * 0.13;
    c.add(ring(0.018, 0.005), GILT, brass, { at: [x, 1.468, WALL + 0.14] });
    c.add(rod(0.034, 0.04, 0.085, 14), color, china, {
      at: [x, 1.365, WALL + 0.14],
      turn: [0, 0, 0.14],
    });
  }
  // Hung up to dry, head down, each with the same look.
  const line: [number, number, number][] = [
    [10.64, 2.2, -1.2],
    [11.3, 2.04, -1.2],
    [12.08, 2.2, -1.2],
  ];
  c.add(tube(line, 0.007, 16, 5), "#e6d6ac", felt);
  for (let i = 0; i < 7; i += 1) {
    const k = (i + 0.5) / 7;
    const x = 10.64 + k * 1.44;
    const y = 2.2 - Math.sin(k * PI) * 0.14;
    const f = new Craft();
    f.add(
      sculpt(
        melt(0.02, egg(0, -0.12, 0, 0.042, 0.1, 0.022)),
        [-0.07, -0.25, -0.04, 0.07, 0.0, 0.04],
        0.018
      ),
      i === 4 ? "#e8785a" : "#8fa9b8",
      { ...china, rough: 0.24 }
    );
    for (const s of [-1, 1])
      f.add(
        rod(0.022, 0.004, 0.05, 4),
        i === 4 ? "#c8503a" : "#6f8ea2",
        paint,
        {
          at: [0, -0.03, 0],
          turn: [0, 0, s * 0.5],
          size: [1, 1, 0.3],
        }
      );
    f.add(ball(0.011, 7), "#fbf4ea", china, { at: [0.008, -0.175, 0.022] });
    f.add(ball(0.006, 6), "#1c1a18", china, { at: [0.008, -0.177, 0.031] });
    soft.take(f, { at: [x, y, -1.19], turn: [0, 0, Math.sin(i * 2) * 0.08] });
  }
  hangOwn(c, {
    x: 10.84,
    y: 1.98,
    w: 0.26,
    h: 0.26,
    of: "cakes",
    frame: "wood",
  });
}

/** A ball of green glass in a net. */
function float(
  c: Craft,
  x: number,
  y: number,
  z: number,
  r: number,
  glow: number
): void {
  c.add(ball(r, 16), "#5fc09a", glass, { at: [x, y, z], glow });
  for (const t of [-0.9, 0, 0.9])
    c.add(ring(r * 1.02, 0.008), "#e6d2a0", felt, {
      at: [x, y, z],
      turn: [0.2, t, 0],
    });
  c.add(ring(r * 1.02, 0.008), "#e6d2a0", felt, {
    at: [x, y, z],
    turn: [PI / 2, 0, 0],
  });
}

function stores({ solid: c, soft }: Bench): void {
  // A workbench with a vice.
  const [x0, x1] = [14.4, 15.1];
  const mid = (x0 + x1) / 2;
  for (let i = 0; i < 4; i += 1)
    c.add(
      block(0.78, 0.05, 0.155, 0.012),
      ["#a9794a", "#b98752", "#9c6c40", "#b07f4c"][i],
      bare,
      { at: [mid, 0.57, Z_WALL - 0.24 + i * 0.16] }
    );
  for (const s of [-1, 1])
    for (const z of [-0.24, 0.24])
      c.add(block(0.07, 0.57, 0.07, 0.012), "#9c6c40", bare, {
        at: [mid + s * 0.31, 0, Z_WALL + z],
      });
  c.add(block(0.68, 0.06, 0.03, 0.008), "#9c6c40", bare, {
    at: [mid, 0.48, Z_WALL + 0.27],
  });
  // Tins, all of one kind: she found a bargain.
  shelf(c, 14.3, 15.22, 1.42, 0.26, "#8a5c34");
  for (let j = 0; j < 2; j += 1)
    for (let i = 0; i < 7 - j * 2; i += 1) {
      const x = 14.4 + i * 0.12 + j * 0.12 + Math.sin(i * 3 + j) * 0.006;
      const y = 1.42 + j * 0.125;
      c.add(rod(0.05, 0.05, 0.12, 14), "#d9d2c2", iron, {
        at: [x, y, WALL + 0.1],
      });
      c.add(
        rod(0.0515, 0.0515, 0.085, 14),
        i === 4 && !j ? "#4f8f95" : "#e0913c",
        paper,
        {
          at: [x, y + 0.017, WALL + 0.1],
        }
      );
      c.add(ball(0.019, 8), "#fbf0d9", paper, {
        at: [x, y + 0.06, WALL + 0.15],
        size: [1.35, 0.75, 0.3],
      });
    }
  hangOwn(c, {
    x: 14.76,
    y: 1.02,
    w: 0.3,
    h: 0.3,
    of: "catch",
    frame: "none",
    tilt: -0.04,
  });
  // Oars, and a net over them, with what it caught: a boot and a star.
  for (const s of [-1, 1]) {
    const o = new Craft();
    o.add(rod(0.02, 0.02, 1.3, 8), "#d8a768", oiled);
    o.add(block(0.13, 0.42, 0.022, 0.01), RED, gloss, { at: [0, 1.22, 0] });
    o.add(block(0.132, 0.07, 0.024, 0.01), CREAM, gloss, { at: [0, 1.5, 0] });
    c.take(o, {
      at: [13.98 - s * 0.34, 0.95, WALL + 0.03 + (s + 1) * 0.012],
      turn: [0, 0, -s * 0.44],
      size: 0.82,
    });
  }
  // Glass floats in the corner, that hold the light.
  float(c, 16.76, 1.5, -1.2, 0.16, 0.5);
  float(c, 17.0, 1.24, -1.28, 0.11, 0.4);
  float(c, 16.94, 1.74, -1.3, 0.09, 0.55);
  c.add(
    tube(
      [
        [16.84, 2.56, -1.25],
        [16.8, 2.1, -1.22],
        [16.77, 1.66, -1.2],
      ],
      0.01,
      8,
      5
    ),
    "#e6d2a0",
    felt
  );
  c.add(
    tube(
      [
        [16.96, 2.56, -1.3],
        [16.96, 1.4, -1.29],
      ],
      0.008,
      4,
      5
    ),
    "#e6d2a0",
    felt
  );
  bunting(
    soft,
    [13.32, 2.42, -1.3],
    [15.3, 2.42, -1.3],
    0.12,
    ["#c8503a", "#e9a23c", "#3f7d86", "#f2e6c8"],
    0.11
  );
}

export function buildLower(b: Bench): void {
  bunks(b);
  washroom(b);
  galley(b);
  stores(b);
  sconce(b.solid, 1.96, 1.72, "#ffcf8c", 0.24);
  bottle(b.solid, [11.06, 1.52, WALL + 0.08], "#6a8f4a", 0.2, 0.1, 0.7);
}
