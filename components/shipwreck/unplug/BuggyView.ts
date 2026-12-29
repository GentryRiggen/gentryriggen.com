import {
  BoxGeometry,
  CylinderGeometry,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from "three";
import {
  PEARLS,
  RAMP,
  TOP,
  type Drive,
  type DriveMap,
} from "@/lib/shipwreck/unplug/drive";
import { Painter } from "../bath/paint";

/** The beach buggy (1.98), its tracks, its dust, and the ramps and pearls. */

const ORANGE = 0xf2571a;
const DARK = 0x1c2126;
const STEEL = 0xc7d0d6;
const WHEEL_R = 1.55;
const WHEELS: readonly [number, number][] = [
  [3.1, 2.5],
  [3.1, -2.5],
  [-2.9, 2.6],
  [-2.9, -2.6],
];

/** Along +x, wheels on the ground at 0. */
function bodyGeometry(): BufferGeometry {
  const p = new Painter();
  const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
  const tube = (
    from: [number, number, number],
    to: [number, number, number],
    r = 0.17,
    color = DARK
  ) => {
    const a = new Vector3(...from);
    const b = new Vector3(...to);
    const g = new CylinderGeometry(r, r, a.distanceTo(b), 8);
    g.applyQuaternion(
      new Quaternion().setFromUnitVectors(
        new Vector3(0, 1, 0),
        b.clone().sub(a).normalize()
      )
    );
    const mid = a.add(b).multiplyScalar(0.5);
    p.add(g, color, [mid.x, mid.y, mid.z]);
  };
  // The tub, its nose and its tail.
  p.add(
    new SphereGeometry(1, 28, 16),
    ORANGE,
    [0.2, 1.75, 0],
    [4.7, 0.95, 1.9]
  );
  p.add(new SphereGeometry(1, 24, 14), ORANGE, [2.9, 2.1, 0], [1.9, 0.75, 1.5]);
  p.add(box(2.9, 0.5, 2.6), DARK, [-0.6, 2.35, 0]);
  p.add(
    new SphereGeometry(1, 20, 12),
    0xffffff,
    [3, 2.33, 0],
    [1.75, 0.62, 0.4]
  );
  for (const s of [-1, 1]) {
    // Mudguards, lamps, seats and pipes.
    p.add(
      new TorusGeometry(1.75, 0.34, 8, 18, Math.PI),
      ORANGE,
      [3.1, 1.55, s * 2.45],
      [1, 1, 2]
    );
    p.add(
      new TorusGeometry(1.8, 0.36, 8, 18, Math.PI),
      ORANGE,
      [-2.9, 1.55, s * 2.5],
      [1, 1, 2]
    );
    p.add(new SphereGeometry(0.52, 16, 12), STEEL, [4.35, 2.5, s * 0.95]);
    p.add(
      box(0.5, 1.5, 1),
      0xf4efe2,
      [-1.5, 3, s * 0.72],
      [1, 1, 1],
      [0, 0, 0.2]
    );
    tube([-3.4, 1.5, s * 0.8], [-5.2, 2.2, s * 0.95], 0.26, STEEL);
    // The roll cage.
    tube([1.2, 2.3, s * 1.45], [0.2, 4.7, s * 1.2]);
    tube([-2.4, 2.3, s * 1.45], [-1.9, 4.7, s * 1.2]);
    tube([0.2, 4.7, s * 1.2], [-1.9, 4.7, s * 1.2]);
    tube([-1.9, 4.7, s * 1.2], [-4.2, 2.2, s * 1.1]);
  }
  tube([0.2, 4.7, -1.2], [0.2, 4.7, 1.2]);
  tube([-1.9, 4.7, -1.2], [-1.9, 4.7, 1.2]);
  tube([5, 1.4, -1.5], [5, 1.4, 1.5], 0.24, STEEL);
  // The engine, out in the air.
  p.add(box(1.4, 1.1, 1.5), STEEL, [-3.6, 2.5, 0]);
  for (let i = 0; i < 4; i += 1)
    p.add(box(0.12, 1.3, 1.7), DARK, [-4.05 + i * 0.32, 2.6, 0]);
  // A surfboard on the roof: it is the seaside, after all.
  p.add(
    new SphereGeometry(1, 26, 10),
    0xfaf6ea,
    [-0.9, 5.05, 0],
    [4.1, 0.16, 0.95]
  );
  p.add(
    new SphereGeometry(1, 26, 10),
    0x1aa3b8,
    [-0.9, 5.1, 0],
    [3.9, 0.17, 0.22]
  );
  return p.geometry();
}

function wheelGeometry(): BufferGeometry {
  const p = new Painter();
  p.add(
    new TorusGeometry(WHEEL_R - 0.55, 0.55, 12, 26),
    0x17191b,
    [0, 0, 0],
    [1, 1, 1.35]
  );
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    p.add(
      new BoxGeometry(0.2, 0.26, 1.3),
      0x24282b,
      [Math.cos(a) * WHEEL_R * 0.98, Math.sin(a) * WHEEL_R * 0.98, 0],
      [1, 1, 1],
      [0, 0, a]
    );
  }
  p.add(
    new CylinderGeometry(0.72, 0.72, 0.8, 18),
    STEEL,
    [0, 0, 0],
    [1, 1, 1],
    [Math.PI / 2, 0, 0]
  );
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    p.add(
      new CylinderGeometry(0.14, 0.14, 0.9, 8),
      DARK,
      [Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0],
      [1, 1, 1],
      [Math.PI / 2, 0, 0]
    );
  }
  return p.geometry();
}

