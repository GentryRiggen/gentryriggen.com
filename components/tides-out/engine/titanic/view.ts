import {
  Color,
  CylinderGeometry,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  Quaternion,
  ShaderMaterial,
  Vector3,
  type BufferGeometry,
  type Material,
} from "three";
import { paceOf, type Drive } from "@/lib/tides-out/drive";
import { clamp, ease, lerp, smooth, turnTo } from "@/lib/tides-out/math";
import type { Session, SessionEvent } from "@/lib/tides-out/session";
import { inYard, ringOf, YARD, type Dock } from "@/lib/tides-out/titanic/dock";
import {
  bounceAt,
  hitch,
  isMended,
  LIFT_S,
  type Hunt,
  type Lost,
} from "@/lib/tides-out/titanic/hunt";
import { PARTS, PART_KINDS, type PartId } from "@/lib/tides-out/titanic/parts";
import { shipScale } from "@/lib/tides-out/titanic/ship";
import type { World } from "@/lib/tides-out/world";
import { chainLink } from "../chain";
import { Shoal } from "../crowd";
import type { Specks } from "../fx";
import type { Stock } from "../stock";
import { buildToy } from "../toys";
import {
  craneTower,
  hardHat,
  hook,
  JIB,
  jib,
  lights,
  mounted,
  mountOf,
  PART_LOOKS,
  plating,
  shipWheel,
  skeleton,
  trestles,
  WHEEL_R,
  WHEELS_AT,
} from "./models";

const WHITE = new Color(0xfaf6ee);
const SMOKE = new Color(0x8d8983);
const SPARK = new Color(0xffc23a);
const SAND = new Color(0xd9b27c);
const PALE = new Color(0xeafcff);
const PARTY = [0xf2571a, 0xffb52e, 0x12a5a0, 0xfff3dc, 0xef4c8b].map(
  (c) => new Color(c)
);

const V = new Vector3();
const V2 = new Vector3();
const F = new Vector3();
const R = new Vector3();
const U = new Vector3();
const Q = new Quaternion();
const Q2 = new Quaternion();
const M = new Matrix4();
const E = new Euler();
const UP = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);

/** Where the yard's gnomes stand (x, z, facing), hammering. */
const HANDS: readonly (readonly [number, number, number])[] = [
  [-25, 10, -1.57],
  [-9, 11.5, -1.4],
  [12, 11, -1.7],
  [27, 9, -1.8],
  [-17, -11, 1.5],
  [6, -11.5, 1.6],
  [20, -10.5, 1.7],
  [9, 31, 1.57],
];
/** And on her decks, once she is whole. */
const CREW: readonly (readonly [number, number, number, number])[] = [
  [31, 19.2, 0, 0],
  [25, 18.6, 3.6, 1.2],
  [23, 18.4, -4.2, -1.2],
  [16, 19.9, 0, 0],
  [-23, 18.4, 4.6, 1.5],
  [-29, 18.8, 3.4, 1.9],
  [-32, 19, 0, 3.1],
  [-26, 18.6, -4, -1.6],
];
const GNOME = 0.86;

/**
 * Everything of the Titanic's: the parts lost about the sea bed with their
 * bubbles, the one on the chain, the yard and its crane, and herself.
 */
export class TitanicView {
  readonly group = new Group();
  /** Where the arrow points: home, with something on the chain. */
  goal: Vector3 | null = null;
  private readonly yard = new Group();
  private readonly ship = new Group();
  private readonly plates: Mesh;
  private readonly steps: number[];
  private readonly fitted: Mesh;
  private readonly trestles: Mesh;
  private readonly lit: Mesh;
  private readonly jib = new Group();
  private readonly hook: Mesh;
  private readonly loose = new Map<PartId, { mesh: Mesh; foot: number }>();
  private readonly wheels: Shoal;
  private readonly gnomes: Shoal;
  private readonly hats: Shoal;
  private readonly chain: Shoal;
  private readonly columns: InstancedMesh;
  private readonly fizz: ShaderMaterial;
  private readonly bin: { dispose(): void }[] = [];
  private readonly dock: Dock;
  private readonly foot: number;
  private readonly home = new Quaternion();
  private readonly tilt = new Quaternion();
  private key = "";
  private built = 0;
  private wantBuilt = 0;
  private litTo = 0;
  private jibYaw = 1.57;
  private out = 26;
  private hookY = 34;
  private spin = 0;
  private lastYaw = 0;
  private rate = 0;
  /** Out they come, 0 to 1. */
  private wheelsUp = 0;
  private blast = 0;
  private wave = 0;

