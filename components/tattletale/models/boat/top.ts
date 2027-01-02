import {
  ball,
  block,
  brass,
  china,
  Craft,
  curvy,
  felt,
  paper,
  ring,
  rod,
  sheet,
  tube,
  turned,
} from "../../craft/mesh";
import { BACK, floorY, Z_WALL } from "../../engine/layout";
import { CREAM, GILT, RED, VARNISH, type Bench } from "./hull";
import {
  bunting,
  gloss,
  oiled,
  PI,
  rug,
  sconce,
  table,
  WALL,
  type V3,
} from "./joinery";
import { hangOwn, ownPicture } from "./pictures";

/** The top deck: where she is steered from, and where it is decided where. */

const Y = floorY(2);

/** Eight spokes, and worn where hands go. */
function helm(c: Craft, x: number, y: number, z: number, r: number): void {
  const w = new Craft();
  w.add(ring(r, 0.034), VARNISH, oiled);
  w.add(ring(r - 0.05, 0.012), GILT, brass, { at: [0, 0, 0.02] });
  w.add(ring(r * 0.36, 0.022), VARNISH, oiled);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * PI * 2;
    w.add(
      turned(
        [
          [0.014, 0],
          [0.024, r * 0.3],
          [0.014, r * 0.55],
          [0.022, r * 0.8],
          [0.016, r],
          [0.016, r + 0.05],
          [0.027, r + 0.1],
          [0.014, r + 0.16],
          [0.002, r + 0.17],
        ],
        9
      ),
      i ? VARNISH : "#e0a04c",
      oiled,
      { turn: [0, 0, a] }
    );
  }
  w.add(rod(0.075, 0.06, 0.06, 16), GILT, brass, {
    at: [0, 0, -0.01],
    turn: [PI / 2, 0, 0],
  });
  c.take(w, { at: [x, y, z], turn: [0, 0, 0.14] });
}

function wheelhouse({ solid: c }: Bench): void {
  // The desk she is steered from.
  const [x0, x1] = [4.9, 5.75];
  const mid = (x0 + x1) / 2;
  c.add(block(0.9, 0.05, 0.62, 0.016), VARNISH, oiled, {
    at: [mid, Y + 0.75, Z_WALL],
  });
  c.add(block(0.8, 0.75, 0.5, 0.012), "#9a5630", oiled, {
    at: [mid, Y, Z_WALL - 0.02],
  });
  c.add(block(0.92, 0.03, 0.02, 0.008), GILT, brass, {
    at: [mid, Y + 0.785, Z_WALL + 0.315],
  });
  for (const s of [-1, 1])
    c.add(block(0.34, 0.52, 0.014, 0.006), "#b0683a", oiled, {
      at: [mid + s * 0.19, Y + 0.12, Z_WALL + 0.235],
    });
  // Dials: how fast, how far, and how long until tea.
  for (const [i, color] of ["#f4ecd8", "#f4ecd8", "#f2c45a"].entries()) {
    const x = mid + (i - 1) * 0.25;
    c.add(rod(0.082, 0.082, 0.02, 20), color, paper, {
      at: [x, Y + 0.48, Z_WALL + 0.25],
      turn: [PI / 2, 0, 0],
      glow: 0.3,
    });
    c.add(ring(0.084, 0.014), GILT, brass, {
      at: [x, Y + 0.48, Z_WALL + 0.27],
    });
    c.add(block(0.01, 0.062, 0.006, 0.002), "#a8281e", paper, {
      at: [x, Y + 0.48, Z_WALL + 0.278],
      turn: [0, 0, [0.7, -0.5, -1.4][i]],
    });
  }
  helm(c, mid, Y + 1.5, BACK + 0.24, 0.36);
  c.add(rod(0.05, 0.05, 0.2, 12), GILT, brass, {
    at: [mid, Y + 1.5, BACK + 0.03],
    turn: [PI / 2, 0, 0],
  });
  // What the captain wants of the engine: the needle is stuck at "soup".
  const t = [4.5, Y, -1.18] as const;
  c.add(
    curvy(
      [
        [0.13, 0],
        [0.12, 0.04],
        [0.045, 0.1],
        [0.04, 0.8],
        [0.075, 0.86],
      ],
      16,
      16
    ),
    GILT,
    brass,
    { at: t }
  );
  c.add(rod(0.215, 0.215, 0.13, 26), GILT, brass, {
    at: [t[0], t[1] + 1.05, t[2] - 0.065],
    turn: [PI / 2, 0, 0],
  });
  c.take(ownPicture("telegraph", 0.4, 0.4, true), {
    at: [t[0], t[1] + 0.85, t[2] + 0.07],
  });
  c.add(ring(0.2, 0.024), GILT, brass, {
    at: [t[0], t[1] + 1.05, t[2] + 0.07],
  });
  // Its handle.
  c.add(rod(0.03, 0.03, 0.05, 12), GILT, brass, {
    at: [t[0], t[1] + 1.05, t[2] + 0.07],
    turn: [PI / 2, 0, 0],
  });
  c.add(rod(0.012, 0.01, 0.34, 7), GILT, brass, {
    at: [t[0], t[1] + 1.05, t[2] + 0.11],
    turn: [0, 0, -0.62],
  });
  c.add(rod(0.02, 0.024, 0.11, 9), RED, gloss, {
    at: [t[0] + 0.19, t[1] + 1.315, t[2] + 0.11],
    turn: [0, 0, -0.62],
  });
  sconce(c, 7.94, Y + 2.24, "#ffd08a", 0.3);
  rug(c, 5.45, Y, 1.24, 1.24, "compass", "#d9b878", 0.36, true);
}