/** A ramp of driftwood on barrels, with arrows on it. */
function rampGeometry(): BufferGeometry {
  const p = new Painter();
  const N = 11;
  const at = (k: number) => RAMP.high * (0.55 * k * k + 0.45 * k);
  for (let i = 0; i < N; i += 1) {
    const k0 = i / N;
    const k1 = (i + 1) / N;
    const rise = Math.atan2(at(k1) - at(k0), RAMP.long / N);
    const x = ((k0 + k1) / 2 - 0.5) * RAMP.long;
    const y = (at(k0) + at(k1)) / 2 - 0.25;
    p.add(
      new BoxGeometry(RAMP.long / N - 0.12, 0.5, RAMP.wide - (i % 3) * 0.35),
      i % 4 === 2 ? 0xffc21a : [0x8d6a44, 0x7a5938, 0x9b7950][i % 3],
      [x, y, 0],
      [1, 1, 1],
      [0, 0, rise]
    );
  }
  for (const z of [-3.8, 0, 3.8]) {
    p.add(new CylinderGeometry(1.5, 1.5, at(0.9) - 0.7, 16), 0x2b6f8f, [
      RAMP.long * 0.4,
      (at(0.9) - 0.7) / 2,
      z,
    ]);
    for (const y of [0.25, 0.75])
      p.add(
        new TorusGeometry(1.53, 0.14, 6, 20),
        0xd8dfe2,
        [RAMP.long * 0.4, (at(0.9) - 0.7) * y, z],
        [1, 1, 1],
        [Math.PI / 2, 0, 0]
      );
  }
  return p.geometry();
}

const TRACKS = 420;
const DUST = 90;

export class BuggyView {
  readonly group = new Group();
  private readonly car = new Group();
  private readonly bin: { dispose(): void }[] = [];
  private readonly wheels: { turn: Group; mesh: Mesh }[] = [];
  private readonly paint: MeshStandardMaterial;
  private readonly driver: Mesh;
  private readonly flames: Mesh[] = [];
  private readonly tracks: InstancedMesh;
  private readonly dust: InstancedMesh;
  private readonly pearls: InstancedMesh;
  private readonly puffs = Array.from({ length: DUST }, () => ({
    p: new Vector3(),
    v: new Vector3(),
    life: 0,
    size: 1,
  }));
  private puffAt = 0;
  private trackAt = 0;
  private rolled = 0;
  private spin = 0;
  private lean = 0;
  private steerA = 0;
  private lastYaw = 0;
  private readonly tilt = new Quaternion();

