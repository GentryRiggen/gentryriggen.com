import { Group, Vector3, type Mesh } from "three";
import {
  ball,
  block,
  brass,
  cloth,
  Craft,
  felt,
  iron,
  knit,
  leather,
  paint,
  paper,
  ring,
  rod,
  skin,
  tube,
  type Stuff,
} from "../craft/mesh";
import { egg, limb, melt, press, sculpt } from "../craft/sculpt";
import { dome, Limb, mix, type Maker, type P3 } from "./rig";

/**
 * Gran. Small, round and quick; white wool hair in a bun with two knitting
 * needles through it, and spectacles that miss nothing. Forty years a
 * detective, and it shows in the eyebrows.
 */

export type Mouth = "calm" | "smile" | "o" | "grim" | "talk" | "grin";

export interface GranPose {
  /** Which way she is turned: 0 to you, 1 to the right, -1 to the left. */
  yaw: number;
  /** Bent forwards, from the hips. */
  lean: number;
  /** Tipped to her side. */
  tip: number;
  /** How far down (or up) her hips are. */
  sink: number;
  /** Moved from where she stands, in the room's own directions. */
  dx: number;
  dz: number;
  headYaw: number;
  headPitch: number;
  headTip: number;
  /** Hands, from between her shoulders: her left is +x, forwards +z. */
  left: P3;
  right: P3;
  /** Or hands on a spot in the room, from where she stands. */
  leftAt: P3 | null;
  rightAt: P3 | null;
  /** Feet, from under her. */
  footL: P3;
  footR: P3;
  /** Where the eyes look, -1 to 1. */
  look: [number, number];
  /** 0 shut, 1 open, more when startled. */
  lids: number;
  /** -1 cross, 0, 1 astonished. */
  brow: number;
  mouth: Mouth;
  hasGlass: boolean;
}

export const standing = (): GranPose => ({
  yaw: 0.6,
  lean: 0.06,
  tip: 0,
  sink: 0,
  dx: 0,
  dz: 0,
  headYaw: 0,
  headPitch: 0,
  headTip: 0,
  left: [0.25, -0.36, 0.12],
  right: [-0.25, -0.36, 0.12],
  leftAt: null,
  rightAt: null,
  footL: [0.1, 0, 0.02],
  footR: [-0.1, 0, 0.02],
  look: [0, 0],
  lids: 0.9,
  brow: 0,
  mouth: "calm",
  hasGlass: false,
});

const SKIN = "#e9b18c";
const WOOL = "#8a3f63";
const HAIR = "#ece6dc";
const tweed: Stuff = cloth;

const HIP = 0.5;

export class GranPuppet {
  readonly root = new Group();
  private readonly turn = new Group();
  private readonly hips = new Group();
  private readonly chest = new Group();
  readonly head = new Group();
  private readonly arms: [Limb, Limb];
  private readonly feet: [Mesh, Mesh];
  private readonly pupils: Mesh[] = [];
  private readonly lids: Mesh[] = [];
  private readonly brows: Mesh[] = [];
  private readonly mouths = new Map<Mouth, Mesh>();
  readonly glass: Mesh;
  /** What is in her hand when she is using a thing. */
  readonly hold = new Group();
  readonly hand: Group;
  private readonly lamp = new Group();

