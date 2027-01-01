import { Group, type Mesh } from "three";
import { ball, brass, Craft, felt, paint, ring, rubber } from "../craft/mesh";
import { egg, limb, melt, sculpt } from "../craft/sculpt";
import type { Maker } from "./rig";

/** Biscuit: long, low and delighted to have found you. */

export interface DogPose {
  yaw: number;
  /** Legs, as a place in the step. */
  step: number;
  stride: number;
  wag: number;
  headPitch: number;
  headTip: number;
  /** Ears flung up. */
  ears: number;
  /** 0 standing, 1 lying in the basket. */
  down: number;
  hop: number;
}

const COAT = "#c98a4a";

export class DogPuppet {
  readonly root = new Group();
  private readonly turn = new Group();
  private readonly body = new Group();
  private readonly head = new Group();
  private readonly ears: Mesh[] = [];
  private readonly legs: Mesh[] = [];
  private readonly tail: Mesh;
  private readonly tongue: Mesh;
  private readonly lids: Mesh[] = [];

  constructor(make: Maker) {
    this.root.add(this.turn);
    this.turn.add(this.body);
    const patch = (x: number, y: number, z: number) =>
      y < -0.06 || Math.hypot(x, y - 0.02, z - 0.26) < 0.075
        ? "#f6e2c0"
        : Math.hypot(x - 0.06, y - 0.07, z + 0.1) < 0.1
          ? "#a3602f"
          : COAT;
    this.body.add(
      make(
        new Craft()
          .add(
            sculpt(
              melt(
                0.05,
                limb(0, 0, 0.19, 0.11, 0, -0.005, -0.2, 0.105),
                limb(0, 0.02, 0.2, 0.085, 0, 0.13, 0.29, 0.065)
              ),
              [-0.16, -0.16, -0.35, 0.16, 0.24, 0.4],
              0.0195,
              patch
            ),
            "#ffffff",
            felt
          )
          .add(ring(0.082, 0.015), "#3f7f88", felt, {
            at: [0, 0.075, 0.245],
            turn: [0.75, 0, 0],
          })
          .add(ball(0.022, 10), "#e5bd68", brass, { at: [0, 0.0, 0.325] })
      )
    );
    for (const [x, z] of [
      [0.065, 0.19],
      [-0.065, 0.19],
      [0.065, -0.2],
      [-0.065, -0.2],
    ]) {
      const m = make(
        new Craft().add(
          sculpt(
            melt(
              0.02,
              limb(0, 0, 0, 0.042, 0, -0.1, 0, 0.032),
              egg(0, -0.118, 0.014, 0.036, 0.024, 0.048)
            ),
            [-0.06, -0.15, -0.06, 0.06, 0.06, 0.08],
            0.0155,
            (_x, y) => (y < -0.08 ? "#f6e2c0" : COAT)
          ),
          "#ffffff",
          felt
        )
      );
      m.position.set(x, -0.05, z);
      this.legs.push(m);
      this.body.add(m);
    }
    this.tail = make(
      new Craft().add(
        sculpt(
          limb(0, 0, 0, 0.026, 0, 0.17, -0.07, 0.012),
          [-0.04, -0.04, -0.11, 0.04, 0.2, 0.04],
          0.0125,
          (_x, y) => (y > 0.13 ? "#f6e2c0" : COAT)
        ),
        "#ffffff",
        felt
      )
    );
    this.tail.position.set(0, 0.05, -0.285);
    this.body.add(this.tail);
    const h = new Craft();
    h.add(
      sculpt(
        melt(
          0.04,
          egg(0, 0.02, 0, 0.1, 0.094, 0.1),
          limb(0, -0.018, 0.07, 0.062, 0, -0.03, 0.175, 0.046)
        ),
        [-0.13, -0.11, -0.13, 0.13, 0.14, 0.25],
        0.0155,
        (x, y, z) =>
          Math.abs(x) < 0.022 + Math.max(0, z) * 0.25 ? "#f6e2c0" : COAT
      ),
      "#ffffff",
      felt
    );
    h.add(ball(0.027, 10), "#1d1411", rubber, {
      at: [0, -0.008, 0.222],
      size: [1.2, 0.9, 0.9],
    });
    for (const s of [-1, 1])
      h.add(
        ball(0.023, 12),
        "#1f130d",
        { ...paint, rough: 0.06 },
        { at: [s * 0.05, 0.046, 0.083] }
      ).add(ball(0.006, 6), "#ffffff", paint, {
        at: [s * 0.05 + 0.008, 0.055, 0.103],
        glow: 0.9,
      });
    this.head.add(make(h));
    for (const s of [-1, 1]) {
      const e = make(
        new Craft().add(
          sculpt(
            melt(
              0.03,
              egg(0, -0.065, 0, 0.045, 0.085, 0.018),
              egg(0, 0, 0, 0.032, 0.03, 0.02)
            ),
            [-0.06, -0.17, -0.04, 0.06, 0.05, 0.04],
            0.0135
          ),
          "#8f5228",
          felt
        )
      );
      e.position.set(s * 0.088, 0.072, -0.008);
      e.rotation.y = s * 1.1;
      this.ears.push(e);
      const lid = make(
        new Craft().add(ball(0.026, 10), COAT, felt, { size: [1, 0.9, 0.7] })
      );
      lid.position.set(s * 0.05, 0.048, 0.088);
      this.lids.push(lid);
      this.head.add(e, lid);
    }
    this.tongue = make(
      new Craft().add(
        sculpt(
          melt(0.01, egg(0, -0.03, 0, 0.022, 0.04, 0.009)),
          [-0.03, -0.08, -0.02, 0.03, 0.02, 0.02],
          0.009
        ),
        "#e0727a",
        rubber
      )
    );
    this.tongue.position.set(0.012, -0.062, 0.17);
    this.head.add(this.tongue);
    this.head.position.set(0, 0.165, 0.325);
    this.body.add(this.head);
  }

  pose(p: DogPose): void {
    this.turn.rotation.y = p.yaw;
    this.body.position.y = 0.19 - p.down * 0.09 + p.hop;
    this.body.rotation.z =
      Math.sin(p.step * 2) * 0.03 * p.stride + p.wag * 0.05;
    this.legs.forEach((m, i) => {
      const a = p.step + (i === 0 || i === 3 ? 0 : Math.PI);
      m.rotation.x =
        Math.sin(a) * 0.75 * p.stride + p.down * (i < 2 ? -1.35 : 1.35);
    });
    this.tail.rotation.z = p.wag * 0.9;
    this.head.rotation.set(p.headPitch + p.down * 0.45, 0, p.headTip);
    this.head.position.y = 0.165 - p.down * 0.07;
    this.ears.forEach(
      (m, i) => (m.rotation.z = (i ? 1 : -1) * (-0.12 - p.ears * 1.1))
    );
    this.tongue.visible = p.down < 0.5;
    for (const l of this.lids) l.visible = p.down > 0.5;
  }
}