  constructor(
    private readonly world: World,
    private readonly stock: Stock,
    private readonly specks: Specks,
    dock: Dock
  ) {
    this.dock = dock;
    this.foot = world.ground(dock.x, dock.z);
    this.home.setFromAxisAngle(UP, -dock.yaw);
    const mesh = (
      key: string,
      make: () => { body: BufferGeometry; glow?: BufferGeometry },
      into: Group,
      paint: Material = stock.satin
    ) => {
      const m = stock.get(`titanic-${key}`, make);
      const o = new Mesh(m.body, paint);
      o.castShadow = o.receiveShadow = true;
      into.add(o);
      if (m.glow) into.add(new Mesh(m.glow, stock.glow));
      return o;
    };
    mesh("bones", skeleton, this.ship);
    const { body, steps } = plating();
    this.steps = steps;
    this.plates = mesh("plates", () => ({ body }), this.ship);
    this.trestles = mesh("trestles", trestles, this.ship);
    this.fitted = mesh("bones", skeleton, this.ship, stock.shiny);
    this.fitted.visible = false;
    this.lit = new Mesh(
      stock.get("titanic-lights", () => ({ body: lights() })).body,
      stock.glow
    );
    this.ship.add(this.lit);

    this.yard.position.set(dock.x, this.foot, dock.z);
    this.yard.quaternion.copy(this.home);
    const { crane, ring } = YARD;
    const tower = new Group();
    tower.position.set(crane.x, 0, crane.z);
    this.jib.position.y = JIB.high;
    tower.add(this.jib);
    this.yard.add(tower);
    mesh(
      "tower",
      () => craneTower({ x: ring.x - crane.x, z: ring.z - crane.z, r: ring.r }),
      tower
    );
    mesh("jib", jib, this.jib);
    this.hook = mesh("hook", hook, this.yard);
    this.group.add(this.yard, this.ship);

    for (const id of Object.keys(PART_LOOKS) as PartId[]) {
      const g = this.shape(id);
      g.computeBoundingBox();
      const o = new Mesh(g, stock.shiny);
      o.castShadow = o.receiveShadow = true;
      o.visible = false;
      this.group.add(o);
      this.loose.set(id, { mesh: o, foot: g.boundingBox!.min.y });
    }
    this.wheels = new Shoal(
      stock.get("titanic-tyre", shipWheel).body,
      stock.satin,
      6
    ).into(this.group);
    this.gnomes = new Shoal(
      stock.get("toy-gnome", buildToy.gnome).body,
      stock.satin,
      12
    ).into(this.group);
    this.hats = new Shoal(
      stock.get("titanic-hat", hardHat).body,
      stock.shiny,
      12
    ).into(this.group);
    this.chain = new Shoal(
      stock.get("titanic-link", () => ({ body: chainLink() })).body,
      stock.gold,
      40
    ).into(this.group);

    this.fizz = fizzMaterial();
    const tube = new CylinderGeometry(4.6, 2.6, 1, 14, 1, true).translate(
      0,
      0.5,
      0
    );
    this.columns = new InstancedMesh(tube, this.fizz, PARTS);
    this.columns.frustumCulled = false;
    this.columns.renderOrder = 6;
    this.group.add(this.columns);
    this.bin.push(this.fizz, tube, this.columns);
    // Too thin or too small for a shadow anybody would miss.
    for (const o of [this.hats.mesh, this.chain.mesh, this.hook])
      o.castShadow = false;
    for (const s of [this.wheels, this.gnomes, this.hats, this.chain])
      this.bin.push(s.mesh);
  }

  private shape(id: PartId): BufferGeometry {
    const key = /^funnel[123]$/.test(id) ? "funnel" : id;
    return this.stock.get(`titanic-${key}`, () => ({
      body: PART_LOOKS[id].build(),
    })).body;
  }

  // ---- Each frame

  update(dt: number, t: number, s: Session, eye: Vector3, way: Vector3): void {
    const h = s.hunt;
    this.group.visible = !!h && !s.run;
    this.goal = null;
    if (!h || s.run) return;
    const far = Math.hypot(this.dock.x - eye.x, this.dock.z - eye.z);
    this.yard.visible = far < 760;
    this.ship.visible = far < 1100 || h.isAboard;
    this.blast = Math.max(0, this.blast - dt);
    this.wave = Math.max(0, this.wave - dt);
    this.gnomes.start();
    this.hats.start();
    this.chain.start();
    this.wheels.start();

    this.grow(h, dt);
    this.stand(s, h, dt, t);
    if (this.yard.visible) this.crane(h, dt, t);
    this.parts(s, h, dt, t, eye, way);
    this.people(h, t, far);
    if (h.tow) {
      const ring = ringOf(h.dock);
      this.goal = this.at.set(ring.x, this.foot + 4, ring.z);
    }
    this.gnomes.done();
    this.hats.done();
    this.chain.done();
    this.wheels.done();
  }