  constructor(make: Maker) {
    this.root.add(this.turn);
    this.turn.add(this.hips);
    this.hips.add(this.chest);

    // A tweed skirt with a check in it, and an apron.
    const skirt = new Craft();
    const check = (x: number, y: number, z: number) => {
      const a = Math.atan2(x, z) * 0.3;
      const u = Math.abs(((((a * 7.5) % 1) + 1) % 1) - 0.5);
      const v = Math.abs(((((y * 8) % 1) + 1) % 1) - 0.5);
      return u < 0.075 || v < 0.075 ? "#a8763e" : "#56654f";
    };
    skirt.add(
      sculpt(
        (x, y, z) => {
          const t = (0.16 - y) / 0.5;
          const r =
            0.215 +
            Math.max(0, t) * 0.13 +
            Math.cos(Math.atan2(x, z) * 9) * 0.014 * Math.max(0, t);
          return Math.max(
            (Math.hypot(x, z * 1.12) - r) * 0.9,
            y - 0.18,
            -0.34 - y
          );
        },
        [-0.4, -0.37, -0.38, 0.4, 0.22, 0.38],
        0.0265,
        check
      ),
      "#ffffff",
      tweed
    );
    skirt.add(
      sculpt(
        (x, y, z) => {
          const t = (0.16 - y) / 0.5;
          const r =
            0.24 +
            Math.max(0, t) * 0.13 +
            Math.cos(Math.atan2(x, z) * 9) * 0.014 * Math.max(0, t);
          return Math.max(
            Math.abs(Math.hypot(x, z * 1.12) - r) - 0.021,
            y - 0.12,
            -0.24 - y,
            Math.abs(x) - 0.16 + Math.max(0, y) * 0.25,
            -z
          );
        },
        [-0.2, -0.28, 0.05, 0.2, 0.18, 0.4],
        0.0235
      ),
      "#ecdfc4",
      cloth
    );
    skirt.add(block(0.15, 0.1, 0.02, 0.008), "#d9694a", cloth, {
      at: [0.055, -0.12, 0.262],
      turn: [-0.22, 0.1, 0],
    });
    this.hips.add(make(skirt));

    // A little brass lantern on her apron string, for under the stairs.
    const l = new Craft();
    l.add(ring(0.026, 0.005), "#d3a44d", brass, { at: [0, 0.062, 0] });
    l.add(rod(0.03, 0.012, 0.022, 10), "#d3a44d", brass, { at: [0, 0.03, 0] });
    l.add(rod(0.025, 0.027, 0.056, 10), "#ffc26a", paper, {
      at: [0, -0.026, 0],
      glow: 1.5,
    });
    for (let i = 0; i < 4; i += 1)
      l.add(rod(0.0035, 0.0035, 0.06, 4), "#a87c34", brass, {
        at: [
          Math.cos(i * 1.571 + 0.78) * 0.029,
          -0.028,
          Math.sin(i * 1.571 + 0.78) * 0.029,
        ],
      });
    l.add(rod(0.034, 0.034, 0.012, 10), "#d3a44d", brass, {
      at: [0, -0.038, 0],
    });
    this.lamp.add(make(l));
    this.lamp.position.set(0.205, 0.0, 0.2);
    this.hips.add(this.lamp);

    // A plum cardigan she knitted herself.
    const top = new Craft();
    const body = melt(
      0.07,
      egg(0, 0.11, 0, 0.235, 0.2, 0.2),
      egg(0, 0.35, -0.015, 0.2, 0.17, 0.155),
      egg(0, 0.25, 0.075, 0.175, 0.12, 0.13)
    );
    top.add(
      sculpt(
        (x, y, z) => Math.max(body(x, y, z), -0.02 - y),
        [-0.28, -0.05, -0.24, 0.28, 0.56, 0.26],
        0.024
      ),
      WOOL,
      knit
    );
    top.add(ring(0.205, 0.026), "#743253", knit, {
      at: [0, 0.0, 0],
      turn: [Math.PI / 2, 0, 0],
      size: [1.06, 0.92, 1],
    });
    top.add(
      tube(
        [
          [0.005, 0.02, 0.2],
          [0.006, 0.2, 0.213],
          [0.01, 0.36, 0.145],
          [0.02, 0.46, 0.1],
        ],
        0.016,
        12,
        6
      ),
      "#743253",
      knit
    );
    for (const [y, z] of [
      [0.07, 0.212],
      [0.17, 0.222],
      [0.27, 0.196],
    ])
      top.add(ball(0.018, 9), "#e5bd68", brass, {
        at: [0.008, y, z + 0.008],
        size: [1, 1, 0.5],
      });
    // A lace collar.
    for (let i = 0; i < 13; i += 1) {
      const a = -1.9 + (i / 12) * 3.8;
      top.add(ball(0.036, 9), "#f2ead6", cloth, {
        at: [
          Math.sin(a) * 0.118,
          0.445 - Math.cos(a) * 0.026,
          Math.cos(a) * 0.1 + 0.005,
        ],
        size: [1, 0.35, 1],
        turn: [0.4 * Math.cos(a), 0, -0.4 * Math.sin(a)],
      });
    }
    top.add(ball(0.027, 10), "#3f7f88", paint, {
      at: [0, 0.41, 0.125],
      size: [1, 1.25, 0.6],
    });
    top.add(rod(0.06, 0.055, 0.1, 12), SKIN, skin, { at: [0, 0.43, 0] });
    this.chest.add(make(top));
    this.chest.position.y = 0.13;

    const sleeve = () => {
      const c = new Craft();
      c.add(
        sculpt(
          melt(0.02, limb(0, 0, 0, 0.074, 0, -0.215, 0, 0.06)),
          [-0.09, -0.3, -0.09, 0.09, 0.09, 0.09],
          0.0215
        ),
        WOOL,
        knit
      );
      return make(c);
    };
    const fore = () => {
      const c = new Craft();
      c.add(
        sculpt(
          limb(0, 0, 0, 0.061, 0, -0.155, 0, 0.056),
          [-0.08, -0.23, -0.08, 0.08, 0.08, 0.08],
          0.02
        ),
        WOOL,
        knit
      );
      c.add(ring(0.05, 0.02), "#743253", knit, {
        at: [0, -0.175, 0],
        turn: [Math.PI / 2, 0, 0],
      });
      return make(c);
    };
    const hand = (s: number) => {
      const c = new Craft();
      c.add(
        sculpt(
          melt(
            0.022,
            egg(0, -0.03, 0.005, 0.046, 0.046, 0.034),
            limb(-0.024, -0.055, 0.01, 0.017, -0.026, -0.094, 0.022, 0.0135),
            limb(0.002, -0.06, 0.01, 0.018, 0.002, -0.103, 0.022, 0.0135),
            limb(0.027, -0.055, 0.01, 0.017, 0.03, -0.09, 0.022, 0.0135),
            limb(
              s * -0.038,
              -0.02,
              0.01,
              0.017,
              s * -0.062,
              -0.05,
              0.03,
              0.0135
            )
          ),
          [-0.09, -0.13, -0.05, 0.09, 0.03, 0.07],
          0.0125
        ),
        SKIN,
        skin
      );
      return make(c);
    };
    this.arms = [1, -1].map(
      (s) => new Limb(sleeve(), fore(), hand(s), 0.215, 0.2)
    ) as [Limb, Limb];
    for (const arm of this.arms) this.chest.add(arm.root);
    this.hand = this.arms[1].end;

    // Her magnifying glass.
    const g = new Craft();
    g.add(
      tube(
        [
          [0, 0, 0],
          [0, -0.13, 0],
        ],
        [0.015, 0.02],
        3,
        8
      ),
      "#4a2c1e",
      { ...leather, rough: 0.3 }
    );
    g.add(ring(0.085, 0.013), "#d3a44d", brass, { at: [0, 0.1, 0] });
    g.add(
      ball(0.082, 18),
      "#cfe6ea",
      { ...paint, rough: 0.04 },
      { at: [0, 0.1, 0], size: [1, 1, 0.1], glow: 0.18 }
    );
    this.glass = make(g);
    this.glass.position.set(0, -0.06, 0.035);
    this.glass.rotation.set(2.5, 0, 0);
    this.hand.add(this.glass, this.hold);

    // Tartan slippers with a bobble, under striped stockings.
    this.feet = [1, -1].map(() => {
      const c = new Craft();
      c.add(
        sculpt(
          press(
            0.02,
            melt(
              0.045,
              egg(0, 0.045, 0.045, 0.068, 0.052, 0.125),
              egg(0, 0.06, -0.035, 0.06, 0.056, 0.066)
            ),
            (_x, y) => y - 0.006
          ),
          [-0.09, -0.01, -0.13, 0.09, 0.14, 0.2],
          0.0175,
          (x, y, z) =>
            Math.abs(((((z * 15) % 1) + 1) % 1) - 0.5) < 0.1 ||
            Math.abs(((((x * 15) % 1) + 1) % 1) - 0.5) < 0.1
              ? "#e0b45c"
              : "#a93240"
        ),
        "#ffffff",
        felt
      );
      c.add(ball(0.03, 9), "#f2ead6", knit, { at: [0, 0.1, 0.1] });
      for (let i = 0; i < 4; i += 1)
        c.add(
          rod(0.044, 0.045, 0.046, 12),
          i % 2 ? "#ecdcba" : "#3f6f78",
          knit,
          { at: [0, 0.085 + i * 0.045, -0.03] }
        );
      return make(c);
    }) as unknown as [Mesh, Mesh];
    this.turn.add(...this.feet);

    this.buildHead(make);
  }

