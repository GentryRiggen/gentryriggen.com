import {
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Material,
} from "three";

/** Arms and legs: two bones each, bent at the joint to reach a place. */
const M = new Matrix4();
const Q = new Quaternion();
const S = new Vector3();
const D = new Vector3();
const B = new Vector3();
const UP = new Vector3(0, 1, 0);

/** The joint between `from` and `to`, bent the way `pole` points. */
export function joint(
  out: Vector3,
  from: Vector3,
  to: Vector3,
  bone: number,
  pole: Vector3
): Vector3 {
  D.subVectors(to, from);
  const far = Math.max(0.01, D.length());
  D.divideScalar(far);
  const h = Math.sqrt(Math.max(0, bone * bone - (far / 2) ** 2));
  B.copy(pole).addScaledVector(D, -pole.dot(D));
  if (B.lengthSq() < 1e-4) B.set(D.y, -D.x, 0.01);
  return out
    .copy(from)
    .addScaledVector(D, far / 2)
    .addScaledVector(B.normalize(), h);
}

/** A few of one part, each placed anew every frame. */
export class Parts {
  readonly mesh: InstancedMesh;
  constructor(g: BufferGeometry, m: Material, n: number, hasShadow = true) {
    this.mesh = new InstancedMesh(g, m, n);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = hasShadow;
    M.makeScale(0, 0, 0);
    for (let i = 0; i < n; i += 1) this.mesh.setMatrixAt(i, M);
  }
  /** A bone drawn `long` high from y = 0, laid from one place to another. */
  bone(
    i: number,
    from: Vector3,
    to: Vector3,
    long: number,
    thick: number
  ): void {
    D.subVectors(to, from);
    const far = Math.max(0.01, D.length());
    Q.setFromUnitVectors(UP, D.divideScalar(far));
    this.mesh.setMatrixAt(
      i,
      M.compose(from, Q, S.set(thick, far / long, thick))
    );
  }
  put(i: number, at: Vector3, q: Quaternion, size: number | Vector3): void {
    if (typeof size === "number") S.setScalar(size);
    else S.copy(size);
    this.mesh.setMatrixAt(i, M.compose(at, q, S));
  }
  hide(i: number): void {
    this.mesh.setMatrixAt(i, M.makeScale(0, 0, 0));
  }
  done(): void {
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose(): void {
    this.mesh.dispose();
  }
}
