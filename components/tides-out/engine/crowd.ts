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
import type { Loose } from "@/lib/tides-out/shapes";
import type { Model } from "./models";

export interface Place {
  x: number;
  y: number;
  z: number;
  yaw: number;
  size: number;
  lean?: number;
  /** What it is a picture of, if that can be smashed. */
  of?: Loose;
}

const FAR = 430;
/** The sun's shadows only reach about this far round her. */
const SHADED = 150;

/**
 * The nearest instances come first, and only they are drawn a second time
 * for the shadows: a pebble over there has none anybody could see.
 */
function shadeNear(mesh: InstancedMesh, near: () => number): void {
  let all = 0;
  mesh.onBeforeShadow = () => {
    all = mesh.count;
    mesh.count = Math.min(all, near());
  };
  mesh.onAfterShadow = () => {
    mesh.count = all;
  };
}

/**
 * Many of one thing. Only those near and in front are handed to the graphics
 * chip, looked over a few times a second.
 */
export class Crowd {
  readonly group = new Group();
  private readonly meshes: InstancedMesh[] = [];
  private readonly all: {
    m: Matrix4;
    at: Vector3;
    r: number;
    far: number;
    tall: number;
    isFlat?: boolean;
    of?: Loose;
  }[];
  private near = 0;

  constructor(
    model: Model,
    body: Material,
    glow: Material,
    places: readonly Place[],
    hasShadow = true
  ) {
    if (!model.body.boundingSphere) model.body.computeBoundingSphere();
    const { radius } = model.body.boundingSphere!;
    if (!model.body.boundingBox) model.body.computeBoundingBox();
    const top = model.body.boundingBox!.max.y;
    this.all = places.map((p) => ({
      m: new Matrix4().compose(
        new Vector3(p.x, p.y, p.z),
        new Quaternion().setFromEuler(new Euler(p.lean ?? 0, -p.yaw, 0, "YXZ")),
        new Vector3(p.size, p.size, p.size)
      ),
      at: new Vector3(p.x, p.y, p.z),
      r: p.size * 8,
      tall: p.size * top,
      of: p.of,
      // Small things are left out sooner.
      far: Math.min(FAR, 130 + radius * p.size * 42) + p.size * 8,
    }));
    const add = (g: Model["body"], m: Material) => {
      const mesh = new InstancedMesh(g, m, places.length);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.castShadow = hasShadow && m === body;
      mesh.receiveShadow = m === body;
      shadeNear(mesh, () => this.near);
      this.meshes.push(mesh);
      this.group.add(mesh);
    };
    add(model.body, body);
    if (model.glow) add(model.glow, glow);
  }

  look(eye: Vector3, way: Vector3, isAll = false): void {
    let n = 0;
    const put = (o: (typeof this.all)[number]) => {
      for (const mesh of this.meshes) mesh.setMatrixAt(n, o.m);
      n += 1;
    };
    const rest: typeof this.all = [];
    for (const o of this.all) {
      if (o.isFlat || o.of?.isGone) continue;
      V.subVectors(o.at, eye);
      const far = V.length();
      if (!isAll) {
        if (far > o.far) continue;
        if (V.dot(way) < far * 0.35 - 30 && far > 45) continue;
      }
      if (far < SHADED + o.r) put(o);
      else rest.push(o);
    }
    this.near = n;
    rest.forEach(put);
    for (const mesh of this.meshes) {
      mesh.count = n;
      mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /** Whatever is lower than `tall` within `r` of there is gone for now. */
  flatten(
    x: number,
    z: number,
    r: number,
    tall: number,
    gone: (at: Vector3) => void
  ): void {
    for (const o of this.all) {
      if (o.isFlat || o.of?.isGone || o.tall > tall) continue;
      if (Math.abs(o.at.x - x) > r || Math.abs(o.at.z - z) > r) continue;
      o.isFlat = true;
      gone(o.at);
    }
  }
  /** All back where it was. */
  mend(): void {
    for (const o of this.all) o.isFlat = false;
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
  private near = 1e9;
  constructor(g: Model["body"], m: Material, most: number, hasShadow = true) {
    this.mesh = new InstancedMesh(g, m, most);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = hasShadow;
    this.mesh.count = 0;
    shadeNear(this.mesh, () => this.near);
  }
  start(): void {
    this.n = 0;
    this.near = 1e9;
  }
  /** Those put from here on are too far off to have a shadow. */
  farFromHere(): void {
    this.near = this.n;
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
  /** And squashed: along, up and across. */
  putAs(
    x: number,
    y: number,
    z: number,
    q: Quaternion,
    sx: number,
    sy: number,
    sz: number
  ): void {
    if (this.n >= this.mesh.instanceMatrix.count) return;
    M.compose(P.set(x, y, z), q, S.set(sx, sy, sz));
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
