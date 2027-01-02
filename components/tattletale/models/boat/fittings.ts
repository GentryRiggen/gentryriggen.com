import type { Spot } from "@/lib/tattletale/types";
import {
  ball,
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
  tube,
  turned,
  wood,
} from "../../craft/mesh";
import { egg, limb, melt, sculpt } from "../../craft/sculpt";
import type { Cover } from "../covers";
import type { HomePart } from "../dress";
import { CREAM, GILT, IRON, RED, VARNISH } from "./hull";
import { glass, gloss, oiled, PI } from "./joinery";

/** What moves indoors: doors, what you hide behind, and the bell. */

// ---- Doors

const DOOR = ["#2f6b66", "#b04a30", "#2b4570"] as const;

/** Round at the top, with a porthole to see who is coming. */
export function buildHatch(f: number): Craft {
  const c = new Craft();
  const color = DOOR[f];
  // Flat paint: a lamp close by would bleach a glossy one.
  const flat = { ...paint, rough: 0.8 };
  c.add(block(1.0, 1.96, 0.05, 0.014), color, flat, { at: [0.5, 0, 0] });
  for (const s of [-1, 1]) {
    const z = s * 0.027;
    c.add(block(0.68, 0.72, 0.016, 0.006), color, flat, { at: [0.5, 0.3, z] });
    c.add(block(0.92, 0.17, 0.014, 0.005), GILT, brass, { at: [0.5, 0.03, z] });
    for (const x of [0.1, 0.5, 0.9])
      c.add(ball(0.011, 6), "#8a5a2a", brass, { at: [x, 0.115, s * 0.036] });
    c.add(rod(0.17, 0.17, 0.012, 24), "#ffd28a", glass, {
      at: [0.5, 1.46, s * 0.03],
      turn: [PI / 2, 0, 0],
      glow: 0.35,
    });
    c.add(ring(0.185, 0.026), GILT, brass, { at: [0.5, 1.46, s * 0.034] });
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * PI * 2;
      c.add(ball(0.01, 6), "#8a5a2a", brass, {
        at: [0.5 + Math.cos(a) * 0.187, 1.46 + Math.sin(a) * 0.187, s * 0.06],
      });
    }
    c.add(
      tube(
        [
          [0.9, 0.98, s * 0.03],
          [0.9, 0.98, s * 0.075],
          [0.8, 0.985, s * 0.08],
        ],
        0.015,
        10,
        7
      ),
      GILT,
      brass
    );
  }
  return c;
}

// ---- What you hide behind

/** A strip of cloth of many colours, in folds. */
function striped(
  c: Craft,
  w: number,
  h: number,
  n: number,
  colors: readonly string[],
  deep: number,
  y = 0
): void {
  for (let i = 0; i < n; i += 1)
    c.add(drape(w / n + 0.006, h, 1, deep), colors[i % colors.length], cloth, {
      at: [(i + 0.5 - n / 2) * (w / n), y, 0],
    });
}

const VEILS: Partial<
  Record<Spot["kind"], [(c: Craft) => void, readonly [number, number, number]]>
