import { Group, type Mesh } from "three";
import {
  ball,
  Craft,
  felt,
  knit,
  paint,
  ring,
  skin,
  tube,
} from "../craft/mesh";
import { egg, limb, melt, press, sculpt } from "../craft/sculpt";
import { dome, Limb, mix, type Maker, type P3 } from "./rig";

/** You: a striped jumper, odd socks and a bobble hat pulled right down. */

export type KidMouth = "smile" | "o" | "grin" | "calm";

export interface KidPose {
  yaw: number;
  lean: number;
  tip: number;
  sink: number;
  headYaw: number;
  headPitch: number;
  headTip: number;
  left: P3;
  right: P3;
  footL: P3;
  footR: P3;
  look: [number, number];
  lids: number;
  mouth: KidMouth;
  /** How far the bobble has swung. */
  bob: number;
}

export const waiting = (): KidPose => ({
  yaw: 0.5,
  lean: 0,
  tip: 0,
  sink: 0,
  headYaw: 0,
  headPitch: 0,
  headTip: 0,
  left: [0.19, -0.2, 0.06],
  right: [-0.19, -0.2, 0.06],
  footL: [0.065, 0, 0.01],
  footR: [-0.065, 0, 0.01],
  look: [0, 0],
  lids: 1,
  mouth: "smile",
  bob: 0,
});

const SKIN = "#c98d63";
const HIP = 0.29;

export class KidPuppet {
  readonly root = new Group();
  private readonly turn = new Group();
  private readonly hips = new Group();
  readonly head = new Group();
  private readonly arms: [Limb, Limb];
  private readonly legs: [Limb, Limb];
  private readonly pupils: Mesh[] = [];
  private readonly lids: Mesh[] = [];
  private readonly mouths = new Map<KidMouth, Mesh>();
  private readonly bobble = new Group();