  /** Plates go on one after another; what is bolted on is one piece. */
  private grow(h: Hunt, dt: number): void {
    const key = `${h.round}:${h.on.join()}`;
    if (key !== this.key) {
      const isFirst = !this.key || h.on.length === 0;
      this.key = key;
      const g = mounted(h.on, (id) => this.shape(id));
      if (this.own) this.own.dispose();
      this.own = g;
      this.fitted.visible = !!g;
      if (g) this.fitted.geometry = g;
      this.wantBuilt = this.steps[h.on.length];
      if (isFirst) this.built = this.wantBuilt;
      if (h.on.length < PARTS) this.wheelsUp = this.litTo = 0;
      else if (isFirst) this.wheelsUp = this.litTo = 1;
    }
    if (this.built !== this.wantBuilt) {
      const step = Math.max(300, Math.abs(this.wantBuilt - this.built) * 2);
      this.built +=
        Math.sign(this.wantBuilt - this.built) *
        Math.min(Math.abs(this.wantBuilt - this.built), step * dt * 1.4);
    }
    this.plates.geometry.setDrawRange(0, Math.floor(this.built / 3) * 3);
    if (isMended(h)) this.wheelsUp = this.litTo = 1;
    else if (h.finaleT >= 0) {
      this.litTo = smooth(2.6, 4.8, h.finaleT);
      const u = clamp((h.finaleT - 6.6) / 0.8, 0, 1);
      // Out with a spring in it.
      this.wheelsUp = u <= 0 ? 0 : 1 + 0.5 * Math.cos(u * 7) * (u - 1);
    }
    const lit = this.lit.geometry.index!.count;
    this.lit.visible = this.litTo > 0;
    this.lit.geometry.setDrawRange(0, Math.floor((lit * this.litTo) / 3) * 3);
    this.trestles.visible = this.wheelsUp <= 0;
  }
  private own: BufferGeometry | null = null;
  private readonly at = new Vector3();

  private stand(s: Session, h: Hunt, dt: number, t: number): void {
    const { ship, world } = this;
    const k = h.isAboard ? shipScale(s.stats) : 1;
    if (h.isAboard) {
      const { drive: d } = s;
      const c = Math.cos(d.yaw);
      const si = Math.sin(d.yaw);
      if (d.isAir) U.copy(UP);
      else {
        const a = world.ground(d.x + c * 24 * k, d.z + si * 24 * k);
        const b = world.ground(d.x - c * 24 * k, d.z - si * 24 * k);
        const l = world.ground(d.x - si * 8 * k, d.z + c * 8 * k);
        const r = world.ground(d.x + si * 8 * k, d.z - c * 8 * k);
        F.set(c * 48 * k, a - b, si * 48 * k);
        R.set(-si * 16 * k, (l - r) * 0.6, c * 16 * k);
        U.crossVectors(R, F).normalize();
        if (U.y < 0.6) U.copy(UP);
      }
      this.tilt.slerp(Q.setFromUnitVectors(UP, U), ease(5, dt));
      this.rate +=
        (turnTo(this.lastYaw, d.yaw) / Math.max(dt, 0.008) - this.rate) *
        ease(8, dt);
      this.lastYaw = d.yaw;
      ship.quaternion.copy(this.tilt).multiply(Q.setFromAxisAngle(UP, -d.yaw));
      // She leans out of a bend, and rolls a little, as ships do.
      ship.quaternion.multiply(
        Q.setFromEuler(
          E.set(
            clamp(this.rate, -2, 2) * 0.09 + 0.012 * Math.sin(t * 1.3),
            0,
            d.isAir ? clamp(d.vy * 0.006, -0.2, 0.2) : 0
          )
        )
      );
      if (d.turn !== 0)
        ship.quaternion.multiply(
          Q.setFromAxisAngle(d.trick === "roll" ? X : Z, d.turn)
        );
      const lift = d.turn !== 0 ? 13 * k : 0;
      V.set(0, lift, 0).applyQuaternion(ship.quaternion);
      ship.position.set(d.x - V.x, d.y + lift - V.y, d.z - V.z);
      this.spin -= (paceOf(d) * dt) / (WHEEL_R * k);
      this.smoke(dt, k, paceOf(d), d);
    } else {
      ship.position.set(this.dock.x, this.foot, this.dock.z);
      ship.quaternion.copy(this.home);
      this.tilt.identity();
      this.lastYaw = this.dock.yaw;
      this.rate = 0;
      this.finale(h, dt, t);
    }
    ship.scale.setScalar(k);
    ship.updateMatrixWorld();
    if (this.wheelsUp > 0 && ship.visible)
      WHEELS_AT.forEach(([x, , z], i) => {
        V.set(x, WHEEL_R - 0.1, z).applyMatrix4(ship.matrixWorld);
        Q.copy(ship.quaternion);
        if (i < 2 || i > 3)
          Q.multiply(
            Q2.setFromAxisAngle(
              UP,
              clamp(this.rate, -1, 1) * (i < 2 ? 0.35 : -0.35)
            )
          );
        Q.multiply(Q2.setFromAxisAngle(Z, this.spin));
        this.wheels.putQ(
          V.x,
          V.y,
          V.z,
          Q.toArray(QA) as number[],
          WHEEL_R * k * this.wheelsUp
        );
      });
  }