  /** Where her lantern is, in the house. */
  lanternAt(): Vector3 {
    return this.lamp.getWorldPosition(this.lit);
  }
  private readonly lit = new Vector3();

  private buildHead(make: Maker): void {
    const c = new Craft();
    const skull = melt(
      0.06,
      egg(0, 0.02, 0, 0.2, 0.205, 0.185),
      egg(0, -0.085, 0.045, 0.15, 0.105, 0.135),
      egg(0.1, -0.035, 0.105, 0.072, 0.062, 0.062),
      egg(-0.1, -0.035, 0.105, 0.072, 0.062, 0.062),
      egg(0.198, 0, 0.0, 0.03, 0.05, 0.036),
      egg(-0.198, 0, 0.0, 0.03, 0.05, 0.036)
    );
    c.add(
      sculpt(
        (x, y, z) => skull(x, y, z),
        [-0.26, -0.22, -0.21, 0.26, 0.25, 0.25],
        0.0195,
        (x, y, z) => {
          const r = Math.hypot(Math.abs(x) - 0.115, y + 0.035, z - 0.14);
          return r < 0.055 ? "#ffa08c" : null;
        }
      ),
      SKIN,
      skin
    );
    c.add(
      sculpt(
        melt(
          0.035,
          limb(0, 0.03, 0.17, 0.03, 0, -0.022, 0.258, 0.047),
          egg(0, -0.022, 0.262, 0.05, 0.046, 0.046)
        ),
        [-0.07, -0.09, 0.11, 0.07, 0.08, 0.34],
        0.0135
      ),
      "#e9a07c",
      skin
    );
    // Wool for hair, wound into a bun.
    c.add(
      sculpt(
        (x, y, z) => {
          const cap = egg(0, 0.055, -0.03, 0.222, 0.205, 0.2)(x, y, z);
          const face =
            0.155 -
            y +
            Math.max(0, z) * 0.0 -
            Math.abs(x) * 0.42 +
            z * 0.62 -
            0.13;
          return Math.max(
            cap + Math.sin(Math.atan2(x, z + 0.03) * 16) * 0.0035,
            face * 0.8
          );
        },
        [-0.26, -0.18, -0.26, 0.26, 0.29, 0.2],
        0.0195
      ),
      HAIR,
      knit
    );
    for (let i = 0; i < 7; i += 1) {
      const a = -1.15 + (i / 6) * 2.3;
      c.add(ball(0.042, 9), HAIR, knit, {
        at: [
          Math.sin(a) * 0.19,
          0.165 + Math.cos(a) * 0.03,
          Math.cos(a) * 0.105 + 0.02,
        ],
        size: [1, 0.85, 0.85],
      });
    }
    // The bun is a ball of the same wool.
    const bun: P3 = [0, 0.315, -0.06];
    c.add(ring(0.068, 0.026), "#8a3f63", felt, {
      at: [0, 0.248, -0.05],
      turn: [Math.PI / 2 + 0.1, 0, 0],
    });
    c.add(ball(0.096, 16), HAIR, knit, { at: bun });
    for (let i = 0; i < 9; i += 1)
      c.add(ring(0.092, 0.0115), i % 3 ? HAIR : "#d9d2c6", knit, {
        at: bun,
        turn: [i * 0.9, i * 1.35, i * 0.6],
      });
    for (const s of [-1, 1]) {
      c.add(
        tube(
          [
            [s * -0.15, 0.215, 0.0],
            [s * 0.18, 0.43, -0.09],
          ],
          0.0085,
          2,
          7
        ),
        s > 0 ? "#c4473a" : "#3f7f88",
        iron
      );
      c.add(ball(0.021, 8), s > 0 ? "#c4473a" : "#3f7f88", paint, {
        at: [s * 0.182, 0.432, -0.09],
      });
    }
    // Round spectacles, and behind them: eyes.
    for (const s of [-1, 1]) {
      c.add(ring(0.074, 0.009), "#d3a44d", brass, {
        at: [s * 0.083, 0.035, 0.212],
        turn: [0.06, s * 0.2, 0],
      });
      c.add(
        tube(
          [
            [s * 0.155, 0.045, 0.198],
            [s * 0.2, 0.05, 0.1],
            [s * 0.208, 0.035, 0.0],
          ],
          0.007,
          8,
          5
        ),
        "#d3a44d",
        brass
      );
      c.add(
        ball(0.056, 16),
        "#fbf6ea",
        { ...paint, rough: 0.12 },
        { at: [s * 0.08, 0.035, 0.158], glow: 0.09 }
      );
      c.add(ball(0.016, 8), "#f0d79a", brass, { at: [s * 0.212, -0.06, 0.01] });
    }
    c.add(
      tube(
        [
          [-0.014, 0.045, 0.228],
          [0, 0.055, 0.236],
          [0.014, 0.045, 0.228],
        ],
        0.007,
        4,
        5
      ),
      "#d3a44d",
      brass
    );
    this.head.add(make(c));
    for (const s of [1, -1]) {
      const p = make(
        new Craft()
          .add(
            ball(0.025, 10),
            "#241712",
            { ...paint, rough: 0.08 },
            { size: [1, 1, 0.5] }
          )
          .add(ball(0.007, 6), "#ffffff", paint, {
            at: [0.008, 0.01, 0.012],
            glow: 0.9,
          })
      );
      p.position.set(s * 0.08, 0.035, 0.208);
      const lid = make(new Craft().add(dome(0.061), "#dd9f7c", skin));
      lid.position.set(s * 0.08, 0.035, 0.158);
      const brow = make(
        new Craft().add(
          tube(
            [
              [-0.05, 0, -0.01],
              [0, 0.014, 0.008],
              [0.05, 0, -0.008],
            ],
            [0.012, 0.021, 0.011],
            8,
            7
          ),
          HAIR,
          felt
        )
      );
      brow.position.set(s * 0.088, 0.132, 0.185);
      this.pupils.push(p);
      this.lids.push(lid);
      this.brows.push(brow);
      this.head.add(p, lid, brow);
    }
    const dark = "#5a2320";
    const line = (pts: P3[], r = 0.0075) => tube(pts, r, 10, 6);
    const shapes: Record<Mouth, Craft> = {
      calm: new Craft().add(
        line([
          [-0.04, 0.004, -0.006],
          [0, -0.004, 0.006],
          [0.04, 0.006, -0.006],
        ]),
        dark,
        felt
      ),
      smile: new Craft().add(
        line(
          [
            [-0.062, 0.022, -0.018],
            [0, -0.014, 0.008],
            [0.062, 0.022, -0.018],
          ],
          0.009
        ),
        dark,
        felt
      ),
      grim: new Craft().add(
        line([
          [-0.05, -0.014, -0.01],
          [0, 0.006, 0.006],
          [0.05, -0.014, -0.01],
        ]),
        dark,
        felt
      ),
      o: new Craft()
        .add(ball(0.032, 12), dark, felt, { size: [0.8, 1.15, 0.35] })
        .add(ball(0.017, 8), "#c4575a", felt, {
          at: [0, -0.02, 0.005],
          size: [1, 0.6, 0.4],
        }),
      talk: new Craft()
        .add(ball(0.036, 12), dark, felt, { size: [1.15, 0.6, 0.35] })
        .add(ball(0.018, 8), "#c4575a", felt, {
          at: [0, -0.01, 0.006],
          size: [1.1, 0.5, 0.4],
        }),
      grin: new Craft()
        .add(
          sculpt(
            (x, y, z) =>
              Math.max(
                Math.hypot(x / 1.15, y) - 0.058,
                y - 0.006,
                Math.abs(z + x * x * 3) - 0.012
              ),
            [-0.08, -0.07, -0.04, 0.08, 0.03, 0.03],
            0.011
          ),
          dark,
          felt
        )
        .add(block(0.085, 0.014, 0.014, 0.005), "#fbf6ea", paint, {
          at: [0, -0.012, 0.004],
        }),
    };
    for (const [k, craft] of Object.entries(shapes) as [Mouth, Craft][]) {
      const m = make(craft);
      m.position.set(0, -0.108, 0.187);
      m.rotation.x = 0.16;
      this.mouths.set(k, m);
      this.head.add(m);
    }
    this.head.position.set(0, 0.62, 0.02);
    this.chest.add(this.head);
  }