  constructor(make: Maker) {
    this.root.add(this.turn);
    this.turn.add(this.hips);
    const stripe = (_x: number, y: number) =>
      Math.floor((y + 0.2) * 17) % 2 ? "#f6ead0" : "#e39a24";
    const c = new Craft();
    c.add(
      sculpt(
        melt(
          0.04,
          egg(0, 0.03, 0, 0.125, 0.09, 0.11),
          egg(0, 0.17, 0, 0.125, 0.13, 0.1)
        ),
        [-0.17, -0.1, -0.15, 0.17, 0.34, 0.15],
        0.0165,
        (x, y) => (y < 0.005 ? "#3d5570" : stripe(x, y))
      ),
      "#ffffff",
      knit
    );
    c.add(ring(0.072, 0.025), "#e8a72e", knit, {
      at: [0, 0.285, 0],
      turn: [Math.PI / 2, 0, 0],
    });
    c.add(ring(0.12, 0.016), "#e8a72e", knit, {
      at: [0, 0.01, 0],
      turn: [Math.PI / 2, 0, 0],
      size: [1, 0.9, 1],
    });
    this.hips.add(make(c));

    const arm = () =>
      make(
        new Craft().add(
          sculpt(
            limb(0, 0, 0, 0.05, 0, -0.115, 0, 0.043),
            [-0.07, -0.18, -0.07, 0.07, 0.07, 0.07],
            0.0165,
            stripe
          ),
          "#ffffff",
          knit
        )
      );
    const fore = () =>
      make(
        new Craft()
          .add(
            sculpt(
              limb(0, 0, 0, 0.044, 0, -0.08, 0, 0.041),
              [-0.06, -0.14, -0.06, 0.06, 0.06, 0.06],
              0.0155,
              stripe
            ),
            "#ffffff",
            knit
          )
          .add(ring(0.036, 0.013), "#e8a72e", knit, {
            at: [0, -0.1, 0],
            turn: [Math.PI / 2, 0, 0],
          })
      );
    const hand = (s: number) =>
      make(
        new Craft().add(
          sculpt(
            melt(
              0.016,
              egg(0, -0.022, 0, 0.034, 0.038, 0.026),
              limb(
                s * -0.026,
                -0.014,
                0.005,
                0.0125,
                s * -0.044,
                -0.034,
                0.018,
                0.0105
              ),
              limb(-0.012, -0.045, 0, 0.013, -0.014, -0.062, 0.008, 0.011),
              limb(0.013, -0.045, 0, 0.013, 0.015, -0.062, 0.008, 0.011)
            ),
            [-0.07, -0.09, -0.04, 0.07, 0.03, 0.05],
            0.0105
          ),
          SKIN,
          skin
        )
      );
    this.arms = [1, -1].map(
      (s) => new Limb(arm(), fore(), hand(s), 0.12, 0.115)
    ) as [Limb, Limb];
    for (const a of this.arms) this.hips.add(a.root);

    const thigh = () =>
      make(
        new Craft().add(
          sculpt(
            limb(0, 0, 0, 0.056, 0, -0.1, 0, 0.049),
            [-0.08, -0.17, -0.08, 0.08, 0.07, 0.08],
            0.0175
          ),
          "#3d5570",
          felt
        )
      );
    const shin = () =>
      make(
        new Craft()
          .add(
            sculpt(
              limb(0, 0, 0, 0.049, 0, -0.06, 0, 0.049),
              [-0.07, -0.13, -0.07, 0.07, 0.06, 0.07],
              0.0175
            ),
            "#3d5570",
            felt
          )
          .add(ring(0.045, 0.013), "#34495f", felt, {
            at: [0, -0.08, 0],
            turn: [Math.PI / 2, 0, 0],
          })
      );
    const sock = (i: number) => {
      const k = new Craft();
      const [a, b] = i ? ["#c4473a", "#ecdcba"] : ["#3f8f88", "#e5bd68"];
      k.add(
        sculpt(
          press(
            0.01,
            melt(
              0.03,
              egg(0, 0.032, 0.032, 0.043, 0.036, 0.075),
              egg(0, 0.05, -0.01, 0.039, 0.055, 0.042)
            ),
            (_x, y) => y - 0.004
          ),
          [-0.06, -0.01, -0.07, 0.06, 0.12, 0.13],
          0.0125,
          (_x, y, z) =>
            z > 0.075 || (y > 0.06 && Math.floor(y * 55) % 2) ? "#ffffff" : null
        ),
        a,
        knit
      );
      k.add(ring(0.037, 0.0125), b, knit, {
        at: [0, 0.09, -0.01],
        turn: [Math.PI / 2, 0, 0],
      });
      const g = new Group();
      const m = make(k);
      g.add(m);
      return m;
    };
    this.legs = [0, 1].map(
      (i) => new Limb(thigh(), shin(), sock(i), 0.13, 0.12)
    ) as [Limb, Limb];
    for (const l of this.legs) this.turn.add(l.root);

    const h = new Craft();
    h.add(
      sculpt(
        melt(
          0.04,
          egg(0, 0, 0, 0.188, 0.172, 0.172),
          egg(0, -0.06, 0.03, 0.155, 0.11, 0.14),
          egg(0.185, -0.02, 0, 0.028, 0.042, 0.03),
          egg(-0.185, -0.02, 0, 0.028, 0.042, 0.03)
        ),
        [-0.24, -0.2, -0.2, 0.24, 0.2, 0.2],
        0.0175,
        (x, y, z) => {
          if (Math.hypot(Math.abs(x) - 0.112, y + 0.062, z - 0.14) < 0.042)
            return "#ffb39a";
          return null;
        }
      ),
      SKIN,
      skin
    );
    h.add(ball(0.029, 12), "#c07f57", skin, { at: [0, -0.02, 0.184] });
    for (const [x, y] of [
      [-0.06, -0.035],
      [-0.085, -0.052],
      [0.062, -0.034],
      [0.088, -0.05],
      [-0.1, -0.03],
      [0.102, -0.028],
    ])
      h.add(ball(0.0062, 6), "#96592f", skin, {
        at: [x, y, 0.172 - Math.abs(x) * 0.33],
      });
    for (const s of [-1, 1])
      h.add(
        ball(0.04, 14),
        "#fbf6ea",
        { ...paint, rough: 0.12 },
        { at: [s * 0.066, 0.014, 0.142], size: [0.94, 1.1, 0.8], glow: 0.07 }
      );
    // Hair sticking out wherever the hat lets it.
    const roll = [0.3, 0.9, 0.1, 0.6, 0.8, 0.2, 0.5, 0.7, 0.4];
    for (let i = 0; i < 9; i += 1) {
      const a = -1.0 + (i / 8) * 2.0 + (i % 2) * 0.05;
      const r = 0.172;
      h.add(
        tube(
          [
            [Math.sin(a) * r, 0.1, Math.cos(a) * r * 0.9],
            [Math.sin(a) * (r + 0.018), 0.065, Math.cos(a) * (r + 0.008)],
            [
              Math.sin(a + 0.12) * (r + 0.02),
              0.042 - roll[i] * 0.02,
              Math.cos(a) * (r + 0.008),
            ],
          ],
          [0.024, 0.021, 0.006],
          6,
          6
        ),
        "#54301f",
        felt
      );
    }
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i += 1)
        h.add(ball(0.045, 8), "#54301f", felt, {
          at: [s * (0.168 - i * 0.022), 0.02 - i * 0.035, -0.04 - i * 0.035],
          size: [0.7, 1, 1],
        });
    // The hat.
    h.add(
      sculpt(
        (x, y, z) => {
          const d = egg(0, 0.075, -0.012, 0.2, 0.205, 0.187)(x, y, z);
          const rib = Math.cos(Math.atan2(x, z + 0.01) * 15) * 0.0032;
          return Math.max(d + rib, 0.088 + z * -0.12 - y);
        },
        [-0.24, 0.02, -0.24, 0.24, 0.3, 0.21],
        0.0165
      ),
      "#c4392f",
      knit
    );
    h.add(ring(0.187, 0.031), "#a92d28", knit, {
      at: [0, 0.1, -0.008],
      turn: [Math.PI / 2 + 0.12, 0, 0],
      size: [1.01, 0.945, 1],
    });
    this.head.add(make(h));
    const b = new Craft();
    b.add(
      sculpt(
        (x, y, z) =>
          Math.hypot(x, y, z) -
          0.068 -
          Math.sin(x * 130) * Math.sin(y * 120) * Math.sin(z * 125) * 0.008,
        [-0.09, -0.09, -0.09, 0.09, 0.09, 0.09],
        0.0125
      ),
      "#fff3d6",
      felt,
      { at: [0, 0.06, 0] }
    );
    this.bobble.add(make(b));
    this.bobble.position.set(0, 0.262, -0.014);
    this.head.add(this.bobble);