  /** Steam, a good shake, and wheels. */
  private finale(h: Hunt, dt: number, t: number): void {
    const at = h.finaleT;
    if (at < 0) {
      if (isMended(h) && this.yard.visible && Math.random() < dt * 5)
        this.chimney(Math.floor(Math.random() * 3), 1, 4, 1.6);
      return;
    }
    const { ship } = this;
    if (at > 0.6)
      for (let i = 0; i < 3; i += 1)
        if (Math.random() < dt * 26) this.chimney(i, 1, 13, 2);
    const shake = smooth(5, 5.3, at) * (1 - smooth(6.3, 6.7, at));
    if (shake > 0) {
      ship.quaternion.multiply(
        Q.setFromEuler(E.set(0.07 * shake * Math.sin(t * 34), 0, 0))
      );
      ship.position.y += 0.4 * shake * Math.abs(Math.sin(t * 27));
      for (let i = 0; i < 3; i += 1)
        this.fromHer((Math.random() - 0.5) * 66, 18, {
          kind: "dust",
          size: 5,
          life: 1.1,
          color: SAND,
          fall: 26,
          grow: 0.8,
        });
    }
    const pop = smooth(6.6, 6.8, at) * (1 - smooth(6.8, 7.7, at));
    ship.position.y += 5 * pop;
  }

  private fromHer(
    x: number,
    y: number,
    p: Omit<Parameters<Specks["add"]>[0], "x" | "y" | "z">
  ): void {
    const side = Math.random() < 0.5 ? -1 : 1;
    V.set(x, y, side * 6).applyMatrix4(this.ship.matrixWorld);
    this.specks.add({
      ...p,
      x: V.x,
      y: V.y,
      z: V.z,
      vx: (Math.random() - 0.5) * 14,
      vy: 4 * Math.random(),
      vz: (Math.random() - 0.5) * 14,
    });
  }

  /** Out of one of the first three: the last was only for show. */
  private chimney(i: number, k: number, fast: number, size: number): void {
    const x = PART_LOOKS.funnel1.on.at[0] - 9 * i - 1.4;
    V.set(x, 36.4, 0).applyMatrix4(this.ship.matrixWorld);
    this.specks.add({
      kind: "dust",
      x: V.x,
      y: V.y,
      z: V.z,
      vx: (Math.random() - 0.5) * 3,
      vy: (fast + 5 * Math.random()) * k,
      vz: (Math.random() - 0.5) * 3,
      size: 3.4 * size * k,
      life: 1.7,
      grow: 1.8,
      color: this.blast > 0 || size > 1.8 ? WHITE : SMOKE,
    });
  }

  private smoke(dt: number, k: number, pace: number, d: Drive): void {
    const many = (this.blast > 0 ? 50 : 5 + pace * 0.14) * dt;
    for (let i = 0; i < 3; i += 1)
      if (Math.random() < many) this.chimney(i, k, 9, this.blast > 0 ? 2 : 1.4);
    if (d.isAir || pace < 14 || Math.random() > dt * 40) return;
    // Sand off her great wheels.
    const w = WHEELS_AT[Math.floor(Math.random() * 6)];
    V.set(w[0] - 4, 1.5, w[2]).applyMatrix4(this.ship.matrixWorld);
    this.specks.add({
      kind: "dust",
      x: V.x,
      y: V.y,
      z: V.z,
      vx: -d.vx * 0.1,
      vy: 6,
      vz: -d.vz * 0.1,
      size: 6 * k,
      life: 1,
      grow: 1.3,
      fall: 4,
      color: SAND,
    });
  }