  constructor(
    map: DriveMap,
    ground: (x: number, z: number) => number,
    duckG: BufferGeometry,
    duckM: MeshStandardMaterial
  ) {
    const keep = <T extends { dispose(): void }>(x: T): T => {
      this.bin.push(x);
      return x;
    };
    const solid = (g: BufferGeometry, m: Material) => {
      const mesh = new Mesh(g, m);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    };
    this.paint = keep(
      new MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.28,
        metalness: 0.1,
      })
    );
    this.car.add(solid(keep(bodyGeometry()), this.paint));
    const rubber = keep(
      new MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })
    );
    const wheelG = keep(wheelGeometry());
    for (const [x, z] of WHEELS) {
      const turn = new Group();
      turn.position.set(x, WHEEL_R, z);
      const mesh = solid(wheelG, rubber);
      turn.add(mesh);
      this.car.add(turn);
      this.wheels.push({ turn, mesh });
    }
    // Who else would drive?
    this.driver = solid(duckG, duckM);
    this.driver.position.set(-0.45, 2.55, 0);
    this.driver.scale.setScalar(0.42);
    this.car.add(this.driver);
    const lampM = keep(new MeshBasicMaterial({ color: 0xfff3c4 }));
    const lampG = keep(new SphereGeometry(0.4, 12, 8));
    for (const z of [-0.95, 0.95]) {
      const lamp = new Mesh(lampG, lampM);
      lamp.position.set(4.62, 2.5, z);
      this.car.add(lamp);
    }
    const fireM = keep(
      new MeshBasicMaterial({
        color: 0x7fe3ff,
        transparent: true,
        opacity: 0.85,
      })
    );
    const fireG = keep(
      new CylinderGeometry(0.42, 0.02, 3.4, 12).translate(0, -1.7, 0)
    );
    for (const z of [-0.95, 0.95]) {
      const fire = new Mesh(fireG, fireM);
      fire.position.set(-5.2, 2.2, z);
      fire.rotation.z = -Math.PI / 2 + 0.3;
      this.car.add(fire);
      this.flames.push(fire);
    }
    this.group.add(this.car);

    const wood = keep(
      new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })
    );
    const rampG = keep(rampGeometry());
    for (const r of map.ramps) {
      const mesh = solid(rampG, wood);
      mesh.position.set(r.x, ground(r.x, r.z), r.z);
      mesh.rotation.y = -r.yaw;
      this.group.add(mesh);
    }

    const many = (g: BufferGeometry, m: Material, n: number) => {
      const mesh = keep(new InstancedMesh(keep(g), keep(m), n));
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      M.makeScale(0, 0, 0);
      for (let i = 0; i < n; i += 1) mesh.setMatrixAt(i, M);
      this.group.add(mesh);
      return mesh;
    };
    this.tracks = many(
      new PlaneGeometry(1.7, 1).rotateX(-Math.PI / 2),
      new MeshLambertMaterial({
        color: 0x2a1c10,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
      TRACKS
    );
    this.dust = many(
      new SphereGeometry(1, 8, 6),
      new MeshLambertMaterial({
        color: 0xb79468,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
      DUST
    );
    // Thick in the middle, nothing at the edge.
    (this.dust.material as Material).onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        "#include <normal_fragment_maps>\nfloat thick = clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0);\ndiffuseColor.a *= thick * thick * thick;"
      );
    };
    this.pearls = many(
      new SphereGeometry(1.15, 18, 12),
      new MeshStandardMaterial({
        color: 0xfff4ee,
        roughness: 0.12,
        metalness: 0.15,
        emissive: 0xd98ea0,
        emissiveIntensity: 0.35,
      }),
      PEARLS + 3
    );
    this.pearls.castShadow = true;
  }

  /** All the pearls: she goes gold. */
  gild(isGold: boolean): void {
    this.paint.metalness = isGold ? 0.85 : 0.1;
    this.paint.roughness = isGold ? 0.2 : 0.28;
    this.paint.color.setHex(isGold ? 0xffd95a : 0xffffff);
    this.paint.emissive.setHex(isGold ? 0x7a4a00 : 0);
    this.paint.emissiveIntensity = isGold ? 0.5 : 0;
  }

  update(
    d: Drive,
    dt: number,
    isTurbo: boolean,
    isParked: boolean,
    ground: (x: number, z: number) => number
  ): void {
    const speed = Math.hypot(d.vx, d.vz);
    const ahead = d.vx * Math.cos(d.yaw) + d.vz * Math.sin(d.yaw);
    this.car.visible = d.downT < 0.6;
    this.car.position.set(d.x, d.y + 0.1, d.z);
    // On her wheels she lies along the ground; in the air, nose as she goes.
    const c = Math.cos(d.yaw);
    const s = Math.sin(d.yaw);
    F.set(c, 0, s);
    if (d.isAir) F.y = Math.max(-0.5, Math.min(0.6, d.vy / 70));
    else {
      const e = 3;
      F.y =
        (ground(d.x + c * e, d.z + s * e) - ground(d.x - c * e, d.z - s * e)) /
        (2 * e);
      F.y = Math.max(-0.9, Math.min(0.9, F.y));
    }
    F.normalize();
    R.set(-s, 0, c);
    if (!d.isAir) {
      const e = 2.4;
      R.y =
        (ground(d.x - s * e, d.z + c * e) - ground(d.x + s * e, d.z - c * e)) /
        (2 * e);
      R.y = Math.max(-0.7, Math.min(0.7, R.y));
      R.normalize();
    }
    U.crossVectors(R, F).normalize();
    R.crossVectors(F, U).normalize();
    M.makeBasis(F, U, R);
    Q.setFromRotationMatrix(M);
    this.tilt.slerp(Q, 1 - Math.exp(-dt * (d.isAir ? 6 : 16)));
    this.car.quaternion.copy(this.tilt);
    if (d.flip > 0) {
      // Round her middle, not her wheels.
      Q.setFromAxisAngle(Z, d.flip);
      V.set(0, 2.4, 0);
      this.car.position.add(P.copy(V).applyQuaternion(this.tilt));
      this.car.quaternion.multiply(Q);
      this.car.position.sub(V.applyQuaternion(this.car.quaternion));
    }
    let turned = d.yaw - this.lastYaw;
    if (Math.abs(turned) > 1) turned = 0;
    this.lastYaw = d.yaw;
    const rate = dt > 0 ? turned / dt : 0;
    this.steerA +=
      (Math.max(-0.5, Math.min(0.5, rate * 0.3)) - this.steerA) *
      (1 - Math.exp(-dt * 9));
    this.lean +=
      (rate * Math.min(1, speed / 50) * 0.07 - this.lean) *
      (1 - Math.exp(-dt * 6));
    Q.setFromAxisAngle(X, this.lean);
    this.car.quaternion.multiply(Q);
    this.spin -= (ahead / WHEEL_R) * dt;
    this.wheels.forEach((w, i) => {
      w.turn.rotation.y = i < 2 ? -this.steerA : 0;
      w.mesh.rotation.z = this.spin;
    });
    this.driver.rotation.set(this.lean * 2, -this.steerA * 0.8, 0);
    this.driver.position.y =
      2.55 + 0.12 * Math.abs(Math.sin(d.t * 14)) * Math.min(1, speed / 30);
    const isLit = isTurbo && !isParked && d.downT < 0;
    for (const f of this.flames) {
      f.visible = isLit;
      f.scale.set(1, 0.7 + 0.5 * Math.random(), 1);
    }

    // Tracks behind the back wheels, and dust when she slides or hurries.
    this.rolled += speed * dt;
    if (!d.isAir && this.rolled > 1.6 && !isParked) {
      const long = Math.min(5, this.rolled) + 0.35;
      this.rolled = 0;
      for (const side of [-1, 1]) {
        const x = d.x - c * 2.9 - s * side * 2.6;
        const z = d.z - s * 2.9 + c * side * 2.6;
        P.set(x, ground(x, z) + 0.14, z);
        const go = speed > 1 ? Math.atan2(d.vz, d.vx) : d.yaw;
        // Flat along the ground there, the way she went.
        F.set(Math.cos(go), 0, Math.sin(go));
        F.y = (ground(x + F.x, z + F.z) - ground(x - F.x, z - F.z)) / 2;
        F.normalize();
        R.set(-F.z, 0, F.x);
        R.y = (ground(x + R.x, z + R.z) - ground(x - R.x, z - R.z)) / 2;
        R.normalize();
        U.crossVectors(R, F).normalize();
        R.crossVectors(F, U).normalize();
        M.makeBasis(R, U, F.negate());
        Q.setFromRotationMatrix(M);
        M.compose(P, Q, S.set(1, 1, long));
        this.trackAt = (this.trackAt + 1) % TRACKS;
        this.tracks.setMatrixAt(this.trackAt, M);
      }
      this.tracks.instanceMatrix.needsUpdate = true;
    }
    const slide = Math.abs(-d.vx * s + d.vz * c);
    const n = d.isAir || isParked ? 0 : slide > 9 ? 3 : speed > 26 ? 1 : 0;
    for (let i = 0; i < n; i += 1)
      this.puff(
        d.x - c * 3 + (Math.random() - 0.5) * 5,
        d.y + 0.5,
        d.z - s * 3 + (Math.random() - 0.5) * 5,
        0.8 + Math.random() * (slide > 9 ? 1.6 : 0.9)
      );
    this.puffs.forEach((b, i) => {
      b.life -= dt;
      if (b.life > 0) b.p.addScaledVector(b.v, dt);
      const k =
        b.life > 0 ? b.size * (1.7 - b.life) * Math.min(1, b.life * 2.4) : 0;
      M.makeScale(k, k * 0.8, k);
      M.setPosition(b.p);
      this.dust.setMatrixAt(i, M);
    });
    this.dust.instanceMatrix.needsUpdate = true;

    d.map.pearls.forEach((p, i) => {
      const k = d.got.has(i) ? 0 : 1 + 0.1 * Math.sin(d.t * 4 + i);
      M.makeScale(k, k, k);
      M.setPosition(
        p.x,
        ground(p.x, p.z) + p.up + 0.5 * Math.sin(d.t * 2.4 + i),
        p.z
      );
      this.pearls.setMatrixAt(i, M);
    });
    this.pearls.count = d.map.pearls.length;
    this.pearls.instanceMatrix.needsUpdate = true;
  }

  puff(x: number, y: number, z: number, size: number): void {
    this.puffAt = (this.puffAt + 1) % DUST;
    const b = this.puffs[this.puffAt];
    b.p.set(x, y, z);
    b.v.set(
      (Math.random() - 0.5) * 7,
      2 + 4 * Math.random(),
      (Math.random() - 0.5) * 7
    );
    b.life = 1.1;
    b.size = size;
  }
  /** A ring of dust: down she came. */
  thump(d: Drive, n = 16): void {
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      this.puff(d.x + Math.cos(a) * 4, d.y + 0.4, d.z + Math.sin(a) * 4, 1.4);
      const b = this.puffs[this.puffAt];
      b.v.set(Math.cos(a) * 15, 3, Math.sin(a) * 15);
    }
  }

  /** How fast she goes, 0 to 1 and over. */
  static pace(d: Drive): number {
    return Math.hypot(d.vx, d.vz) / TOP;
  }

  dispose(): void {
    for (const x of this.bin) x.dispose();
  }
}

const F = new Vector3();
const R = new Vector3();
const U = new Vector3();
const P = new Vector3();
const V = new Vector3();
const S = new Vector3(1, 1, 1);
const X = new Vector3(1, 0, 0);
const Z = new Vector3(0, 0, 1);
const M = new Matrix4();
const Q = new Quaternion();
