import {
  DynamicDrawUsage,
  Euler,
  InstancedMesh,
  Matrix4,
  Mesh,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
} from "three";

/** What the magnet, the carrot, the ball and the long car all need. */

export function solid(g: BufferGeometry, m: Material, casts = true): Mesh {
  const mesh = new Mesh(g, m);
  mesh.castShadow = casts;
  mesh.receiveShadow = casts;
  return mesh;
}

/** Right where the car is, and as big. */
export function follow(root: Object3D, car: Object3D, size: number): void {
  root.position.copy(car.position);
  root.quaternion.copy(car.quaternion);
  root.scale.setScalar(size);
}

const M = new Matrix4();
const P = new Vector3();
const Q = new Quaternion();
const E = new Euler();
const S = new Vector3();

/** Many of one thing, each placed anew: turned and squashed any way. */
export class Many {
  readonly mesh: InstancedMesh;
  private n = 0;
  constructor(g: BufferGeometry, m: Material, most: number, casts = true) {
    this.mesh = new InstancedMesh(g, m, most);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = casts;
    this.mesh.count = 0;
  }
  start(): void {
    this.n = 0;
  }
  /** `ahead` and `up` are its own, over (x, y, z), however it leans; `over`
   *  is how far the whole thing is rolled, offsets and all. */
  put(
    x: number,
    y: number,
    z: number,
    yaw: number,
    pitch: number,
    roll: number,
    sx: number,
    sy: number,
    sz: number,
    ahead = 0,
    up = 0,
    over = 0
  ): void {
    if (this.n >= this.mesh.instanceMatrix.count) return;
    Q.setFromEuler(E.set(over, -yaw, pitch, "YZX"));
    P.set(ahead, up, 0).applyQuaternion(Q);
    if (roll) Q.setFromEuler(E.set(over + roll, -yaw, pitch, "YZX"));
    P.x += x;
    P.y += y;
    P.z += z;
    this.mesh.setMatrixAt(this.n, M.compose(P, Q, S.set(sx, sy, sz)));
    this.n += 1;
  }
  done(): void {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