/** Voice pipes, one to each deck, a stopper in each. She listens at all. */
function pipes(c: Craft, x: number, y: number): void {
  for (const [dx, top, color] of [
    [0, 0.02, "#c8503a"],
    [0.15, 0.18, "#e9a23c"],
    [0.3, -0.06, "#4f8f95"],
  ] as const) {
    c.add(
      tube(
        [
          [x + dx, y + 1.24, WALL + 0.03],
          [x + dx, y + top + 0.2, WALL + 0.03],
          [x + dx, y + top + 0.02, WALL + 0.06],
          [x + dx, y + top + 0.02, WALL + 0.15],
        ],
        0.024,
        18,
        9
      ),
      GILT,
      brass
    );
    c.add(
      curvy(
        [
          [0.026, 0],
          [0.036, 0.04],
          [0.07, 0.085],
        ],
        8,
        16
      ),
      GILT,
      brass,
      { at: [x + dx, y + top + 0.02, WALL + 0.12], turn: [1.25, 0, 0] }
    );
    c.add(rod(0.05, 0.05, 0.02, 14), color, gloss, {
      at: [x + dx, y + top - 0.005, WALL + 0.19],
      turn: [1.25, 0, 0],
    });
  }
  for (const k of [0.5, 1.02])
    c.add(block(0.4, 0.03, 0.03, 0.008), VARNISH, oiled, {
      at: [x + 0.15, y + k, WALL + 0.04],
    });
}