  /** A spot in the room, as her shoulders see it; no further than she can reach. */
  private within(at: P3 | null): P3 | null {
    if (!at) return null;
    const v = this.root.localToWorld(new Vector3(...at));
    this.chest.worldToLocal(v);
    return [v.x, v.y, v.z];
  }

  pose(p: GranPose): void {
    this.turn.rotation.y = p.yaw;
    this.turn.position.set(p.dx, 0, p.dz);
    this.hips.position.set(0, HIP + p.sink, 0);
    this.hips.rotation.set(p.lean * 0.35, 0, p.tip * 0.5);
    this.chest.rotation.set(p.lean * 0.8, 0, p.tip * 0.6);
    this.head.rotation.set(
      p.headPitch - p.lean * 0.55,
      p.headYaw,
      p.headTip,
      "YXZ"
    );
    const s = 0.2;
    this.root.updateWorldMatrix(true, true);
    this.arms[0].reach(
      [s, 0.38, 0],
      this.within(p.leftAt) ?? [p.left[0], p.left[1] + 0.4, p.left[2]],
      [0.7, -0.4, -0.6]
    );
    this.arms[1].reach(
      [-s, 0.38, 0],
      this.within(p.rightAt) ?? [p.right[0], p.right[1] + 0.4, p.right[2]],
      [-0.7, -0.4, -0.6]
    );
    for (const [i, f] of [p.footL, p.footR].entries()) {
      const m = this.feet[i];
      m.position.set(f[0], f[1], f[2]);
      m.rotation.x = Math.min(0.9, f[1] * 2.2) * (f[2] < 0 ? 1 : -0.6);
    }
    const [lx, ly] = p.look;
    this.pupils.forEach((m, i) =>
      m.position.set(
        (i ? -1 : 1) * 0.08 + lx * 0.027,
        0.035 + ly * 0.026,
        0.208 - Math.abs(lx) * 0.008
      )
    );
    for (const lid of this.lids) lid.rotation.x = mix(1.5, -0.3, p.lids);
    this.brows.forEach((m, i) => {
      const side = i ? -1 : 1;
      m.position.y =
        0.128 + Math.max(0, p.brow) * 0.045 + Math.min(0, p.brow) * 0.014;
      m.rotation.z =
        side * (-0.12 + (p.brow < 0 ? -p.brow * 0.5 : p.brow * -0.12));
    });
    for (const [k, m] of this.mouths) m.visible = k === p.mouth;
    this.glass.visible = p.hasGlass;
  }
}