> = {
  curtain: [
    (c) => {
      c.add(drape(0.86, 2.02, 6, 0.045), "#b8383c", cloth);
      c.add(drape(0.868, 0.05, 6, 0.05), "#e5bd68", felt, {
        at: [0, 0.07, 0.014],
      });
      c.add(block(0.98, 0.16, 0.14, 0.03), "#a33036", felt, {
        at: [0, 1.98, 0],
      });
      c.add(drape(0.97, 0.07, 20, 0.008), "#e5bd68", felt, {
        at: [0, 1.925, 0.066],
      });
      c.add(block(0.98, 0.022, 0.012, 0.004), "#e5bd68", felt, {
        at: [0, 1.99, 0.072],
      });
    },
    [0, 0.04, -1.14],
  ],
  // Under the stairs: canvas, on a brass rail.
  understairs: [
    (c) => {
      striped(c, 0.66, 1.43, 6, ["#f1e6cf", "#3f7d86"], 0.02);
      c.add(rod(0.01, 0.01, 0.7, 6).translate(0, -0.35, 0), GILT, brass, {
        at: [0, 1.44, 0],
        turn: [0, 0, PI / 2],
      });
    },
    [-0.01, 0.03, -0.47],
  ],
  bath: [
    (c) => {
      c.add(drape(1.26, 1.72, 8, 0.03), "#f4f0e2", cloth);
      // Little boats, going round and round.
      for (let i = 0; i < 9; i += 1)
        for (let j = 0; j < 3; j += 1) {
          const x = (i - 4 + (j % 2) * 0.5 - 0.25) * 0.14;
          const a = ((x / 1.26 + 0.5) * 8 * PI * 2) % (PI * 2);
          if (Math.sin(a) < 0.1) continue;
          const y = 0.3 + j * 0.52;
          const z = Math.sin(a) * 0.033 + 0.008;
          c.add(block(0.09, 0.03, 0.006, 0.003), "#c8503a", felt, {
            at: [x, y, z],
          });
          c.add(rod(0.05, 0.002, 0.1, 3), "#3f7d86", felt, {
            at: [x, y + 0.04, z],
            size: [0.9, 1, 0.06],
          });
        }
      for (let i = 0; i < 9; i += 1)
        c.add(ring(0.028, 0.006), GILT, brass, {
          at: [(i - 4) * 0.15, 1.735, 0],
          turn: [0, PI / 2, 0],
        });
    },
    [-0.02, 0.26, -0.6],
  ],
  // Oilskins: three, and all yellow.
  coats: [
    (c) => {
      for (const [x, size, color] of [
        [-0.2, 0.94, "#e2a92c"],
        [0.02, 1, "#f2c038"],
        [0.23, 0.9, "#e8b030"],
      ] as const) {
        const o = new Craft();
        o.add(
          sculpt(
            (px, py, pz) => {
              const t = Math.max(0, 1 - py / 1.36);
              const w = 0.075 + Math.pow(t, 0.55) * 0.105;
              const fold = Math.sin(px * 40) * 0.016 * t;
              return (
                Math.max(
                  Math.hypot(px / 1.1, pz * 1.35 + fold) - w,
                  -py,
                  py - 1.36
                ) * 0.7
              );
            },
            [-0.23, -0.02, -0.16, 0.23, 1.4, 0.16],
            0.032
          ),
          color,
          { ...paint, rough: 0.3 }
        );
        for (const s of [-1, 1])
          o.add(
            tube(
              [
                [s * 0.08, 1.3, 0.02],
                [s * 0.16, 1.02, 0.05],
                [s * 0.165, 0.66, 0.06],
              ],
              [0.05, 0.055, 0.058],
              8,
              9
            ),
            color,
            { ...paint, rough: 0.3 }
          );
        for (let i = 0; i < 4; i += 1)
          o.add(block(0.055, 0.016, 0.014, 0.005), "#5a3a22", oiled, {
            at: [0, 0.4 + i * 0.22, 0.125],
          });
        // A wide collar, and the loop it hangs by: nobody is in it.
        for (const s of [-1, 1])
          o.add(block(0.15, 0.2, 0.03, 0.012), "#5a3a22", cloth, {
            at: [s * 0.055, 1.17, 0.075],
            turn: [-0.3, 0, s * 0.5],
          });
        o.add(ring(0.03, 0.008), "#5a3a22", felt, { at: [0, 1.4, 0] });
        for (const s of [-1, 1])
          o.add(block(0.1, 0.11, 0.016, 0.006), color, cloth, {
            at: [s * 0.09, 0.5, 0.128],
          });
        c.take(o, { at: [x, 0, x === 0.02 ? 0.03 : 0], size });
      }
    },
    [0, 0.2, -1.08],
  ],
  screen: [
    (c) => {
      // Three charts of the same bay, which don't agree.
      for (let i = 0; i < 3; i += 1) {
        const p = new Craft();
        p.add(block(0.4, 1.56, 0.026, 0.01), "#e9d5a4", paper, {
          at: [0, 0.06, 0],
        });
        p.add(block(0.36, 0.56 + i * 0.14, 0.008, 0.003), "#5f9a9c", paper, {
          at: [0, 0.08, 0.014],
        });
        for (const [dx, dy, r] of [
          [0, 0, 0.1],
          [0.1, -0.03, 0.07],
          [-0.1, 0.015, 0.05],
        ])
          p.add(ball(r, 14), ["#c9b36a", "#c98f54", "#9aa85e"][i], felt, {
            at: [(i - 1) * 0.04 + dx, 0.44 + i * 0.1 + dy, 0.02],
            size: [1, 0.8, 0.06],
          });
        p.add(
          tube(
            [
              [-0.13, 0.9 + i * 0.12, 0.02],
              [-0.02, 1.02 + i * 0.1, 0.022],
              [0.05, 1.2, 0.02],
              [0.14, 1.36, 0.02],
            ],
            0.006,
            12,
            5
          ),
          "#c8503a",
          felt
        );
        for (const t of [0.7, -0.7])
          p.add(block(0.075, 0.014, 0.008, 0.003), "#c8503a", felt, {
            at: [0.14, 1.37, 0.02],
            turn: [0, 0, t],
          });
        for (const s of [-1, 1]) {
          p.add(block(0.035, 1.68, 0.045, 0.01), VARNISH, oiled, {
            at: [s * 0.2, 0, 0],
          });
          p.add(ball(0.026, 8), GILT, brass, { at: [s * 0.2, 1.7, 0] });
        }
        for (const y of [0.05, 1.62])
          p.add(block(0.4, 0.04, 0.045, 0.01), VARNISH, oiled, {
            at: [0, y, 0],
          });
        c.take(p, {
          at: [(i - 1) * 0.36, 0, (i % 2) * 0.13],
          turn: [0, i % 2 ? -0.4 : 0.4, 0],
        });
      }
    },
    [0, 0, -0.66],
  ],
  // Sacks with a potato printed on, and one that isn't potatoes.
  sacks: [
    (c) => {
      for (const [x, y, s, color, turn] of [
        [-0.2, 0, 1.15, "#d3ba8c", 0.1],
        [0.21, 0, 1.2, "#bf9f70", -0.16],
        [0.02, 0.5, 1, "#e2cfa4", 0.05],
      ] as const) {
        const o = new Craft();
        o.add(
          sculpt(
            melt(
              0.07,
              egg(0, 0.2, 0, 0.2, 0.235, 0.17),
              egg(0.02, 0.5, 0, 0.1, 0.05, 0.08)
            ),
            [-0.27, -0.02, -0.24, 0.27, 0.6, 0.24],
            0.03
          ),
          color,
          cloth
        );
        o.add(ring(0.062, 0.015), "#c8503a", felt, {
          at: [0.01, 0.43, 0],
          turn: [PI / 2, 0, 0],
          size: [1, 0.85, 1],
        });
        o.add(ball(0.06, 10), y ? "#3f7d86" : "#8a5c34", felt, {
          at: [0, 0.2, 0.172],
          size: [1.3, 0.9, 0.14],
        });
        c.take(o, { at: [x, y, 0], size: s, turn: [0, 0, turn] });
      }
    },
    [0, 0, -0.86],
  ],
  armchair: [
    (c) => {
      // The captain's: buttoned leather, with wings.
      const hide = "#2f6b4f";
      const soft = { ...felt, rough: 0.72 };
      c.add(
        sculpt(
          melt(
            0.05,
            limb(-0.22, 0.95, 0, 0.13, 0.22, 0.95, 0, 0.13),
            egg(0, 0.52, 0, 0.35, 0.46, 0.14),
            limb(-0.35, 0.95, 0.03, 0.06, -0.37, 0.62, 0.12, 0.07),
            limb(0.35, 0.95, 0.03, 0.06, 0.37, 0.62, 0.12, 0.07)
          ),
          [-0.48, 0, -0.26, 0.48, 1.16, 0.28],
          0.036
        ),
        hide,
        soft,
        { at: [0, 0.06, -0.12] }
      );
      for (let j = 0; j < 3; j += 1)
        for (let i = 0; i < 4 - (j % 2); i += 1)
          c.add(ball(0.014, 7), GILT, brass, {
            at: [
              (i - (3 - (j % 2)) / 2) * 0.16,
              0.68 + j * 0.13,
              0.012 - Math.abs(j - 0.5) * 0.008,
            ],
          });
      c.add(block(0.7, 0.3, 0.48, 0.05), hide, soft, { at: [0, 0.1, 0.06] });
      c.add(block(0.6, 0.12, 0.44, 0.05), "#3a7e5e", soft, {
        at: [0, 0.36, 0.08],
      });
      for (const s of [-1, 1]) {
        c.add(
          sculpt(
            limb(0, 0.52, -0.16, 0.1, 0, 0.52, 0.2, 0.1),
            [-0.14, 0.34, -0.32, 0.14, 0.68, 0.36],
            0.033
          ),
          hide,
          soft,
          { at: [s * 0.37, 0, 0] }
        );
        c.add(block(0.13, 0.4, 0.44, 0.04), hide, soft, {
          at: [s * 0.37, 0.1, 0.06],
        });
        c.add(rod(0.07, 0.07, 0.014, 14), GILT, brass, {
          at: [s * 0.37, 0.52, 0.295],
          turn: [PI / 2, 0, 0],
        });
        c.add(rod(0.025, 0.04, 0.1, 9), GILT, brass, {
          at: [s * 0.3, 0, 0.22],
        });
      }
    },
    [0, 0, -0.8],
  ],
  // The tea bar.
  counter: [
    (c) => {
      c.add(block(0.9, 0.84, 0.3, 0.012), "#8c4a26", oiled, { at: [0, 0, 0] });
      for (let i = 0; i < 9; i += 1)
        c.add(rod(0.043, 0.043, 0.62, 10), i % 2 ? CREAM : RED, gloss, {
          at: [(i - 4) * 0.096, 0.13, 0.14],
        });
      c.add(block(0.92, 0.1, 0.34, 0.016), VARNISH, oiled, { at: [0, 0, 0.0] });
      c.add(block(0.96, 0.05, 0.46, 0.02), "#f0e6d2", china, {
        at: [0, 0.85, 0.02],
      });
      c.add(block(0.97, 0.024, 0.02, 0.006), GILT, brass, {
        at: [0, 0.862, 0.255],
      });
      c.add(
        tube(
          [
            [-0.42, 0.14, 0.26],
            [0.42, 0.14, 0.26],
          ],
          0.016,
          2,
          8
        ),
        GILT,
        brass
      );
      for (const s of [-1, 1])
        c.add(rod(0.012, 0.012, 0.13, 7).rotateX(PI / 2), GILT, brass, {
          at: [s * 0.36, 0.14, 0.14],
        });
    },
    [0, 0, -0.84],
  ],
  // A patched sail, drying.
  sail: [
    (c) => {
      c.add(drape(0.86, 1.82, 3, 0.05), "#f2e6ca", cloth);
      for (const [x, y, w, h, color, turn] of [
        [-0.2, 1.1, 0.2, 0.24, "#c8503a", 0.1],
        [0.16, 0.62, 0.24, 0.2, "#3f7d86", -0.14],
        [-0.1, 0.34, 0.16, 0.16, "#e9a23c", 0.24],
        [0.24, 1.36, 0.14, 0.16, "#8f9f5a", 0.08],
      ] as const) {
        const a = (x / 0.86 + 0.5) * 3 * PI * 2;
        const z = Math.sin(a) * 0.05 + 0.03;
        c.add(block(w, h, 0.012, 0.005), color, cloth, {
          at: [x, y, z],
          turn: [0, -Math.cos(a) * 0.5, turn],
        });
      }
      for (const [y, h] of [
        [0.1, 0.16],
        [1.56, 0.1],
      ])
        c.add(drape(0.864, h, 3, 0.053), "#b8442f", cloth, {
          at: [0, y, 0.008],
        });
      for (const y of [0.9, 1.5])
        c.add(drape(0.862, 0.014, 3, 0.052), "#c9a468", felt, {
          at: [0, y, 0.006],
        });
      for (let i = 0; i < 6; i += 1)
        c.add(ring(0.03, 0.007), "#d9bf8c", felt, {
          at: [(i - 2.5) * 0.15, 1.84, 0],
          turn: [0, PI / 2, 0],
        });
    },
    [0, 0.16, -1.0],
  ],
  // Signal flags in two strings. What they say, she won't tell.
  flags: [
    (c) => {
      const two = (x: number, rows: readonly string[][]) => {
        rows.forEach(([a, b, how], i) => {
          const y = 1.62 - i * 0.37;
          const o = new Craft();
          o.add(drape(0.37, 0.34, 1, 0.022), a, cloth);
          const z = 0.026;
          if (how === "x")
            for (const t of [0.72, -0.72])
              o.add(block(0.4, 0.07, 0.008, 0.003), b, cloth, {
                at: [0, 0.135, z],
                turn: [0, 0, t],
              });
          else if (how === "o")
            o.add(block(0.15, 0.15, 0.01, 0.003), b, cloth, {
              at: [0, 0.095, z],
            });
          else if (how === "+") {
            o.add(block(0.36, 0.08, 0.008, 0.003), b, cloth, {
              at: [0, 0.13, z],
            });
            o.add(block(0.08, 0.33, 0.008, 0.003), b, cloth, {
              at: [0, 0.005, z],
            });
          } else if (how === "|")
            o.add(block(0.18, 0.335, 0.012, 0.003), b, cloth, {
              at: [0.09, 0.003, z - 0.006],
            });
          else
            o.add(block(0.365, 0.16, 0.012, 0.003), b, cloth, {
              at: [0, 0.003, z - 0.004],
            });
          c.take(o, {
            at: [x, y, 0],
            turn: [0, 0, Math.sin(i * 2 + x * 9) * 0.03],
          });
        });
        c.add(rod(0.008, 0.008, 2.0, 5), "#e6d2a0", felt, {
          at: [x - 0.19, 0.06, 0],
        });
      };
      two(-0.19, [
        ["#f2e6c8", "#c8402e", "x"],
        ["#2b4f8a", "#f2e6c8", "o"],
        ["#e9b23c", "#2b2b38", "|"],
        ["#c8402e", "#f2e6c8", "+"],
        ["#f2e6c8", "#2b4f8a", "="],
      ]);
      two(0.2, [
        ["#2b4f8a", "#e9b23c", "+"],
        ["#e9b23c", "#c8402e", "o"],
        ["#c8402e", "#f2e6c8", "="],
        ["#f2e6c8", "#2b4f8a", "x"],
        ["#3f8a5a", "#f2e6c8", "|"],
      ]);
    },
    [0, 0.04, -1.08],
  ],
};

