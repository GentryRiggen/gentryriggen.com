import {
  BufferAttribute,
  BufferGeometry,
  Mesh,
  Quaternion,
  Vector3,
  type Material,
  type Object3D,
} from "three";
import { Shoal } from "../../crowd";
import type { Stock } from "../../stock";
import { shin, shoe } from "./models";

/** Legs for things that ought not to have any, and arms for a goalkeeper. */

const UP = new Vector3(0, 1, 0);
const [A, B, D, K] = [0, 1, 2, 3].map(() => new Vector3());
const Q = new Quaternion();

/** Running legs: stripy socks and red shoes. */
export class Legs {
  private readonly bones: Shoal;
  private readonly shoes: Shoal;
  constructor(stock: Stock, into: Object3D, most: number) {
    this.bones = new Shoal(
      stock.get("match-shin", shin).body,
      stock.satin,
      most * 2
    ).into(into);
    this.shoes = new Shoal(
      stock.get("match-shoe", shoe).body,
      stock.satin,
      most
    ).into(into);
  }
  start(): void {
    this.bones.start();
    this.shoes.start();
  }
  private bone(a: Vector3, b: Vector3, thick: number): void {
    D.subVectors(b, a);
    const long = D.length();
    Q.setFromUnitVectors(UP, D.divideScalar(long || 1));
    this.bones.putAs(a.x, a.y, a.z, Q, thick, long, thick);
  }
  /** One leg, from the hip: `beat` is how far through its stride (radians),
   *  `go` 0 (standing) to 1 (flat out). */
  put(
    x: number,
    y: number,
    z: number,
    yaw: number,
    beat: number,
    go: number,
    thick = 1.2
  ): void {
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    const along = Math.sin(beat) * y * 0.85 * go;
    const lift = Math.max(0, Math.cos(beat)) * y * 0.55 * go;
    const ankle = 0.95 * thick + lift;
    A.set(x, y, z);
    B.set(x + c * along, ankle, z + s * along);
    // The knee goes forwards.
    const bend = y * (0.12 + 0.34 * go * Math.max(0, Math.cos(beat - 0.4)));
    K.addVectors(A, B).multiplyScalar(0.5);
    K.x += c * bend;
    K.z += s * bend;
    this.bone(A, K, thick);
    this.bone(K, B, thick * 0.9);
    this.shoes.put(B.x, B.y, B.z, yaw, thick, -0.7 * Math.sin(beat) * go);
  }
  done(): void {
    this.bones.done();
    this.shoes.done();
  }
  dispose(): void {
    this.bones.mesh.dispose();
    this.shoes.mesh.dispose();
  }
}

const [RINGS, SIDES] = [14, 9];
/** Tapering arms that go wherever they are told, all in one shape. */
export class Arms {
  readonly mesh: Mesh;
  /** The way each ends, for a glove. */
  readonly ends: { at: Vector3; way: Quaternion }[];
  private readonly p: Float32Array;
  private readonly n: Float32Array;
  constructor(
    count: number,
    stuff: Material,
    paint: (u: number, a: number) => readonly [number, number, number],
    private readonly thick: (u: number) => number
  ) {
    const all = count * (RINGS + 1) * SIDES;
    this.p = new Float32Array(all * 3);
    this.n = new Float32Array(all * 3);
    const c = new Float32Array(all * 3);
    const ix: number[] = [];
    for (let k = 0; k < count; k += 1)
      for (let i = 0; i <= RINGS; i += 1)
        for (let j = 0; j < SIDES; j += 1) {
          const v = (k * (RINGS + 1) + i) * SIDES + j;
          c.set(paint(i / RINGS, (j / SIDES) * Math.PI * 2), v * 3);
          if (i === RINGS) continue;
          const e = (k * (RINGS + 1) + i) * SIDES + ((j + 1) % SIDES);
          ix.push(v, e, v + SIDES, e, e + SIDES, v + SIDES);
        }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(this.p, 3));
    g.setAttribute("normal", new BufferAttribute(this.n, 3));
    g.setAttribute("color", new BufferAttribute(c, 3));
    g.setIndex(ix);
    this.mesh = new Mesh(g, stuff);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.ends = Array.from({ length: count }, () => ({
      at: new Vector3(),
      way: new Quaternion(),
    }));
  }
  /** Arm `k` from `a` to `d`, by way of `b` and `c`. */
  set(k: number, a: Vector3, b: Vector3, c: Vector3, d: Vector3): void {
    const side = SIDE.set(0, 0, 1);
    for (let i = 0; i <= RINGS; i += 1) {
      const u = i / RINGS;
      const w = 1 - u;
      AT.set(0, 0, 0)
        .addScaledVector(a, w * w * w)
        .addScaledVector(b, 3 * w * w * u)
        .addScaledVector(c, 3 * w * u * u)
        .addScaledVector(d, u * u * u);
      WAY.set(0, 0, 0)
        .addScaledVector(b, w * w)
        .addScaledVector(a, -w * w)
        .addScaledVector(c, 2 * w * u)
        .addScaledVector(b, -2 * w * u)
        .addScaledVector(d, u * u)
        .addScaledVector(c, -u * u)
        .normalize();
      // Carried along it, so that it never twists.
      side.addScaledVector(WAY, -side.dot(WAY)).normalize();
      OUT.crossVectors(WAY, side);
      const r = this.thick(u);
      for (let j = 0; j < SIDES; j += 1) {
        const t = (j / SIDES) * Math.PI * 2;
        const [x, y] = [Math.cos(t), Math.sin(t)];
        const v = ((k * (RINGS + 1) + i) * SIDES + j) * 3;
        for (let q = 0; q < 3; q += 1) {
          const m = side.getComponent(q) * x + OUT.getComponent(q) * y;
          this.n[v + q] = m;
          this.p[v + q] = AT.getComponent(q) + m * r;
        }
      }
    }
    this.ends[k].at.copy(d);
    this.ends[k].way.setFromUnitVectors(X, WAY);
  }
  done(): void {
    const { geometry: g } = this.mesh;
    g.getAttribute("position").needsUpdate = true;
    g.getAttribute("normal").needsUpdate = true;
  }
  dispose(): void {
    this.mesh.geometry.dispose();
  }
}
const [SIDE, AT, WAY, OUT] = [0, 1, 2, 3].map(() => new Vector3());
const X = new Vector3(1, 0, 0);