function chartroom({ solid: c, soft }: Bench): void {
  table(c, 10.6, 12.1, Y, 0.74, VARNISH, "#3d5f58", 0.68);
  // A chart laid out on it, curling at one end, held by nobody.
  c.add(sheet(0.98, 0.42, 0.98, 0.42), "#f2e2b8", paper, {
    at: [11.3, Y + 0.747, -0.8],
    turn: [-PI / 2, 0, 0.03],
  });
  c.add(
    tube(
      [
        [11.02, Y + 0.752, -1.1],
        [11.2, Y + 0.752, -0.94],
        [11.42, Y + 0.752, -1.08],
        [11.66, Y + 0.752, -0.9],
      ],
      0.006,
      20,
      4
    ),
    "#c8402e",
    paper
  );
  // Where to dig. It is a picnic.
  hangOwn(c, {
    x: 11.35,
    y: Y + 1.43,
    w: 0.86,
    h: 0.66,
    of: "treasure",
    frame: "rope",
  });
  // Charts, rolled: each in a hole of its own.
  const [x0, x1] = [12.25, 12.75];
  const mid = (x0 + x1) / 2;
  c.add(block(0.56, 0.045, 0.6, 0.014), VARNISH, oiled, {
    at: [mid, Y + 0.555, Z_WALL],
  });
  c.add(block(0.5, 0.555, 0.5, 0.01), "#3a2418", oiled, {
    at: [mid, Y, Z_WALL - 0.02],
  });
  for (let i = 0; i < 4; i += 1)
    c.add(block(0.022, 0.53, 0.54, 0.006), VARNISH, oiled, {
      at: [mid - 0.24 + i * 0.16, Y + 0.02, Z_WALL + 0.01],
    });
  for (const y of [0.02, 0.195, 0.37])
    c.add(block(0.5, 0.022, 0.54, 0.006), VARNISH, oiled, {
      at: [mid, Y + y, Z_WALL + 0.01],
    });
  for (let i = 0; i < 3; i += 1)
    for (let j = 0; j < 3; j += 1) {
      if (i === 1 && j === 2) continue;
      const at = [mid - 0.16 + i * 0.16, Y + 0.105 + j * 0.175, -1.18] as const;
      const out = 0.42 + Math.sin(i * 3 + j * 5) * 0.05;
      c.add(rod(0.052, 0.052, out, 14), j % 2 ? "#e6d2a0" : "#f2e6c8", paper, {
        at,
        turn: [PI / 2, 0, 0],
      });
      c.add(rod(0.03, 0.03, 0.004, 12), "#a58a5c", paper, {
        at: [at[0], at[1], at[2] + out],
        turn: [PI / 2, 0, 0],
      });
      c.add(rod(0.0545, 0.0545, 0.02, 14), "#c8503a", felt, {
        at: [at[0], at[1], at[2] + out - 0.07],
        turn: [PI / 2, 0, 0],
      });
    }
  // A star finder on the wall, all rings.
  const s: V3 = [10.28, Y + 1.72, WALL + 0.05];
  for (const [r, t] of [
    [0.17, 0],
    [0.13, 0.9],
    [0.09, -0.7],
  ] as const)
    c.add(ring(r, 0.011), GILT, brass, { at: s, turn: [0.2, t, 0.4] });
  c.add(ball(0.04, 12), "#ffcf7a", china, { at: s, glow: 1.3 });
  c.add(ball(0.016, 8), "#4f8f95", china, {
    at: [s[0] + 0.16, s[1] + 0.05, s[2] + 0.03],
  });
  // The top of the slide: an arch, painted like a fair.
  const arch = new Craft();
  for (const k of [-1, 1])
    for (let i = 0; i < 9; i += 1)
      arch.add(rod(0.04, 0.04, 0.2, 10), i % 2 ? CREAM : RED, gloss, {
        at: [k * 0.34, i * 0.2, 0],
      });
  for (let i = 0; i < 11; i += 1) {
    const a = ((i + 0.5) / 11) * PI;
    arch.add(
      rod(0.04, 0.04, 0.1, 10).translate(0, -0.05, 0),
      i % 2 ? CREAM : RED,
      gloss,
      {
        at: [Math.cos(a) * 0.34, 1.8 + Math.sin(a) * 0.34, 0],
        turn: [0, 0, a],
      }
    );
    if (i % 2)
      arch.add(ball(0.026, 8), "#ffdc9a", china, {
        at: [Math.cos(a) * 0.34, 1.8 + Math.sin(a) * 0.34, 0.05],
        glow: 1.8,
      });
  }
  c.take(arch, { at: [13.44, Y, -0.66], size: [0.92, 1, 1] });
  rug(c, 11.35, Y, 2.0, 0.84, "checks", "#8fa4c0", 0.34);
  bunting(
    soft,
    [8.76, Y + 2.46, -1.3],
    [10.1, Y + 2.46, -1.3],
    0.1,
    ["#e9a23c", "#8fa4c0", "#c8503a"],
    0.11
  );
}

export function buildTop(b: Bench): void {
  wheelhouse(b);
  pipes(b.solid, 5.88, Y + 1.0);
  chartroom(b);
}
