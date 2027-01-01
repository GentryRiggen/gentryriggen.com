import {
  Group,
  Mesh,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type ShaderMaterial,
} from "three";
import { turned, type Craft } from "../craft/mesh";

/** Joints for the puppets: limbs that reach for a place, and ways to move. */

export type Maker = (craft: Craft) => Mesh<BufferGeometry, ShaderMaterial>;
export type P3 = [number, number, number];

/** Half a ball, for eyelids: turned down over the eye it is shut. */
export const dome = (r: number): BufferGeometry =>
  turned(
    Array.from({ length: 8 }, (_, i) => {
      const a = (i / 7) * (Math.PI / 2);
      return [Math.cos(a) * r, Math.sin(a) * r] as const;
    }),
    16
  );

const DOWN = new Vector3(0, -1, 0);
const a = new Vector3();
const b = new Vector3();
const c = new Vector3();
const d = new Vector3();
const q = new Quaternion();

/** An arm or a leg in two halves, both hanging from y 0 when at rest. */
export class Limb {
  readonly root = new Group();
  private readonly upper = new Group();
  private readonly lower = new Group();
  readonly end = new Group();

  constructor(
    upper: Mesh,
    lower: Mesh,
    end: Mesh | null,
    private readonly l1: number,
    private readonly l2: number
  ) {
    this.upper.add(upper);
    this.lower.add(lower);
    if (end) this.end.add(end);
    this.root.add(this.upper, this.lower, this.end);
  }

  /** From a joint to a place, the elbow bending towards `pole`. */
  reach(from: P3, to: P3, pole: P3): void {
    a.set(...from);
    b.set(...to);
    c.subVectors(b, a);
    const most = (this.l1 + this.l2) * 0.995;
    // Felt gives a little, and no more.
    const far = Math.max(0.03, Math.min(most * 1.22, c.length()));
    b.copy(a).addScaledVector(c.normalize(), far);
    const stretch = Math.max(1, far / most);
    const l1 = this.l1 * stretch;
    const l2 = this.l2 * stretch;
    const x = (l1 * l1 - l2 * l2 + far * far) / (2 * far);
    const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    d.set(...pole);
    d.addScaledVector(c, -d.dot(c)).normalize();
    const elbow = d.multiplyScalar(h).addScaledVector(c, x).add(a);
    this.aim(this.upper, a, elbow, stretch);
    this.aim(this.lower, elbow, b, stretch);
    this.end.position.copy(b);
    this.end.quaternion.copy(this.lower.quaternion);
  }

  private aim(g: Group, from: Vector3, to: Vector3, stretch: number): void {
    g.position.copy(from);
    const way = new Vector3().subVectors(to, from).normalize();
    g.quaternion.copy(q.setFromUnitVectors(DOWN, way));
    g.scale.y = stretch;
  }
}

/** Numbers that go to where they are told, a share of the way each pose. */
export function settle<T extends object>(now: T, to: T, k: number): void {
  const n = now as Record<string, unknown>;
  for (const [key, v] of Object.entries(to)) {
    if (typeof v === "number")
      n[key] = (n[key] as number) + (v - (n[key] as number)) * k;
    else if (Array.isArray(v)) {
      const from = n[key] as number[];
      v.forEach((x: number, i) => (from[i] += (x - from[i]) * k));
    } else n[key] = v;
  }
}

export const clamp = (v: number, lo = 0, hi = 1): number =>
  Math.max(lo, Math.min(hi, v));
/** 0 before a, 1 after b, soft between. */
export const ramp = (a0: number, b0: number, v: number): number => {
  const t = clamp((v - a0) / (b0 - a0));
  return t * t * (3 - 2 * t);
};
/** Up, and back down again. */
export const bump = (a0: number, b0: number, v: number): number =>
  Math.sin(Math.PI * clamp((v - a0) / (b0 - a0)));
export const mix = (x: number, y: number, k: number): number => x + (y - x) * k;
export const mix3 = (x: P3, y: P3, k: number): P3 => [
  mix(x[0], y[0], k),
  mix(x[1], y[1], k),
  mix(x[2], y[2], k),
];