  /** Round goes the jib to whatever there is to lift. */
  private crane(h: Hunt, dt: number, t: number): void {
    const { crane } = YARD;
    let want = 1.57 + 0.5 * Math.sin(t * 0.13);
    let out = 24;
    let y = 33;
    let isBusy = false;
    if (h.lift) {
      const at = this.liftAt(h.lift);
      want = Math.atan2(at.z - crane.z, at.x - crane.x);
      out = Math.hypot(at.z - crane.z, at.x - crane.x);
      y = at.top + 2.4;
      isBusy = true;
    }
    const k = isBusy ? ease(14, dt) : ease(1.4, dt);
    this.jibYaw += turnTo(this.jibYaw, want) * k;
    this.out += (clamp(out, 7, JIB.long - 2) - this.out) * k;
    this.hookY += (y - this.hookY) * k;
    this.jib.rotation.y = -this.jibYaw;
    const x = crane.x + Math.cos(this.jibYaw) * this.out;
    const z = crane.z + Math.sin(this.jibYaw) * this.out;
    this.hook.position.set(x, this.hookY, z);
    // The chain it hangs on.
    const w = inYard(this.dock, x, z);
    const from = this.foot + this.hookY + 3;
    const to = this.foot + JIB.high;
    const n = Math.min(14, Math.ceil((to - from) / 2.4));
    for (let i = 0; i < n; i += 1)
      this.chain.put(
        w.x,
        lerp(from, to, (i + 0.5) / n),
        w.z,
        this.dock.yaw,
        (to - from) / n / 1.9,
        Math.PI / 2,
        i % 2 ? Math.PI / 2 : 0
      );
  }

  /** In the yard: where the part on the hook is just now. */
  private liftAt(l: NonNullable<Hunt["lift"]>) {
    const { crane } = YARD;
    const { dock } = this;
    const c = Math.cos(dock.yaw);
    const s = Math.sin(dock.yaw);
    const [dx, dz] = [l.x - dock.x, l.z - dock.z];
    const from = { x: dx * c + dz * s, z: -dx * s + dz * c };
    const look = PART_LOOKS[l.id];
    V.set(...look.mid).applyMatrix4(mountOf(l.id, M));
    const to = { x: V.x, y: V.y, z: V.z };
    const u = l.t / LIFT_S;
    const up = smooth(0.12, 0.42, u);
    const round = smooth(0.34, 0.8, u);
    const down = smooth(0.8, 0.985, u);
    const a0 = Math.atan2(from.z - crane.z, from.x - crane.x);
    const a1 = Math.atan2(to.z - crane.z, to.x - crane.x);
    const a = a0 + turnTo(a0, a1) * round;
    const r = lerp(
      Math.hypot(from.z - crane.z, from.x - crane.x),
      Math.hypot(to.z - crane.z, to.x - crane.x),
      round
    );
    const high = Math.max(38, to.y + 6);
    const y = lerp(lerp(l.y - this.foot, high, up), to.y, down);
    return {
      x: crane.x + Math.cos(a) * r,
      z: crane.z + Math.sin(a) * r,
      y,
      top: y + PART_KINDS[l.id].r * (1 + 0.8 * round),
      round,
      up,
    };
  }

  private place(
    id: PartId,
    x: number,
    y: number,
    z: number,
    q: Quaternion,
    size: number
  ): void {
    const { mesh } = this.loose.get(id)!;
    V.set(...PART_LOOKS[id].mid)
      .multiplyScalar(size)
      .applyQuaternion(q);
    mesh.position.set(x - V.x, y - V.y, z - V.z);
    mesh.quaternion.copy(q);
    mesh.scale.setScalar(size);
    mesh.visible = true;
  }
  private lying(id: PartId, yaw: number, rock: number): Quaternion {
    const [x, y, z] = PART_LOOKS[id].lie;
    return Q.setFromAxisAngle(UP, -yaw)
      .multiply(Q2.setFromAxisAngle(X, rock))
      .multiply(Q2.setFromEuler(E.set(x, y, z)));
  }