export function buildVeil(spot: Spot): Cover | null {
  const how = VEILS[spot.kind];
  if (!how) return null;
  const craft = new Craft();
  how[0](craft);
  craft.upright(wood.is);
  return { craft, at: [...how[1]] };
}

// ---- Home: the ship's bell

const TOP = 2.02;

/** A bell between two dolphins, over a clock that says how long there is. */
export function buildHome(): readonly HomePart[] {
  const body = new Craft();
  body.add(block(0.64, 0.1, 0.4, 0.02), VARNISH, oiled);
  body.add(block(0.54, 0.84, 0.32, 0.016), "#28466f", gloss, {
    at: [0, 0.1, 0],
  });
  for (const s of [-1, 1]) {
    body.add(rod(0.035, 0.035, 0.84, 12), GILT, brass, {
      at: [s * 0.265, 0.1, 0.15],
    });
    body.add(ball(0.046, 10), GILT, brass, { at: [s * 0.265, 0.12, 0.15] });
  }
  body.add(block(0.64, 0.06, 0.42, 0.02), VARNISH, oiled, { at: [0, 0.93, 0] });
  // The face of it, in a brass drum.
  body.add(rod(0.235, 0.235, 0.05, 32), GILT, brass, {
    at: [0, 0.54, 0.145],
    turn: [PI / 2, 0, 0],
  });
  body.add(rod(0.2, 0.2, 0.01, 32), "#f8eccf", china, {
    at: [0, 0.54, 0.192],
    turn: [PI / 2, 0, 0],
    glow: 0.42,
  });
  body.add(ring(0.212, 0.022), GILT, brass, { at: [0, 0.54, 0.2] });
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * PI * 2;
    const h = i % 3 ? 0.022 : 0.042;
    body.add(
      block(i % 3 ? 0.011 : 0.018, h, 0.006, 0.002).translate(0, -h / 2, 0),
      i % 3 ? IRON : RED,
      paint,
      {
        at: [Math.sin(a) * 0.162, 0.54 + Math.cos(a) * 0.162, 0.205],
        turn: [0, 0, -a],
      }
    );
  }
  // Two turned posts, and a round top for it to hang from.
  for (const s of [-1, 1]) {
    body.add(
      turned(
        [
          [0.055, 0],
          [0.055, 0.05],
          [0.03, 0.08],
          [0.045, 0.2],
          [0.045, 0.3],
          [0.026, 0.42],
          [0.04, 0.56],
          [0.05, 0.6],
          [0.05, 0.66],
        ],
        14
      ),
      VARNISH,
      oiled,
      { at: [s * 0.25, 0.98, 0] }
    );
    for (const y of [1.02, 1.58])
      body.add(rod(0.058, 0.058, 0.025, 14), GILT, brass, {
        at: [s * 0.25, y, 0],
      });
  }
  body.add(
    tube(
      Array.from({ length: 13 }, (_, i) => {
        const a = (i / 12) * PI;
        return [Math.cos(a) * 0.25, 1.66 + Math.sin(a) * 0.36, 0] as const;
      }),
      0.046,
      30,
      12
    ),
    VARNISH,
    oiled
  );
  body.add(ball(0.066, 14), GILT, brass, { at: [0, TOP + 0.05, 0] });
  // A gilt sun on top, looking pleased.
  for (let i = 0; i < 9; i += 1) {
    const a = ((i + 0.5) / 9) * PI;
    body.add(rod(0.022, 0.003, i % 2 ? 0.1 : 0.14, 5), GILT, brass, {
      at: [Math.cos(a) * 0.06, TOP + 0.05 + Math.sin(a) * 0.06, 0],
      turn: [0, 0, a - PI / 2],
      size: [1, 1, 0.5],
    });
  }

  // The bell itself, and a cord to ring it by.
  const bell = new Craft();
  bell.add(
    curvy(
      [
        [0.2, -0.42],
        [0.196, -0.395],
        [0.15, -0.33],
        [0.125, -0.22],
        [0.105, -0.13],
        [0.06, -0.09],
        [0.002, -0.085],
      ],
      24,
      30
    ),
    "#f0bc54",
    { ...brass, rough: 0.16 }
  );
  for (const [r, y] of [
    [0.187, -0.385],
    [0.128, -0.22],
    [0.113, -0.15],
  ])
    bell.add(ring(r, 0.007), "#ffd988", brass, {
      at: [0, y, 0],
      turn: [PI / 2, 0, 0],
    });
  bell.add(ring(0.03, 0.011), GILT, brass, { at: [0, -0.06, 0] });
  bell.add(ball(0.045, 12), IRON, iron, { at: [0, -0.43, 0] });
  const cord: [number, number, number][] = [
    [0, -0.46, 0],
    [0.005, -0.58, 0.01],
    [0, -0.72, 0],
  ];
  bell.add(tube(cord, 0.014, 10, 7), "#f2e6c8", felt);
  for (const y of [-0.52, -0.62])
    bell.add(ball(0.027, 9), "#c8402e", felt, { at: [0.003, y, 0.006] });
  bell.add(
    turned(
      [
        [0.03, -0.84],
        [0.026, -0.78],
        [0.012, -0.72],
      ],
      10
    ),
    "#c8402e",
    felt
  );

  const hand = (long: number, wide: number) => {
    const c = new Craft();
    c.add(block(wide, long, 0.008, 0.003), IRON, paint, { at: [0, -0.02, 0] });
    c.add(rod(wide * 1.7, 0.002, 0.05, 4), IRON, paint, {
      at: [0, long - 0.04, 0.004],
      size: [1, 1, 0.3],
    });
    c.add(ball(0.018, 9), GILT, brass, {
      at: [0, 0, 0.006],
      size: [1, 1, 0.6],
    });
    return c;
  };
  const z = -1.24;
  body.upright(wood.is);
  return [
    { craft: body, at: [0, 0, z], as: "body" },
    { craft: hand(0.1, 0.022), at: [0, 0.54, z + 0.212], as: "hour" },
    { craft: hand(0.155, 0.014), at: [0, 0.54, z + 0.222], as: "minute" },
    { craft: bell, at: [0, TOP - 0.02, z], as: "bob" },
  ];
}
