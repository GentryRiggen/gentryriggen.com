import {
  Color,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from "three";

/** Clods of earth (or drops of water, or splinters) thrown about: one draw. */
export interface Clods {
  mesh: InstancedMesh;
  throw_(
    n: number,
    at: readonly [number, number, number],
    size: number,
    up: number,
    out: number,
    color: number
  ): void;
  /** `groundAt`: where they stop. */
  update(
    dt: number,
    groundAt: (x: number, z: number) => number,
    gravity: number
  ): void;
  dispose(): void;
}

interface Clod {
  p: Vector3;
  v: Vector3;
  size: number;
  age: number;
  life: number;
  spin: number;
}

export function createClods(max: number): Clods {
  const g = new IcosahedronGeometry(1, 0);
  const m = new MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const mesh = new InstancedMesh(g, m, max);
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  const all: Clod[] = Array.from({ length: max }, () => ({
    p: new Vector3(0, -999, 0),
    v: new Vector3(),
    size: 0,
    age: 1,
    life: 0,
    spin: 0,
  }));
  const none = new Matrix4().makeScale(0, 0, 0);
  const c = new Color();
  for (let i = 0; i < max; i += 1) {
    mesh.setMatrixAt(i, none);
    mesh.setColorAt(i, c.setHex(0x5a4028));
  }
  let next = 0;
  const matrix = new Matrix4();
  const q = new Quaternion();
  const axis = new Vector3(0.5, 0.7, 0.5).normalize();
  const s = new Vector3();
  return {
    mesh,
    throw_: (n, at, size, up, out, color) => {
      for (let i = 0; i < n; i += 1) {
        const k = all[next];
        const a = Math.random() * Math.PI * 2;
        const r = Math.random();
        k.p.set(
          at[0] + Math.cos(a) * r * out * 0.25,
          at[1] + size,
          at[2] + Math.sin(a) * r * out * 0.25
        );
        k.v.set(
          Math.cos(a) * out * (0.3 + r),
          up * (0.5 + 0.7 * Math.random()),
          Math.sin(a) * out * (0.3 + r)
        );
        k.size = size * (0.35 + 0.9 * Math.random() ** 2);
        k.age = 0;
        k.life = 1.1 + Math.random() * 0.8;
        k.spin = (Math.random() - 0.5) * 16;
        mesh.setColorAt(
          next,
          c.setHex(color).multiplyScalar(0.7 + 0.6 * Math.random())
        );
        next = (next + 1) % max;
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    update: (dt, groundAt, gravity) => {
      all.forEach((k, i) => {
        if (k.age >= k.life) return;
        k.age += dt;
        k.v.y -= gravity * dt;
        k.p.addScaledVector(k.v, dt);
        const floor = groundAt(k.p.x, k.p.z) + k.size * 0.4;
        if (k.p.y < floor && k.v.y < 0) {
          k.p.y = floor;
          k.v.set(k.v.x * 0.4, -k.v.y * 0.22, k.v.z * 0.4);
          k.spin *= 0.4;
        }
        if (k.age >= k.life) {
          mesh.setMatrixAt(i, none);
          return;
        }
        const left = Math.min(1, (k.life - k.age) * 3);
        q.setFromAxisAngle(axis, k.spin * k.age);
        mesh.setMatrixAt(i, matrix.compose(k.p, q, s.setScalar(k.size * left)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose: () => {
      g.dispose();
      m.dispose();
      mesh.dispose();
    },
  };
}