  private parts(
    s: Session,
    h: Hunt,
    dt: number,
    t: number,
    eye: Vector3,
    way: Vector3
  ): void {
    for (const { mesh } of this.loose.values()) mesh.visible = false;
    let n = 0;
    for (const p of h.lost) {
      const dx = p.x - eye.x;
      const dz = p.z - eye.z;
      const far = Math.hypot(dx, dz);
      const isBehind = far > 60 && dx * way.x + dz * way.z < 0;
      if (far > 1500 || isBehind) continue;
      const up = p.perch === "trampoline" ? bounceAt(t) : 0;
      const isWorn = p.perch === "snowman" || p.perch === "gnome";
      if (!h.tow && !h.isAboard) {
        // Told from afar by its bubbles.
        this.columns.setMatrixAt(
          n,
          M.makeScale(1, 95, 1).setPosition(p.x, p.y + 1, p.z)
        );
        n += 1;
      }
      if (far > 520) continue;
      if (isWorn) this.wear(p, t);
      else
        this.place(
          p.id,
          p.x,
          p.y + up,
          p.z,
          this.lying(p.id, p.yaw + (up ? t * 0.9 : 0), up ? t * 1.7 : 0),
          1
        );
      if (far < 260 && Math.random() < dt * 9)
        this.specks.add({
          kind: "bubble",
          x: p.x + (Math.random() - 0.5) * 7,
          y: p.y + 1,
          z: p.z + (Math.random() - 0.5) * 7,
          vy: 9 + 6 * Math.random(),
          size: 1 + 1.6 * Math.random(),
          life: 1.7,
          color: PALE,
        });
    }
    this.columns.count = n;
    this.columns.visible = n > 0;
    this.columns.instanceMatrix.needsUpdate = true;
    this.fizz.uniforms.uTime.value = t;

    if (h.tow) {
      const { tow } = h;
      const { r } = PART_KINDS[tow.id];
      const rock = 0.2 * Math.sin(tow.gone * 0.16);
      this.place(
        tow.id,
        tow.x,
        tow.y + 0.35 * Math.abs(Math.sin(tow.gone * 0.32)),
        tow.z,
        this.lying(tow.id, tow.yaw, rock),
        1
      );
      const at = hitch(s.drive, s.stats.size ?? 1);
      const c = Math.cos(tow.yaw) * r * 1.05;
      const si = Math.sin(tow.yaw) * r * 1.05;
      this.links(at.x, at.y, at.z, tow.x + c, tow.y, tow.z + si);
      if (!tow.isAir && Math.random() < dt * 0.6 * Math.hypot(tow.vx, tow.vz))
        this.specks.add({
          kind: "dust",
          x: tow.x - c + (Math.random() - 0.5) * r,
          y: tow.y - r * 0.7,
          z: tow.z - si + (Math.random() - 0.5) * r,
          vy: 5,
          size: 4,
          life: 0.9,
          grow: 1.2,
          fall: 3,
          color: SAND,
        });
    }
    if (h.lift) {
      const { lift } = h;
      const at = this.liftAt(lift);
      const w = inYard(this.dock, at.x, at.z);
      this.lying(lift.id, this.dock.yaw, 0);
      const { size, turn = 0 } = PART_LOOKS[lift.id].on;
      Q2.copy(this.home).multiply(QT.setFromAxisAngle(UP, turn));
      Q.slerp(Q2, at.round);
      // It hangs, so it swings.
      Q.multiply(
        Q2.setFromAxisAngle(X, 0.12 * at.up * (1 - at.round) * Math.sin(t * 4))
      );
      QT.copy(Q);
      this.place(
        lift.id,
        w.x,
        this.foot + at.y,
        w.z,
        QT,
        lerp(1, size, at.round)
      );
    }
  }

  /** On somebody's head, right way up. */
  private wear(p: Lost, t: number): void {
    const { mesh, foot } = this.loose.get(p.id)!;
    const base = p.y - PART_KINDS[p.id].r * 0.86;
    const sway = p.perch === "gnome" ? 0.07 * Math.sin(t * 1.7) : 0;
    mesh.quaternion
      .setFromAxisAngle(UP, -p.yaw)
      .multiply(Q2.setFromAxisAngle(Z, sway));
    mesh.scale.setScalar(1);
    mesh.position.set(p.x, base - foot - 0.8, p.z);
    mesh.visible = true;
    if (p.perch !== "gnome") return;
    const y = this.world.ground(p.x, p.z);
    this.gnomes.put(p.x, y + 2.7 * BIG_GNOME, p.z, p.yaw, BIG_GNOME, sway);
  }

  private links(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number
  ): void {
    const long = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
    const n = clamp(Math.round(long / 1.7), 3, 20);
    const yaw = Math.atan2(z1 - z0, x1 - x0);
    const flat = Math.hypot(x1 - x0, z1 - z0);
    const sag = Math.max(0, 11 - long) * 0.3 + 0.3;
    const at = (u: number) => lerp(y0, y1, u) - 4 * sag * u * (1 - u);
    for (let i = 0; i < n; i += 1) {
      const u = (i + 0.5) / n;
      this.chain.put(
        lerp(x0, x1, u),
        at(u),
        lerp(z0, z1, u),
        yaw,
        (long / n / 1.75) * 1.05,
        Math.atan2(at((i + 1) / n) - at(i / n), flat / n),
        i % 2 ? Math.PI / 2 : 0
      );
    }
  }