    for (const s of [1, -1]) {
      const p = make(
        new Craft()
          .add(
            ball(0.0225, 10),
            "#2a1811",
            { ...paint, rough: 0.06 },
            { size: [1, 1.12, 0.5] }
          )
          .add(ball(0.007, 6), "#ffffff", paint, {
            at: [0.007, 0.01, 0.01],
            glow: 0.9,
          })
      );
      const lid = make(new Craft().add(dome(0.0445), "#bd8158", skin));
      lid.position.set(s * 0.066, 0.014, 0.14);
      lid.scale.set(0.95, 1.1, 0.84);
      this.pupils.push(p);
      this.lids.push(lid);
      this.head.add(p, lid);
    }
    const dark = "#5a2320";
    const shapes: Record<KidMouth, Craft> = {
      calm: new Craft().add(
        tube(
          [
            [-0.03, 0, -0.004],
            [0, -0.004, 0.003],
            [0.03, 0.002, -0.004],
          ],
          0.006,
          8,
          6
        ),
        dark,
        felt
      ),
      smile: new Craft().add(
        tube(
          [
            [-0.045, 0.016, -0.011],
            [0, -0.01, 0.005],
            [0.045, 0.016, -0.011],
          ],
          0.0068,
          10,
          6
        ),
        dark,
        felt
      ),
      o: new Craft().add(ball(0.024, 12), dark, felt, {
        size: [0.85, 1.15, 0.35],
      }),
      grin: new Craft()
        .add(
          sculpt(
            (x, y, z) =>
              Math.max(
                Math.hypot(x / 1.2, y) - 0.042,
                y - 0.004,
                Math.abs(z + x * x * 3) - 0.009
              ),
            [-0.06, -0.05, -0.03, 0.06, 0.02, 0.02],
            0.008
          ),
          dark,
          felt
        )
        .add(ball(0.019, 8), "#d9686a", felt, {
          at: [0, -0.028, 0.002],
          size: [1, 0.55, 0.4],
        }),
    };
    for (const [k, craft] of Object.entries(shapes) as [KidMouth, Craft][]) {
      const m = make(craft);
      m.position.set(0, -0.086, 0.168);
      m.rotation.x = 0.2;
      this.mouths.set(k, m);
      this.head.add(m);
    }
    this.head.position.set(0, 0.42, 0.012);
    this.hips.add(this.head);
  }

  pose(p: KidPose): void {
    this.turn.rotation.y = p.yaw;
    this.hips.position.y = HIP + p.sink;
    this.hips.rotation.set(p.lean, 0, p.tip);
    this.head.rotation.set(
      p.headPitch - p.lean * 0.7,
      p.headYaw,
      p.headTip,
      "YXZ"
    );
    this.bobble.rotation.z = p.bob;
    this.bobble.rotation.x = Math.abs(p.bob) * 0.3;
    const y = 0.235;
    this.arms[0].reach(
      [0.115, y, 0],
      [p.left[0], p.left[1] + y, p.left[2]],
      [0.5, -0.3, -0.7]
    );
    this.arms[1].reach(
      [-0.115, y, 0],
      [p.right[0], p.right[1] + y, p.right[2]],
      [-0.5, -0.3, -0.7]
    );
    const hip = HIP + p.sink;
    for (const [i, f] of [p.footL, p.footR].entries()) {
      const s = i ? -1 : 1;
      this.legs[i].reach(
        [s * 0.06, hip - 0.02, p.lean * -0.05],
        [f[0], f[1] + 0.07, f[2]],
        [s * 0.15, 0, 1]
      );
      // Flat on the ground, toes down when it is lifted behind.
      this.legs[i].end.position.y -= 0.07;
      this.legs[i].end.rotation.set(
        Math.min(0.9, f[1] * 4) * (f[2] < 0.03 ? 1 : -0.5),
        s * 0.12,
        0
      );
    }
    const [lx, ly] = p.look;
    this.pupils.forEach((m, i) =>
      m.position.set(
        (i ? -1 : 1) * 0.066 + lx * 0.018,
        0.014 + ly * 0.02,
        0.1765 - Math.abs(lx) * 0.004
      )
    );
    for (const lid of this.lids) lid.rotation.x = mix(1.5, -0.4, p.lids);
    for (const [k, m] of this.mouths) m.visible = k === p.mouth;
  }
}
