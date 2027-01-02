import { Group, Mesh, type BufferGeometry, type ShaderMaterial } from "three";
import { wrap } from "@/lib/tattletale/inside/place";
import type { Gaze } from "@/lib/tattletale/inside/types";
import type { Craft } from "../../craft/mesh";
import { GranPuppet, standing } from "../../puppets/gran";
import type { P3 } from "../../puppets/rig";
import type { Look } from "./look";

/**
 * Gran in the room: the same puppet as in the doll's house, as tall as she
 * is. She moves on twos, like everything of felt here; where she is doesn't.
 */

const EYES = 1.155;
const TWOS = 1 / 12;
/** How far she gets on one pair of steps. */
const STRIDE = 0.62;

export interface Doing {
  /** What she pokes, from the middle of it, or null. */
  poke: { x: number; y: number; z: number } | null;
  /** She has stopped to look at something. */
  isStaring: boolean;
  isCounting: boolean;
}

export class Figure {
  readonly root = new Group();
  private readonly puppet: GranPuppet;
  private readonly material;
  private gone = 0;
  private still = 0;
  private poked = 0;
  private late = TWOS;
  private was: { x: number; z: number } | null = null;

  constructor(look: Look, tall: number, shade: Mesh) {
    this.material = look.stuff();
    this.puppet = new GranPuppet(
      (c: Craft) =>
        new Mesh(c.done(), this.material) as unknown as Mesh<
          BufferGeometry,
          ShaderMaterial
        >
    );
    this.puppet.root.scale.setScalar(tall / EYES);
    this.root.add(this.puppet.root, shade);
  }

  /** True if she looks any different. */
  update(dt: number, eye: Gaze, doing: Doing): boolean {
    const { root } = this;
    const k = this.was ? 1 - Math.exp(-dt * 18) : 1;
    const far = this.was
      ? Math.hypot(eye.x - this.was.x, eye.z - this.was.z)
      : 0;
    this.was = { x: eye.x, z: eye.z };
    this.gone += far;
    this.still = far > 0.0005 ? 0 : this.still + dt;
    this.poked = doing.poke ? this.poked + dt : 0;
    root.position.x += (eye.x - root.position.x) * k;
    root.position.z += (eye.z - root.position.z) * k;
    root.rotation.y = wrap(
      root.rotation.y + wrap(eye.turn - root.rotation.y) * k
    );
    this.late += dt;
    if (this.late < TWOS) return far > 0.0005;
    this.late %= TWOS;
    this.pose(eye, doing);
    return true;
  }

  private pose(eye: Gaze, doing: Doing): void {
    const p = standing();
    p.yaw = 0;
    p.headPitch = -eye.tilt * 0.8;
    p.look = [0, Math.max(-1, Math.min(1, eye.tilt))];
    if (this.still < 0.12) {
      const a = (this.gone / STRIDE) * Math.PI * 2;
      const s = Math.sin(a);
      const c = Math.cos(a);
      p.footL = [0.09, Math.max(0, c) * 0.05, s * 0.17];
      p.footR = [-0.09, Math.max(0, -c) * 0.05, -s * 0.17];
      p.sink = Math.abs(c) * 0.025 - 0.01;
      p.tip = s * 0.06;
      p.headTip = -s * 0.05;
      p.left = [0.25, -0.32, 0.1 - s * 0.14];
      p.right = [-0.2, -0.2, 0.26];
      p.hasGlass = true;
    } else if (doing.isStaring || doing.poke) {
      p.hasGlass = true;
      p.lean = 0.22 - Math.min(0, eye.tilt) * 0.35;
      p.brow = -0.7;
      p.mouth = "grim";
      p.right = [-0.08, 0.08, 0.34];
      p.headTip = Math.sin(this.still * 1.7) * 0.07;
      p.lids = 0.75;
    }
    if (doing.isCounting) {
      // Her hands over her eyes: no peeking.
      p.left = [0.06, 0.12, 0.3];
      p.right = [-0.06, 0.12, 0.3];
      p.lids = 0;
      p.mouth = "talk";
    }
    if (doing.poke) {
      // Once, and again, to be sure.
      const jab = Math.max(0, Math.sin(this.poked * 11)) * 0.12;
      const size = this.puppet.root.scale.x;
      const at = doing.poke;
      const dx = at.x - eye.x;
      const dz = at.z - eye.z;
      const gap = Math.hypot(dx, dz);
      const to: P3 = [0, at.y / size, (gap - 0.2 + jab) / size];
      p.hasGlass = false;
      p.rightAt = to;
      p.brow = 0.4;
      p.mouth = "o";
      p.lean = 0.3 - Math.min(0, eye.tilt) * 0.5;
    }
    this.puppet.pose(p);
  }

  dispose(): void {
    this.root.traverse((o) => {
      if (o instanceof Mesh) o.geometry.dispose();
    });
    this.material.dispose();
  }
}