  /** Gnomes in hard hats: at work, or waving from her rails. */
  private people(h: Hunt, t: number, far: number): void {
    const put = (x: number, y: number, z: number, q: Quaternion, k: number) => {
      const a = q.toArray(QA) as number[];
      this.gnomes.putQ(x, y, z, a, k);
      V2.set(0, HAT_AT * k, 0).applyQuaternion(q);
      this.hats.putQ(x + V2.x, y + V2.y, z + V2.z, a, 1.12 * k);
    };
    const isParty = this.wave > 0 || (h.finaleT >= 0 && h.finaleT < 8.6);
    const isOnHer = isMended(h) || h.finaleT > 8.6;
    if (isOnHer && this.ship.visible) {
      const k = this.ship.scale.x;
      CREW.forEach(([x, y, z, yaw], i) => {
        const hop = Math.max(0, Math.sin(t * 5 + i * 1.7)) ** 2;
        V.set(x, y + 2.7 * GNOME + hop * (h.isAboard ? 0.5 : 1.4), z);
        V.applyMatrix4(this.ship.matrixWorld);
        Q.copy(this.ship.quaternion)
          .multiply(Q2.setFromAxisAngle(UP, -yaw))
          .multiply(Q2.setFromAxisAngle(X, 0.22 * Math.sin(t * 6 + i)));
        put(V.x, V.y, V.z, Q, GNOME * k);
      });
      return;
    }
    if (far > 330) return;
    HANDS.forEach(([x, z, yaw], i) => {
      const w = inYard(this.dock, x, z);
      const beat = t * 6.5 + i * 2.1;
      const hop = isParty
        ? 2.2 * Math.abs(Math.sin(t * 6 + i))
        : 0.25 * Math.max(0, Math.sin(beat));
      const nod = isParty ? 0 : -0.3 * Math.max(0, Math.sin(beat)) ** 3;
      Q.setFromAxisAngle(UP, -this.dock.yaw - yaw).multiply(
        Q2.setFromAxisAngle(Z, nod)
      );
      put(w.x, this.foot + 2.7 * GNOME + hop, w.z, Q, GNOME);
    });
  }

  // ---- What happens

  show(e: SessionEvent, d: Drive): void {
    const { specks } = this;
    const stars = (x: number, y: number, z: number, n: number) =>
      specks.burst(
        n,
        { kind: "star", x, y, z, size: 2.6, life: 0.7, fall: 30, color: SPARK },
        24,
        20
      );
    switch (e.kind) {
      case "partecho":
        specks.burst(
          16,
          {
            kind: "bubble",
            x: e.x,
            y: this.world.ground(e.x, e.z) + 8,
            z: e.z,
            size: 3.4,
            life: 1.6,
            color: PALE,
          },
          8,
          22
        );
        break;
      case "parthook":
        this.paper(e.x, e.y + 3, e.z, 50);
        break;
      case "parthop":
        specks.burst(
          4 + Math.round(e.hard * 12),
          {
            kind: "dust",
            x: e.x,
            y: e.y,
            z: e.z,
            size: 4,
            life: 0.8,
            grow: 1.2,
            color: SAND,
          },
          14,
          6
        );
        break;
      case "parton": {
        V.set(...PART_LOOKS[e.id].mid).applyMatrix4(mountOf(e.id, M));
        const w = inYard(this.dock, V.x, V.z);
        stars(w.x, this.foot + V.y, w.z, 40);
        this.paper(w.x, this.foot + V.y + 4, w.z, 50);
        this.wave = 3.2;
        break;
      }
      case "finale":
        if (e.step === "steam") this.blast = 4;
        if (e.step === "wheels")
          for (const [x, , z] of WHEELS_AT) {
            const w = inYard(this.dock, x, z);
            specks.burst(
              10,
              {
                kind: "dust",
                x: w.x,
                y: this.foot + 3,
                z: w.z,
                size: 7,
                life: 1.2,
                grow: 1.3,
                color: SAND,
              },
              22,
              10
            );
          }
        if (e.step === "wave")
          for (const x of [-24, 0, 24]) {
            const w = inYard(this.dock, x, 0);
            this.paper(w.x, this.foot + 30, w.z, 50);
          }
        break;
      case "aboard":
      case "ashore":
        this.paper(d.x, d.y + 12, d.z, 60);
        break;
      default:
    }
  }
  private paper(x: number, y: number, z: number, n: number): void {
    for (const color of PARTY)
      this.specks.burst(
        Math.ceil(n / PARTY.length),
        { kind: "paper", x, y, z, size: 1.7, life: 2.2, fall: 20, color },
        24,
        32
      );
  }
  /** Her whistle, seen. */
  toot(): void {
    this.blast = 0.9;
  }

