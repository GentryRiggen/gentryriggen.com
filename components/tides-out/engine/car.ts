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
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
  type Texture,
} from "three";
import { paceOf, type Drive } from "@/lib/tides-out/drive";
import type { CarId } from "@/lib/tides-out/cars";
import {
  CAR_SIZES,
  COLORS,
  WHEEL_SIZES,
  type CarLook,
} from "@/lib/tides-out/looks";
import {
  hasKit,
  LIGHTS,
  RIDES,
  shopOf,
  STRIPE_IDS,
  TINTS,
  WIDTHS,
} from "@/lib/tides-out/custom";
import { clamp, ease } from "@/lib/tides-out/math";
import type { Path } from "@/lib/tides-out/rides";
import { lampMaterial } from "./air";
import { BUGGY, surfboard } from "./cars/buggy";
import { CAR_SPECS, type CarModel, type CarSpec } from "./cars";
import type { Motion, Mover } from "./cars/kinds";
import { buildDriver, buildTopper, type Model } from "./models";
import { join, Paint, type Piece } from "./paint";
import { buildBack, buildNose, buildWheel, buildWho } from "./parts";
import { Pose } from "./pose";
import { numberPicture, platePicture } from "./shop/decals";
import { Fit } from "./shop/fit";
import { BEAM, beams, cycled, lampsIn, poolTexture, tubes } from "./shop/glow";
import {
  buildExhaust,
  buildKit,
  buildLift,
  RACK_TALL,
  type Outlet,
} from "./shop/kits";
import { buildRim } from "./shop/rims";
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
/** Each car is felt all over once. */
const FITS = new WeakMap<BufferGeometry, Fit>();
/** How long the hydraulics go on for. */
const HOP_S = 2;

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
  /** Headlamps in a shape of their own; the shop's colour goes over them. */
  private readonly headM = new MeshBasicMaterial({ vertexColors: true });
  /** Tinted, so the driver can still be seen. */
  private readonly glassM = new MeshStandardMaterial({
    color: 0x0a1216,
    roughness: 0.04,
    metalness: 0,
    envMapIntensity: 2.6,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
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
  private brakes: Mesh | null = null;
  private brakeT = 0;
  private lastAhead = 0;
  private beacons: { mesh: InstancedMesh; colors: Color[] } | null = null;
  private fires: Mesh[] = [];
  private spins: Mesh[] = [];
  private movers: { o: Group; move: Mover["move"] }[] = [];
  private readonly motion: Motion = {
    t: 0,
    beat: 0,
    going: 0,
    isAir: false,
    isOn: false,
  };
  private key = "";
  /** The shop's: neon, lamps, and what they are doing. */
  private readonly neonM = new MeshBasicMaterial({ color: 0xffffff });
  private readonly poolM = new MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  private readonly beamM = new MeshBasicMaterial(BEAM);
  private pool: Mesh | null = null;
  private glowing = { neon: false, lamps: false };
  private outlets: readonly Outlet[] = [];
  private rimWide = 1;
  private camber = 0;
  private hopT = HOP_S;
  private isHopper = false;
  private hasLamps = false;
  private popT = 0;
  private wasOn = false;
  private numbered = -1;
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
    const shop = shopOf(look);
    const tint = TINTS[shop.tint];
    this.paint.set({
      a: COLORS[a].hex,
      b: COLORS[b].hex,
      c: COLORS[shop.c].hex,
      rim: COLORS[shop.rimColor].hex,
      stripe: STRIPE_IDS.indexOf(shop.stripe),
      glass: tint.hex,
      glassMetal: tint.metal,
      finish,
      pattern,
    });
    this.glowing = {
      neon: shop.neon === "rainbow",
      lamps: shop.lamps === "rainbow",
    };
    this.neonM.color.set(LIGHTS[shop.neon].hex);
    this.poolM.color.set(LIGHTS[shop.neon].hex);
    this.beamM.color.set(LIGHTS[shop.lamps].hex);
    this.lampColor.set(LIGHTS[shop.lamps].hex);
    const isClear = shop.tint === "none";
    this.glassM.color.set(isClear ? 0x0a1216 : tint.hex);
    this.glassM.metalness = isClear ? 0 : tint.metal * 0.6;
    this.glassM.opacity = isClear ? 0.5 : shop.tint === "limo" ? 0.93 : 0.72;
    this.hasLamps = shop.lamps !== "none";
    this.isHopper = hasKit(look, "hydraulics");
    const key = [
      car,
      wheels,
      wheelSize,
      who,
      roof,
      back,
      nose,
      shop.rim,
      shop.tyre,
      shop.ride,
      shop.width,
      shop.kit.join("+"),
      shop.exhaust,
      shop.number,
      shop.plate,
      shop.neon !== "none",
      shop.lamps !== "none",
    ].join();
    if (key === this.key) {
      this.light();
      return;
    }
    this.key = key;
    this.clear();
    const { stock, shell } = this;
    const spec = specOf(car);
    this.spec = spec;
    const own: CarModel = stock.get(`car-${spec.id}`, spec.build);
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
    this.big = WHEEL_SIZES[wheelSize];
    this.rimWide = WIDTHS[shop.width];
    let fit = FITS.get(own.body);
    if (!fit) FITS.set(own.body, (fit = new Fit(spec, own.body)));
    this.fit = fit;
    this.paint.fit(fit.sill, fit.waist, fit.door, fit.bonnet.x);
    // Down on her belly at the most, and up on her springs.
    const ride = Math.max(RIDES[shop.ride], 0.5 - fit.sill);
    this.camber = spec.wheels.length ? Math.max(0, -ride) * 0.16 : 0;
    for (const id of shop.kit)
      if (id !== "hydraulics" && (id !== "arches" || spec.wheels.length)) {
        const m = buildKit(id, fit, this.big, this.rimWide);
        put(m, IDENTITY);
        this.keep(m.body);
        if (m.glow) this.keep(m.glow);
      }
    if (ride > 0.5 && spec.wheels.length)
      put({ body: this.keep(buildLift(fit, ride).body) }, IDENTITY);
    this.outlets = spec.pipes.map((at) => ({ at: [...at] }));
    if (shop.exhaust !== "none") {
      const m = buildExhaust(shop.exhaust, fit);
      put({ body: this.keep(m.body) }, IDENTITY);
      this.outlets = m.outlets;
    }
    const rackUp = hasKit(look, "rack") ? RACK_TALL : 0;
    if (roof !== "none")
      put(
        stock.get(
          `top-${roof}`,
          roof === "surfboard" ? surfboard : buildTopper[roof]
        ),
        place([spec.roof[0], spec.roof[1] + rackUp, spec.roof[2]])
      );
    if (back !== "none") extra(`back-${back}`, buildBack[back], spec.back);
    if (nose !== "none") extra(`nose-${nose}`, buildNose[nose], spec.nose);
    shell.add(this.solid(join(body), this.paint.material));
    if (glow.length > 0) {
      const mesh = new Mesh(this.keep(join(glow)), this.lit);
      shell.add(mesh);
    }

    for (const { name, at, build, move } of spec.movers ?? []) {
      const m: Partial<Model> = stock.get(
        `car-${spec.id}-${name}`,
        build as () => Model
      );
      const hinge = new Group();
      hinge.position.set(...at);
      const o = new Group();
      if (m.body) o.add(this.solid(join([{ g: m.body }]), this.paint.material));
      if (m.glow) o.add(new Mesh(this.keep(join([{ g: m.glow }])), this.lit));
      shell.add(hinge.add(o));
      this.movers.push({ o, move });
    }

    this.paint.isDeep = !!spec.isReal;
    if (own.lamps) {
      shell.add(new Mesh(own.lamps, this.headM));
      if (shop.lamps !== "none")
        shell.add(new Mesh(this.keep(beams(lampsIn(own.lamps))), this.beamM));
    }
    if (own.brakes) {
      this.brakes = new Mesh(own.brakes, this.lit);
      this.brakes.visible = false;
      shell.add(this.brakes);
    }
    if (own.glass) {
      const mesh = new Mesh(own.glass, this.glassM);
      mesh.renderOrder = 2;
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

    const n = spec.wheels.length;
    if (n > 0) {
      const { rim, tyre: rubber } = shop;
      const tyre =
        rim === "none"
          ? stock.get(
              `wheel-${wheels}`,
              buildWheel[wheels] ?? (() => ({ body: plainWheel() }))
            )
          : stock.get(`rim-${rim}-${rubber}`, () => buildRim(rim, rubber));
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
      this.lift = mean * (this.big - 1) + ride;
    } else this.lift = Math.max(-0.4, ride);

    if (spec.lamps.length > 0) {
      const mesh = new InstancedMesh(this.ballG, this.bulbs, spec.lamps.length);
      spec.lamps.forEach((l, i) => {
        mesh.setMatrixAt(i, place(l.at, l.r));
        mesh.setColorAt(i, this.lampColor);
      });
      this.lights = this.keep(mesh);
      shell.add(mesh);
      if (shop.lamps !== "none")
        shell.add(new Mesh(this.keep(beams(spec.lamps)), this.beamM));
    }
    this.light();
    if (shop.neon !== "none") {
      shell.add(new Mesh(this.keep(tubes(fit)), this.neonM));
      this.poolM.map ??= poolTexture();
      const [x0, x1] = fit.long;
      const pool = new Mesh(
        this.keep(
          new PlaneGeometry(x1 - x0 + 8, fit.half * 2 + 9).rotateX(-Math.PI / 2)
        ),
        this.poolM
      );
      pool.position.set((x0 + x1) / 2, 0.16, 0);
      pool.renderOrder = 1;
      this.pool = pool;
      this.root.add(pool);
    }
    if (shop.plate !== "none") {
      const m = this.keep(new MeshBasicMaterial({ color: 0xe8e8e8 }));
      m.map = this.keep(platePicture(shop.plate));
      const y = Math.max(1.5, (fit.sill * 2 + fit.waist) / 3);
      for (const way of [-1, 1] as const) {
        // Proud of whatever is there, in front and behind.
        let x = -99;
        for (const z of [-0.9, 0, 0.9])
          x = Math.max(x, fit.end(way, z, y - 0.35, y + 0.35) * way);
        if (nose !== "none" && way > 0) continue;
        const g = this.keep(new PlaneGeometry(2.1, 0.7));
        const mesh = new Mesh(g, m);
        mesh.position.set(way * (x + 0.07), y, 0);
        mesh.rotation.y = (way * Math.PI) / 2;
        shell.add(mesh);
      }
    }
    if (shop.number !== this.numbered) {
      this.numbered = shop.number;
      this.numberT?.dispose();
      this.numberT = shop.number < 0 ? null : numberPicture(shop.number);
    }
    const isCrowded = hasKit(look, "scoop") || hasKit(look, "blower");
    this.paint.number(
      this.numberT,
      // The police car wears its star there, and the rally car its own 7.
      car === "police" || car === "rally"
        ? 0.001
        : clamp((fit.waist - fit.sill) * 0.43, 0.7, 1.25),
      isCrowded ? 0 : 0.95,
      fit.sill + Math.min(1.75, (fit.waist - fit.sill) * 0.53)
    );
    const { beacons } = spec;
    if (beacons) {
      const mesh = new InstancedMesh(this.ballG, this.bulbs, beacons.length);
      const colors = beacons.map((q) => new Color(q.color));
      beacons.forEach((q, i) => {
        mesh.setMatrixAt(i, place(q.at, q.r ?? 0.44));
        mesh.setColorAt(i, colors[i]);
      });
      this.beacons = { mesh: this.keep(mesh), colors };
      shell.add(mesh);
    }
    for (const { at, isUp } of this.outlets) {
      const fire = new Mesh(this.fireG, this.fireM);
      fire.position.set(...at);
      if (isUp) fire.rotation.z = -Math.PI / 2;
      fire.visible = false;
      shell.add(fire);
      this.fires.push(fire);
    }
    this.isShaded = true;
    own.body.computeBoundingBox();
    const { min, max } = own.body.boundingBox!;
    this.tall = max.y + Math.max(0, this.lift);
    this.low = min.y;
    this.front = max.x;
    this.back = min.x;
    this.seat = seat.at[1];
    this.wide = Math.max(max.z, -min.z);
    this.reach = Math.hypot(max.x - min.x, max.y - min.y) / 2;
  }

  private fit: Fit | null = null;
  private numberT: Texture | null = null;
  private readonly lampColor = new Color();
  /** The headlamps' own colour. */
  private light(): void {
    this.headM.color.set(0xffffff);
    if (this.hasLamps) this.headM.color.copy(this.lampColor);
    this.headM.color.multiplyScalar(1.4);
    if (!this.lights) return;
    for (let i = 0; i < this.lights.count; i += 1)
      this.lights.setColorAt(i, this.lampColor);
    this.lights.instanceColor!.needsUpdate = true;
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
    if (this.pool) this.root.remove(this.pool);
    this.pool = null;
    for (const g of this.bin) g.dispose();
    this.bin = [];
    this.fires = [];
    this.spins = [];
    this.movers = [];
    this.wheels = this.lights = this.beacons = this.brakes = null;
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
    // Hydraulics: nose, tail, nose, and all four off the ground.
    let [up, back] = [0, 0];
    if (this.hopT < HOP_S) {
      this.hopT += dt;
      const beat = (this.hopT / HOP_S) * 4;
      const high = Math.sin((beat % 1) * Math.PI) ** 0.8 || 0;
      const n = Math.floor(beat);
      if (n !== 1) up = high * (n === 3 ? 2.4 : 2);
      if (n === 1 || n === 3) back = high * (n === 3 ? 2.4 : 2);
      if (this.hopT >= HOP_S) up = back = 0;
    }
    const { motion } = this;
    motion.t = this.t;
    motion.isAir = d.isAir;
    motion.isOn = d.isTurbo;
    motion.going += (Math.min(1, pace / 14) - motion.going) * ease(10, dt);
    // Longer strides as well as quicker ones, or her legs are a blur.
    motion.beat += Math.sqrt(pace / 50) * 2.1 * dt;
    const gait = spec.gait?.(motion);
    this.shell.rotation.z = Math.atan2(up - back, 6.4) + (gait?.pitch ?? 0);
    this.shell.rotation.x = gait?.roll ?? 0;
    for (const { o, move } of this.movers) move(o, motion);
    if (this.wheels) {
      spec.wheels.forEach((w, i) => {
        const r = w.r * this.big;
        const wide = w.w * this.rimWide * (1 + (this.big - 1) * 0.6);
        const hop = (w.x > 0 ? up : back) * 0.45;
        P.set(
          w.x,
          r + this.hang + hop,
          w.z + (Math.sign(w.z) * (wide - w.w)) / 2
        );
        // The far side's face is turned out too.
        E.set(0, (w.isFront ? -this.steer : 0) + (w.z < 0 ? Math.PI : 0), 0);
        Q.setFromEuler(E);
        if (this.camber > 0) {
          E.set(-Math.sign(w.z) * this.camber, 0, 0);
          Q.premultiply(Q2.setFromEuler(E));
        }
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
      (up + back) / 2 +
      // With no wheels, she hovers.
      (gait?.up ?? (this.wheels ? 0 : 0.7 + 0.35 * Math.sin(this.t * 2.3)));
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
    // Off the gas she bangs and pops.
    if (this.wasOn && !isOn) this.popT = 0.55;
    this.wasOn = isOn;
    this.popT = Math.max(0, this.popT - dt);
    const isPop = this.popT > 0 && Math.floor(this.popT * 16) % 2 === 0;
    for (const f of this.fires) {
      f.visible = (isOn || isPop) && hasBody;
      const k = (isOn ? 0.85 : 0.5) + 0.3 * Math.random();
      f.scale.set((isOn ? 0.9 : 0.35) + 0.6 * Math.random(), k, k);
    }
    if (this.glowing.neon) {
      cycled(this.neonM.color, this.t);
      this.poolM.color.copy(this.neonM.color);
    }
    if (this.glowing.lamps) {
      cycled(this.lampColor, this.t + 2);
      this.beamM.color.copy(this.lampColor);
      this.light();
    }
    if (this.pool) {
      const off = d.isAir ? d.y - ground(d.x, d.z, d.y) : 0;
      this.poolM.opacity = clamp(1 - off / 7, 0, 1) * (d.ride ? 0.4 : 0.85);
      this.pool.visible = hasBody && this.poolM.opacity > 0.02;
      this.pool.position.y = 0.16 - off / Math.max(0.3, this.size);
    }
    if (this.brakes) {
      // On while she slows, and while she stands.
      const slowing = (this.lastAhead - ahead) / Math.max(dt, 0.008);
      this.brakeT =
        (slowing > 9 && !d.isAir) || Math.abs(ahead) < 1.5
          ? 0.22
          : this.brakeT - dt;
      this.brakes.visible = this.brakeT > 0;
    }
    this.lastAhead = ahead;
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
    this.hop();
  }
  /** A lowrider, bouncing on the spot. */
  hop(): void {
    if (this.isHopper && this.hopT >= HOP_S) this.hopT = 0;
  }
  /** A bang out of the pipes. */
  pop(): void {
    this.popT = 0.8;
  }
  /** Where to look at a part of her from, in her own measure. */
  spot(part: "wheel" | "rear" | "front" | "low" | "side"): {
    at: readonly [number, number, number];
    far: number;
    yaw: number;
  } {
    const f = this.fit!;
    const w = this.spec.wheels.find((o) => o.isFront && o.z > 0);
    if (part === "wheel" && w)
      return {
        at: [w.x, w.r * this.big, w.z],
        far: 2.15 * w.r * this.big,
        yaw: 1.2,
      };
    const mid = (f.sill + f.waist) / 2 + this.lift;
    if (part === "rear")
      return { at: [f.long[0] * 0.75, mid + 0.8, 0], far: 6, yaw: 2.55 };
    if (part === "front")
      return { at: [f.long[1] * 0.75, mid, 0], far: 5.4, yaw: 0.55 };
    if (part === "low") return { at: [0, 1, 0], far: 8, yaw: 0.95 };
    return { at: [f.door, mid, 0], far: 6.4, yaw: 1.35 };
  }
  /** Down she came. */
  thump(hard: number): void {
    this.bobV -= 6 + 14 * hard;
  }
  /** Where the fire comes out, for the trail: behind her, in the world. */
  tail(out: Vector3): Vector3 {
    const { outlets } = this;
    const at = outlets[Math.floor(Math.random() * outlets.length)]?.at ?? [
      -5, 2, 0,
    ];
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
      this.glassM,
      this.headM,
      this.fireM,
      this.fireG,
      this.ballG,
      this.neonM,
      this.poolM,
      this.beamM,
    ])
      x.dispose();
    this.poolM.map?.dispose();
    this.numberT?.dispose();
  }
}
const Q2 = new Quaternion();
const IDENTITY = new Matrix4();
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
