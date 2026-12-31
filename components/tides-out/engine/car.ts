import {
  AdditiveBlending,
  BufferAttribute,
  Color,
  CylinderGeometry,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from "three";
import { paceOf, type Drive } from "@/lib/tides-out/drive";
import type { CarId } from "@/lib/tides-out/cars";
import {
  CAR_SIZES,
  COLORS,
  WHEEL_SIZES,
  type CarLook,
} from "@/lib/tides-out/looks";
import { clamp, ease } from "@/lib/tides-out/math";
import type { Path } from "@/lib/tides-out/rides";
import { lampMaterial } from "./air";
import { BUGGY, surfboard } from "./cars/buggy";
import { CAR_SPECS, type CarSpec } from "./cars";
import { buildDriver, buildTopper, type Model } from "./models";
import { join, Paint, type Piece } from "./paint";
import { buildBack, buildNose, buildWheel, buildWho } from "./parts";
import { Pose } from "./pose";
import type { Stock } from "./stock";

export const specOf = (car: CarId): CarSpec => CAR_SPECS[car] ?? BUGGY;

const M = new Matrix4();
const P = new Vector3();
const Q = new Quaternion();
const E = new Euler();
const S = new Vector3();
const place = (at: readonly number[], size = 1) =>
  new Matrix4().compose(
    new Vector3(at[0], at[1], at[2]),
    new Quaternion(),
    new Vector3(size, size, size)
  );
const LAMP = new Color(0xfff4d6);

/** Any car, painted, with everything the garage can put on it. */
export class CarView {
  readonly root = new Group();
  private readonly shell = new Group();
  readonly pose = new Pose();
  private readonly paint = new Paint();
  private readonly lit = new MeshBasicMaterial({
    vertexColors: true,
    color: new Color(1.45, 1.45, 1.45),
  });
  private readonly bulbs = lampMaterial(false);
  private readonly fireM = new MeshBasicMaterial({
    // Blue hot.
    color: new Color(0.9, 2.4, 4.6),
    blending: AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0.85,
  });
  private readonly fireG = new CylinderGeometry(0.42, 0.02, 3.4, 12)
    .translate(0, -1.7, 0)
    .rotateZ(-Math.PI / 2 + 0.12);
  private readonly ballG = new SphereGeometry(1, 14, 10);
  private bin: { dispose(): void }[] = [];
  private spec: CarSpec = BUGGY;
  private wheels: InstancedMesh | null = null;
  private driver = new Group();
  private lights: InstancedMesh | null = null;
  private beacons: { mesh: InstancedMesh; colors: Color[] } | null = null;
  private fires: Mesh[] = [];
  private spins: Mesh[] = [];
  private key = "";
  /** Tyres: times as big as they were drawn, and how far that lifts her. */
  private big = 1;
  private lift = 0;
  private steer = 0;
  private rolled = 0;
  private bob = 0;
  private bobV = 0;
  private hang = 0;
  private flash = 0;
  private t = Math.random() * 9;
  /** Times the buggy, now: eased, so that growing is seen. */
  size = 1;
  /** How big she is meant to be. */
  goal = 1;
  /** A higher car wants the camera further off. */
  tall = 6;
  /** Half of her, corner to corner, as drawn. */
  reach = 7;
  /** Her underside, and half her width. */
  low = 1;
  wide = 3.5;
  /** Her nose, and (less than 0) her tail. */
  front = 5;
  back = -5;
  /** How high the driver sits. */
  seat = 2;
  /** What is not seen while she is something else (engine/wonk). */
  hides: readonly ("wheels" | "body" | "driver")[] = [];
  /** The wheel somebody has run off with, or -1. */
  lost = -1;

  constructor(
    private readonly stock: Stock,
    private readonly isQuiet = false
  ) {
    this.root.add(this.shell);
  }

  /** Made again only when something about her has changed. */
  dress(car: CarId, look: CarLook): void {
    const { a, b, finish, pattern, wheels, wheelSize, who, roof, back, nose } =
      look;
    this.goal = CAR_SIZES[look.size];
    this.paint.set({ a: COLORS[a].hex, b: COLORS[b].hex, finish, pattern });
    const key = [car, wheels, wheelSize, who, roof, back, nose].join();
    if (key === this.key) return;
    this.key = key;
    this.clear();
    const { stock, shell } = this;
    const spec = specOf(car);
    this.spec = spec;
    const own = stock.get(`car-${spec.id}`, spec.build);
    const body: Piece[] = [{ g: own.body }];
    const glow: Piece[] = own.glow ? [{ g: own.glow }] : [];
    const put = (m: Model, at: Matrix4) => {
      body.push({ g: m.body, at });
      if (m.glow) glow.push({ g: m.glow, at });
    };
    const extra = (
      name: string,
      make:
        | (() => Model & { spin?: { body: BufferGeometry; at: number[] } })
        | undefined,
      at: readonly number[]
    ) => {
      if (!make) return;
      const m = stock.get(name, make) as ReturnType<typeof make>;
      put(m, place(at));
      if (!m.spin) return;
      const mesh = this.solid(join([{ g: m.spin.body }]), this.paint.material);
      mesh.position.set(
        at[0] + m.spin.at[0],
        at[1] + m.spin.at[1],
        at[2] + m.spin.at[2]
      );
      shell.add(mesh);
      this.spins.push(mesh);
    };
    if (roof !== "none")
      put(
        stock.get(
          `top-${roof}`,
          roof === "surfboard" ? surfboard : buildTopper[roof]
        ),
        place(spec.roof)
      );
    if (back !== "none") extra(`back-${back}`, buildBack[back], spec.back);
    if (nose !== "none") extra(`nose-${nose}`, buildNose[nose], spec.nose);
    shell.add(this.solid(join(body), this.paint.material));
    if (glow.length > 0) {
      const mesh = new Mesh(this.keep(join(glow)), this.lit);
      shell.add(mesh);
    }

    // The driver moves by themselves.
    const { seat } = spec;
    this.driver = new Group();
    this.driver.position.set(...seat.at);
    this.driver.scale.setScalar(seat.size);
    const w = stock.get(
      `who-${who}`,
      buildWho[who] ??
        (buildDriver as Record<string, () => Model>)[who] ??
        buildDriver.duck
    );
    this.driver.add(this.solid(join([{ g: w.body }]), this.paint.material));
    if (w.glow)
      this.driver.add(new Mesh(this.keep(join([{ g: w.glow }])), this.lit));
    shell.add(this.driver);

    this.big = WHEEL_SIZES[wheelSize];
    const n = spec.wheels.length;
    if (n > 0) {
      const tyre = stock.get(
        `wheel-${wheels}`,
        buildWheel[wheels] ?? (() => ({ body: plainWheel() }))
      );
      const mesh = new InstancedMesh(
        this.keep(join([{ g: tyre.body }])),
        this.paint.material,
        n
      );
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.wheels = this.keep(mesh);
      this.root.add(mesh);
      const mean = spec.wheels.reduce((k, o) => k + o.r, 0) / n;
      this.lift = mean * (this.big - 1);
    } else this.lift = 0;

    if (spec.lamps.length > 0) {
      const mesh = new InstancedMesh(this.ballG, this.bulbs, spec.lamps.length);
      spec.lamps.forEach((l, i) => {
        mesh.setMatrixAt(i, place(l.at, l.r));
        mesh.setColorAt(i, LAMP);
      });
      this.lights = this.keep(mesh);
      shell.add(mesh);
    }
    const { beacons } = spec;
    if (beacons) {
      const mesh = new InstancedMesh(this.ballG, this.bulbs, beacons.length);
      const colors = beacons.map((q) => new Color(q.color));
      beacons.forEach((q, i) => {
        mesh.setMatrixAt(i, place(q.at, 0.44));
        mesh.setColorAt(i, colors[i]);
      });
      this.beacons = { mesh: this.keep(mesh), colors };
      shell.add(mesh);
    }
    for (const at of spec.pipes) {
      const fire = new Mesh(this.fireG, this.fireM);
      fire.position.set(...at);
      fire.visible = false;
      shell.add(fire);
      this.fires.push(fire);
    }
    this.isShaded = true;
    own.body.computeBoundingBox();
    const { min, max } = own.body.boundingBox!;
    this.tall = max.y;
    this.low = min.y;
    this.front = max.x;
    this.back = min.x;
    this.seat = seat.at[1];
    this.wide = Math.max(max.z, -min.z);
    this.reach = Math.hypot(max.x - min.x, max.y - min.y) / 2;
  }

  private keep<T extends { dispose(): void }>(x: T): T {
    this.bin.push(x);
    return x;
  }
  private solid(g: BufferGeometry, m: Material): Mesh {
    const mesh = new Mesh(this.keep(g), m);
    mesh.castShadow = true;
    mesh.receiveShadow = !this.isQuiet;
    return mesh;
  }
  private clear(): void {
    this.shell.clear();
    if (this.wheels) this.root.remove(this.wheels);
    for (const g of this.bin) g.dispose();
    this.bin = [];
    this.fires = [];
    this.spins = [];
    this.wheels = this.lights = this.beacons = null;
  }

  update(
    d: Drive,
    ground: (x: number, z: number, y: number) => number,
    dt: number,
    path: Path | null = null
  ): void {
    const { spec, root } = this;
    this.t += dt;
    this.paint.tick(this.t);
    this.size += (this.goal - this.size) * ease(6, dt);
    if (Math.abs(this.size - this.goal) < 0.004) this.size = this.goal;
    root.scale.setScalar(this.size);
    const pace = paceOf(d);
    this.pose.set(root, d, ground, dt, path, this.size);
    const ahead = d.ride
      ? d.ride.v
      : d.vx * Math.cos(d.yaw) + d.vz * Math.sin(d.yaw);
    this.rolled -= ((d.isAir ? 1.2 : 1) * ahead * dt) / this.size;
    this.steer +=
      (clamp(this.pose.rate * 0.3, -0.5, 0.5) - this.steer) * ease(10, dt);
    this.hang += ((d.isAir && !d.ride ? -0.35 : 0) - this.hang) * ease(18, dt);
    if (this.wheels) {
      spec.wheels.forEach((w, i) => {
        const r = w.r * this.big;
        const wide = w.w * (1 + (this.big - 1) * 0.6);
        P.set(w.x, r + this.hang, w.z + (Math.sign(w.z) * (wide - w.w)) / 2);
        // The far side's face is turned out too.
        E.set(0, (w.isFront ? -this.steer : 0) + (w.z < 0 ? Math.PI : 0), 0);
        Q.setFromEuler(E);
        E.set(0, 0, (this.rolled / r) * (w.z < 0 ? -1 : 1));
        Q.multiply(Q2.setFromEuler(E));
        if (i === this.lost) S.set(0, 0, 0);
        else S.set(r, r, wide);
        this.wheels!.setMatrixAt(i, M.compose(P, Q, S));
      });
      this.wheels.instanceMatrix.needsUpdate = true;
    }
    // She sinks on her springs, and comes back.
    this.bobV += (-190 * this.bob - 13 * this.bobV) * dt;
    this.bob = clamp(this.bob + this.bobV * dt, -0.75, 0.5);
    this.shell.position.y =
      this.lift +
      this.bob +
      // With no wheels, she hovers.
      (this.wheels ? 0 : 0.7 + 0.35 * Math.sin(this.t * 2.3));
    this.driver.rotation.set(this.pose.lean * 2.2, -this.steer * 0.8, 0);
    this.driver.position.y =
      spec.seat.at[1] +
      (d.isAir
        ? 0.25
        : 0.1 * Math.abs(Math.sin(d.t * 14)) * Math.min(1, pace / 30));
    const isOn = d.isTurbo || d.push > 0 || (d.turnV !== 0 && d.isAir);
    const { hides } = this;
    const hasBody = !hides.includes("body");
    for (const o of this.shell.children)
      o.visible = o === this.driver ? !hides.includes("driver") : hasBody;
    if (this.wheels) this.wheels.visible = !hides.includes("wheels");
    for (const f of this.fires) {
      f.visible = isOn && hasBody;
      const k = 0.85 + 0.3 * Math.random();
      f.scale.set(0.9 + 0.7 * Math.random(), k, k);
    }
    for (const s of this.spins) s.rotation.x += (5 + pace * 0.35) * dt;
    if (this.beacons) {
      this.flash = Math.max(0, this.flash - dt);
      const { mesh, colors } = this.beacons;
      colors.forEach((c, i) => {
        const isLit =
          this.flash > 0
            ? Math.floor(this.t * 9) % 2 === i % 2
            : Math.floor(this.t * 1.4) % 2 === i % 2;
        mesh.setColorAt(i, SHADE.copy(c).multiplyScalar(isLit ? 1.7 : 0.35));
      });
      mesh.instanceColor!.needsUpdate = true;
    }
  }

  /** Moved, turned and squashed from where `update` drew her. */
  place(
    p: {
      up: number;
      pitch: number;
      roll: number;
      yaw: number;
      sx: number;
      sy: number;
      sz: number;
    },
    isRiding = false
  ): void {
    const { root } = this;
    if (p.pitch || p.roll || p.yaw) {
      // Round her own middle.
      const mid = 2.2 * this.size;
      root.position.add(P.set(0, mid, 0).applyQuaternion(root.quaternion));
      E.set(p.roll, -p.yaw, p.pitch, "YZX");
      root.quaternion.multiply(Q.setFromEuler(E));
      root.position.sub(P.set(0, mid, 0).applyQuaternion(root.quaternion));
      E.set(0, 0, 0, "XYZ");
    }
    // On a loop, up is away from the track.
    if (isRiding)
      root.position.add(P.set(0, p.up, 0).applyQuaternion(root.quaternion));
    else root.position.y += p.up;
    root.scale.multiply(S.set(p.sx, p.sy, p.sz));
    root.updateMatrixWorld(true);
  }
  /** Her wheels, and where they go. */
  get tyres(): InstancedMesh | null {
    return this.wheels;
  }
  /** Her paint, for what is painted to match. */
  get coat(): Material {
    return this.paint.material;
  }
  get wheelsAt() {
    return this.spec.wheels.map((w) => ({ ...w, r: w.r * this.big }));
  }

  /** Whether she has a shadow: far off nobody can tell. */
  shade(isOn: boolean): void {
    if (this.isShaded === isOn) return;
    this.isShaded = isOn;
    this.root.traverse((o) => {
      if (o instanceof Mesh && o.material === this.paint.material)
        o.castShadow = isOn;
    });
  }
  private isShaded = true;

  /** Blue lights going. */
  honk(): void {
    this.flash = 2.4;
  }
  /** Down she came. */
  thump(hard: number): void {
    this.bobV -= 6 + 14 * hard;
  }
  /** Where the fire comes out, for the trail: behind her, in the world. */
  tail(out: Vector3): Vector3 {
    const { pipes } = this.spec;
    const at = pipes[Math.floor(Math.random() * pipes.length)] ?? [-5, 2, 0];
    return this.root.localToWorld(
      out.set(at[0] - 0.6, at[1] + this.lift, at[2])
    );
  }

  dispose(): void {
    this.clear();
    for (const x of [
      this.paint,
      this.lit,
      this.bulbs,
      this.fireM,
      this.fireG,
      this.ballG,
    ])
      x.dispose();
  }
}
const Q2 = new Quaternion();
const SHADE = new Color();

const plainWheel = () => {
  const g = new CylinderGeometry(1, 1, 1, 24).rotateX(Math.PI / 2);
  const c = new Color(0x1b1d1f);
  const n = g.attributes.position.count;
  const data = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) c.toArray(data, i * 3);
  g.setAttribute("color", new BufferAttribute(data, 3));
  return g;
};