  /** Where to watch from while the crane is busy, or in her big moment. */
  watch(h: Hunt, d: Drive, eye: Vector3, at: Vector3, tall: number): boolean {
    const isBig = h.finaleT >= 0;
    if (!isBig) {
      if (!h.lift) return false;
      const ring = ringOf(h.dock);
      if (Math.hypot(d.x - ring.x, d.z - ring.z) > 42) return false;
    }
    const u = isBig ? h.finaleT / 11 : 0;
    const x = isBig ? lerp(74, 40, smooth(0, 1, u)) : 62;
    const z = (isBig ? lerp(66, 92, u) : 74) + tall * 44;
    const w = inYard(this.dock, x, z);
    const y = this.foot + (isBig ? 20 : 25) + tall * 8;
    eye.set(w.x, Math.max(y, this.world.ground(w.x, w.z) + 6), w.z);
    const c = inYard(this.dock, isBig ? 0 : 3, isBig ? 0 : 14);
    at.set(c.x, this.foot + (isBig ? 23 : 26), c.z);
    return true;
  }

  dispose(): void {
    for (const x of this.bin) x.dispose();
    this.own?.dispose();
  }
}
const X = new Vector3(1, 0, 0);
const QT = new Quaternion();
const QA: number[] = [0, 0, 0, 1];
const BIG_GNOME = 2.4;
/** From a gnome's middle to the brim of his hat. */
const HAT_AT = 0.95;

/** A soft tall column of bubbles, wobbling up. */
function fizzMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `uniform float uTime;
varying vec2 vU;
varying float vSoft;
varying float vFade;
varying float vNear;
void main() {
  vU = uv;
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vec3 foot = (modelMatrix * instanceMatrix[3]).xyz;
  float far = distance(cameraPosition.xz, foot.xz);
  // From afar it is as wide on the screen as it can still be seen.
  vec2 off = w.xz - foot.xz;
  w.xz = foot.xz + off * (1.0 + far * 0.0024);
  w.x += 2.0 * uv.y * sin(uTime * 0.9 + uv.y * 5.0 + foot.x);
  w.z += 2.0 * uv.y * cos(uTime * 0.7 + uv.y * 4.0 + foot.z);
  vec3 n = normalize(vec3(off.x, 0.0, off.y));
  vec3 e = normalize(vec3(cameraPosition.x - w.x, 0.0, cameraPosition.z - w.z));
  vSoft = max(0.0, dot(n, e));
  vFade = smoothstep(22.0, 70.0, far) * (1.0 - smoothstep(1100.0, 1500.0, far));
  vNear = 1.0 - smoothstep(160.0, 420.0, far);
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `uniform float uTime;
varying vec2 vU;
varying float vSoft;
varying float vFade;
varying float vNear;
float dice(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float bubbles(vec2 p, float r) {
  vec2 c = floor(p);
  vec2 f = fract(p) - 0.5;
  float a = dice(c);
  f += 0.5 * (vec2(dice(c + 3.1), dice(c + 7.7)) - 0.5) * (1.0 - r);
  float q = length(f) / (r * (0.45 + 0.55 * a));
  float ring = smoothstep(1.0, 0.86, q) * (0.35 + 0.65 * smoothstep(0.55, 0.95, q));
  float dot2 = smoothstep(0.3, 0.12, length(f - r * 0.2) / r);
  return step(0.35, a) * max(ring, dot2);
}
void main() {
  // At its very edge these can be a hair under 0, and a root of that is
  // no number at all.
  float soft = max(0.0, vSoft);
  float up = max(0.0, 1.0 - vU.y);
  vec2 p = vec2(vU.x * 12.0, vU.y * 24.0 - uTime * 1.5);
  float b = bubbles(p, 0.42) + 0.8 * bubbles(p * 1.9 + vec2(0.0, -uTime * 1.2), 0.4);
  // Far off single bubbles only flicker: a soft shimmer instead.
  float puffs = 0.5 + 0.5 * sin(vU.y * 34.0 - uTime * 2.2) * sin(vU.y * 13.0 - uTime * 1.3);
  b = mix(0.35 + 0.4 * puffs, min(1.0, b), vNear);
  float a = pow(soft, mix(2.4, 1.2, vNear)) * (0.34 * up + b * 0.75 * sqrt(up)) * smoothstep(0.0, 0.1, vU.y);
  gl_FragColor = vec4(mix(vec3(0.62, 0.93, 0.98), vec3(1.0), min(1.0, b)), a * vFade);
  #include <colorspace_fragment>
}`,
  });
}
