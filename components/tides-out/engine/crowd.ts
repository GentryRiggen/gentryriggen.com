import {
  DynamicDrawUsage,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
  type Material,
  type Object3D,
} from "three";
import type { Model } from "./models";

export interface Place {
  x: number;
  y: number;
  z: number;
  yaw: number;
  size: number;
  lean?: number;
}

const FAR = 430;

/**
 * Many of one thing. Only those near and in front are handed to the graphics
 * chip, looked over a few times a second.
 */
export class Crowd {
  readonly group = new Group();
  private readonly meshes: InstancedMesh[] = [];
  private readonly all: { m: Matrix4; at: Vector3; r: number }[];

  constructor(
    model: Model,
    body: Material,
    glow: Material,
    places: readonly Place[],
    hasShadow = true
  ) {
    this.all = places.map((p) => ({
      m: new Matrix4().compose(
        new Vector3(p.x, p.y, p.z),
        new Quaternion().setFromEuler(new Euler(p.lean ?? 0, -p.yaw, 0, "YXZ")),
        new Vector3(p.size, p.size, p.size)
      ),
      at: new Vector3(p.x, p.y, p.z),
      r: p.size * 8,
    }));
    const add = (g: Model["body"], m: Material) => {
      const mesh = new InstancedMesh(g, m, places.length);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.castShadow = hasShadow && m === body;
      mesh.receiveShadow = m === body;
      this.meshes.push(mesh);
      this.group.add(mesh);
    };
    add(model.body, body);
    if (model.glow) add(model.glow, glow);
  }

  look(eye: Vector3, way: Vector3, isAll = false): void {
    let n = 0;
    for (const o of this.all) {
      V.subVectors(o.at, eye);
      const far = V.length();
      const isSeen =
        isAll ||
        (far < FAR + o.r && (V.dot(way) > far * 0.35 - 30 || far < 45));
      if (!isSeen) continue;
      for (const mesh of this.meshes) mesh.setMatrixAt(n, o.m);
      n += 1;
    }
    for (const mesh of this.meshes) {
      mesh.count = n;
      mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose(): void {
    for (const m of this.meshes) m.dispose();
  }
}
const V = new Vector3();

/** Things that come and go: draw `n` of them, each placed anew. */
export class Shoal {
  readonly mesh: InstancedMesh;
  private n = 0;
  constructor(g: Model["body"], m: Material, most: number, hasShadow = true) {
    this.mesh = new InstancedMesh(g, m, most);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = hasShadow;
    this.mesh.count = 0;
  }
  start(): void {
    this.n = 0;
  }
  put(
    x: number,
    y: number,
    z: number,
    yaw: number,
    size = 1,
    pitch = 0,
    roll = 0
  ): void {
    if (this.n >= this.mesh.instanceMatrix.count) return;
    M.compose(
      P.set(x, y, z),
      Q.setFromEuler(E.set(roll, -yaw, pitch, "YXZ")),
      S.setScalar(size)
    );
    this.mesh.setMatrixAt(this.n, M);
    this.n += 1;
  }
  /** Turned any way at all. */
  putQ(x: number, y: number, z: number, q: readonly number[], size = 1): void {
    if (this.n >= this.mesh.instanceMatrix.count) return;
    M.compose(P.set(x, y, z), Q.fromArray(q as number[]), S.setScalar(size));
    this.mesh.setMatrixAt(this.n, M);
    this.n += 1;
  }
  done(): void {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  into(o: Object3D): this {
    o.add(this.mesh);
    return this;
  }
}
const M = new Matrix4();
const P = new Vector3();
const Q = new Quaternion();
const E = new Euler();
const S = new Vector3();
