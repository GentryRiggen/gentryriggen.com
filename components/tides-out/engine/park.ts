import {
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
  type Texture,
} from "three";
import { TOY_IDS, type FunId, type ToyId } from "@/lib/tides-out/cars";
import type { Drive } from "@/lib/tides-out/drive";
import { anyCar, theirLook } from "@/lib/tides-out/looks";
import { dice, TURN } from "@/lib/tides-out/math";
import type { Play } from "@/lib/tides-out/openplay";
import { REGION_NAMES, middleOf } from "@/lib/tides-out/regions";
import type { World } from "@/lib/tides-out/world";
import { CarView } from "./car";
import { Crowd, Shoal, type Place } from "./crowd";
import type { Specks } from "./fx";
import { megaModel, rideModel } from "./road";
import type { Stock } from "./stock";
import { buildFun, buildToy } from "./toys";
import { wonkBox } from "./wonk/box";

/** What is only in the open sea bed: tracks, toys, trampolines, the others. */

const FAR_TOY = 330;
const PARTY = [0xf2571a, 0xffd23a, 0x2fd6c8, 0xef4c8b, 0x8a6bff].map(
  (c) => new Color(c)
);
const HUE = new Color();
const PLUM = new Color(0xc48bff);

export class Park {
  readonly group = new Group();
  private readonly bin: { dispose(): void }[] = [];
  private readonly crowds: Crowd[] = [];
  private readonly toys = {} as Record<ToyId, Shoal[]>;
  private readonly boxes: Shoal[];
  private readonly wonks: Shoal[];
  private readonly cars: { view: CarView; who: number }[] = [];
  private readonly ufo: { root: Group; beam: Mesh };
  private readonly ball: Mesh;
  private carT = 0;
  private spark = 0;
  private readonly at = new Vector3();

  constructor(
    private readonly world: World,
    private readonly stock: Stock,
    private readonly specks: Specks,
    font: string
  ) {
    const o = world.open!;
    const { group } = this;
    const add = (
      m: { body: Mesh["geometry"]; glow?: Mesh["geometry"] },
      into: Group = group
    ) => {
      const mesh = new Mesh(this.keep(m.body), stock.track);
      mesh.castShadow = mesh.receiveShadow = true;
      into.add(mesh);
      if (m.glow) into.add(new Mesh(this.keep(m.glow), stock.glow));
    };
    let k = 0;
    for (const r of o.rides)
      if (!r.shot) add(rideModel(r, (k += 1), world.ground));
    world.ramps
      .slice(-o.megas.length)
      .forEach((r, i) => add(megaModel(r, i, world.ground)));

    const lots = new Map<FunId, Place[]>();
    const lot = (id: FunId, p: Place) => {
      const list = lots.get(id);
      if (list) list.push(p);
      else lots.set(id, [p]);
    };
    for (const f of o.funs)
      lot(f.id, { ...f, y: world.ground(f.x, f.z) + f.up, size: 1 });
    for (const a of o.arches)
      lot("arch", { ...a, y: world.ground(a.x, a.z), size: 1 });
    for (const h of o.hoops) lot("hoop", { ...h, size: 1 });
    for (const [id, list] of lots) {
      const c = this.keep(
        new Crowd(
          stock.get(`fun-${id}`, buildFun[id]),
          stock.satin,
          stock.glow,
          list
        )
      );
      this.crowds.push(c);
      group.add(c.group);
    }

    // Where each way goes, over it.
    const arch = stock.get("fun-arch", buildFun.arch).body;
    arch.computeBoundingBox();
    const over = arch.boundingBox!.max.y;
    for (const a of o.arches) {
      const map = this.keep(nameBoard(REGION_NAMES[a.region], font));
      const m = this.keep(
        new MeshStandardMaterial({
          map,
          emissiveMap: map,
          emissive: 0xffffff,
          emissiveIntensity: 0.35,
          roughness: 0.6,
        })
      );
      const g = this.keep(new PlaneGeometry(24, 5));
      for (const turn of [0, Math.PI]) {
        const board = new Mesh(g, m);
        const yaw = a.yaw + turn;
        board.position.set(
          a.x - Math.cos(yaw) * 0.12,
          world.ground(a.x, a.z) + over + 2.7,
          a.z - Math.sin(yaw) * 0.12
        );
        board.rotation.y = -yaw - Math.PI / 2;
        board.castShadow = turn === 0;
        group.add(board);
      }
    }

    // As many of each toy as there can ever be, and some to rain.
    const most = new Map<ToyId, number>();
    for (const s of o.sets)
      for (const t of s.toys) most.set(t.toy, (most.get(t.toy) ?? 0) + 1);
    const shoal = (
      m: { body: Mesh["geometry"]; glow?: Mesh["geometry"] },
      n: number
    ) => {
      const list = [new Shoal(m.body, stock.satin, n).into(group)];
      list[0].mesh.receiveShadow = true;
      if (m.glow)
        list.push(new Shoal(m.glow, stock.glow, n, false).into(group));
      for (const s of list) this.keep(s.mesh);
      return list;
    };
    for (const id of TOY_IDS)
      this.toys[id] = shoal(
        stock.get(`toy-${id}`, buildToy[id]),
        (most.get(id) ?? 0) + 14
      );
    this.boxes = shoal(stock.get("fun-box", buildFun.box), 17);
    this.wonks = shoal(stock.get("fun-wonkbox", wonkBox), 10);

    const root = new Group();
    const m = stock.get("fun-ufo", buildFun.ufo);
    const hull = new Mesh(m.body, stock.satin);
    hull.castShadow = true;
    root.add(hull);
    if (m.glow) root.add(new Mesh(m.glow, stock.glow));
    const beam = new Mesh(
      this.keep(
        new CylinderGeometry(3, 11, 1, 28, 1, true).translate(0, -0.5, 0)
      ),
      this.keep(lightBeam())
    );
    beam.renderOrder = 5;
    beam.visible = false;
    group.add(root, beam);
    this.ufo = { root, beam };

    this.ball = new Mesh(
      this.keep(new IcosahedronGeometry(2.6, 4)),
      this.keep(
        new MeshStandardMaterial({
          color: 0xffffff,
          metalness: 1,
          roughness: 0.12,
          flatShading: true,
          envMapIntensity: 2.2,
        })
      )
    );
    this.ball.visible = false;
    group.add(this.ball);
  }

  private keep<T extends { dispose(): void }>(x: T): T {
    this.bin.push(x);
    return x;
  }

  look(eye: Vector3, way: Vector3): void {
    for (const c of this.crowds) c.look(eye, way);
  }

  /** The others' places, for the dark under them. */
  *drives(p: Play): Generator<Drive> {
    for (const [i, c] of p.cruisers.entries())
      if (this.cars[i]?.view.root.visible) yield c.drive;
  }

  update(
    dt: number,
    t: number,
    p: Play,
    d: Drive,
    eye: Vector3,
    way: Vector3,
    road: (x: number, z: number, y: number) => number
  ): void {
    for (const id of TOY_IDS) for (const s of this.toys[id]) s.start();
    for (const isNear of [true, false]) {
      if (!isNear)
        for (const id of TOY_IDS)
          for (const s of this.toys[id]) s.farFromHere();
      for (const s of p.sets) {
        const far = Math.hypot(s.plan.x - eye.x, s.plan.z - eye.z);
        if (
          far > FAR_TOY + s.plan.r &&
          s.plan.kind !== "rain" &&
          s.plan.kind !== "flung"
        )
          continue;
        for (const o of s.toys) {
          const ax = o.x - eye.x;
          const az = o.z - eye.z;
          const off = Math.hypot(ax, az);
          if (off < 140 !== isNear || off > FAR_TOY) continue;
          if (off > 40 && ax * way.x + az * way.z < 0.3 * off) continue;
          for (const m of this.toys[o.id]) m.putQ(o.x, o.y, o.z, o.q, o.size);
        }
      }
      if (isNear)
        for (const { toy: o } of p.held)
          for (const m of this.toys[o.id]) m.putQ(o.x, o.y, o.z, o.q, o.size);
    }
    for (const id of TOY_IDS) for (const s of this.toys[id]) s.done();

    for (const m of this.boxes) m.start();
    p.boxes.forEach((b, i) => {
      if (b.wait > 0) return;
      const ax = b.x - eye.x;
      const az = b.z - eye.z;
      const off = Math.hypot(ax, az);
      if (off > 380 || (off > 40 && ax * way.x + az * way.z < 0.3 * off))
        return;
      const y = this.world.ground(b.x, b.z) + 6 + 0.8 * Math.sin(t * 2.2 + i);
      for (const m of this.boxes) m.put(b.x, y, b.z, t * 1.1 + i, 1);
      if (Math.random() < dt * 3 && Math.hypot(b.x - d.x, b.z - d.z) < 200)
        this.specks.add({
          kind: "star",
          x: b.x + (Math.random() - 0.5) * 9,
          y: y + (Math.random() - 0.5) * 9,
          z: b.z + (Math.random() - 0.5) * 9,
          vy: 2,
          size: 3,
          life: 0.8,
          color: PARTY[i % PARTY.length],
        });
    });
    for (const m of this.boxes) m.done();
    this.drawWonks(dt, t, p, d, eye, way);

    this.drawCars(dt, p, d, eye, road);
    this.drawSurprise(dt, t, p, d);
  }

  /** They hop about on the spot, and look at her. */
  private drawWonks(
    dt: number,
    t: number,
    p: Play,
    d: Drive,
    eye: Vector3,
    way: Vector3
  ): void {
    for (const m of this.wonks) m.start();
    p.wonks.forEach((b, i) => {
      if (b.wait > 0) return;
      const ax = b.x - eye.x;
      const az = b.z - eye.z;
      const off = Math.hypot(ax, az);
      if (off > 380 || (off > 40 && ax * way.x + az * way.z < 0.3 * off))
        return;
      const beat = t * 1.7 + i * 0.37;
      const hop = Math.abs(Math.sin(beat * Math.PI));
      const side = Math.floor(beat) % 2 ? 1 : -1;
      const y = this.world.ground(b.x, b.z) + 2.9 + 3.6 * hop;
      const yaw = Math.atan2(d.z - b.z, d.x - b.x);
      for (const m of this.wonks)
        m.put(
          b.x,
          y,
          b.z,
          yaw + 0.25 * side * hop,
          1.12,
          0.1 * Math.sin(t * 9 + i),
          side * 0.28 * hop
        );
      if (Math.random() < dt * 2.5 && Math.hypot(b.x - d.x, b.z - d.z) < 200)
        this.specks.add({
          kind: "bubble",
          x: b.x + (Math.random() - 0.5) * 8,
          y: y + 3 + 5 * Math.random(),
          z: b.z + (Math.random() - 0.5) * 8,
          vy: 5,
          size: 2.2,
          life: 1.1,
          color: PLUM,
        });
    });
    for (const m of this.wonks) m.done();
  }

  private drawCars(
    dt: number,
    p: Play,
    d: Drive,
    eye: Vector3,
    road: (x: number, z: number, y: number) => number
  ): void {
    this.carT -= dt;
    p.cruisers.forEach((c, i) => {
      let own = this.cars[i];
      if (!own || own.who !== c.who) {
        // One at a time: a new car takes a moment to make.
        if (own) own.view.root.visible = false;
        if (this.carT > 0) return;
        this.carT = 0.35;
        if (!own) {
          own = { view: new CarView(this.stock, true), who: -1 };
          this.cars[i] = own;
          this.group.add(own.view.root);
        }
        own.who = c.who;
        const roll = dice(((c.who * 0.618 + p.boxes[0].x * 0.013) % 1) + 0.01);
        const car = anyCar(roll);
        own.view.dress(car, theirLook(roll, car));
        own.view.size = own.view.goal;
        own.view.root.visible = false;
      }
      const { view } = own;
      const q = c.drive;
      const far = Math.hypot(q.x - eye.x, q.z - eye.z);
      view.root.visible = far < 420;
      if (!view.root.visible) return;
      view.shade(far < 130);
      if (c.sinceHonk < 0.05) view.honk();
      view.update(
        q,
        road,
        dt,
        q.ride ? this.world.open!.rides[q.ride.i].path : null
      );
      if (!q.isAir && far < 170 && Math.random() < dt * 9)
        this.specks.add({
          kind: "dust",
          x: q.x - Math.cos(q.yaw) * 4,
          y: q.y + 0.8,
          z: q.z - Math.sin(q.yaw) * 4,
          vy: 3,
          size: 3,
          life: 0.8,
          grow: 1.2,
          color: DUST,
        });
    });
  }

  private drawSurprise(dt: number, t: number, p: Play, d: Drive): void {
    const now = p.surprise;
    const { root, beam } = this.ufo;
    const isUfo = now?.id === "ufo";
    if (isUfo && now) {
      const over =
        26 +
        40 * Math.max(0, 1 - now.t / 0.5) +
        60 * Math.max(0, now.t - 3.6) ** 2;
      root.position.set(d.x, Math.max(d.y + 14, 0) + over, d.z);
      beam.visible = now.t < 3.6;
      beam.position.set(d.x, root.position.y - 2, d.z);
      beam.scale.y = Math.max(1, root.position.y - this.world.ground(d.x, d.z));
      (beam.material as ShaderMaterial).uniforms.uTime.value = t;
    } else {
      // It is never far from the Glow Trench.
      const m = middleOf("trench");
      root.position.set(
        m.x + Math.cos(t * 0.13) * 170,
        88 + 6 * Math.sin(t * 0.7),
        m.z + Math.sin(t * 0.13) * 170
      );
      beam.visible = false;
    }
    root.rotation.set(
      0.1 * Math.sin(t * 1.3),
      t * 0.9,
      0.1 * Math.cos(t * 1.1)
    );

    this.ball.visible = now?.id === "disco";
    if (now?.id === "disco") {
      const down = Math.min(1, now.t / 0.7);
      this.ball.position.set(d.x, d.y + 38 - 20 * down, d.z);
      this.ball.rotation.y = t * 1.6;
      this.spark -= dt;
      if (this.spark <= 0) {
        this.spark = 0.07;
        const a = Math.random() * TURN;
        const r = 6 + 26 * Math.random();
        const x = d.x + Math.cos(a) * r;
        const z = d.z + Math.sin(a) * r;
        this.specks.add({
          kind: "star",
          x,
          y: this.world.ground(x, z) + 1 + 9 * Math.random(),
          z,
          size: 5,
          life: 0.7,
          color: PARTY[Math.floor(Math.random() * PARTY.length)],
        });
      }
    }
    if (now?.id === "fireworks") {
      this.spark -= dt;
      if (this.spark <= 0) {
        this.spark = 0.24;
        const a = d.yaw + (Math.random() - 0.5) * 1.5;
        const r = 90 + 80 * Math.random();
        const from = {
          kind: "star" as const,
          x: d.x + Math.cos(a) * r,
          y: d.y + 45 + 45 * Math.random(),
          z: d.z + Math.sin(a) * r,
          size: 8,
          life: 1.5,
          fall: 16,
          color: PARTY[Math.floor(Math.random() * PARTY.length)],
        };
        this.specks.burst(26, from, 42, 26);
        this.specks.burst(12, { ...from, color: WHITE, size: 5 }, 18, 12);
      }
    }
  }

  /** The disco's light on everything, or null. */
  tint(p: Play | null, t: number): Color | null {
    return p?.surprise?.id === "disco"
      ? HUE.setHSL((t * 0.45) % 1, 0.9, 0.6)
      : null;
  }

  dispose(): void {
    for (const c of this.cars) c?.view.dispose();
    for (const x of this.bin) x.dispose();
  }
}
const DUST = new Color(0xe8d2b0);
const WHITE = new Color(0xffffff);

function nameBoard(name: string, font: string): Texture {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = 160;
  const g = c.getContext("2d")!;
  g.fillStyle = "#12343b";
  g.fillRect(0, 0, 768, 160);
  g.fillStyle = "#f2571a";
  g.fillRect(8, 8, 752, 144);
  g.strokeStyle = "#fff3dc";
  g.lineWidth = 6;
  g.strokeRect(20, 20, 728, 120);
  g.fillStyle = "#fff3dc";
  g.textAlign = "center";
  g.textBaseline = "middle";
  let px = 96;
  do {
    g.font = `${px}px ${font}`;
    px -= 4;
  } while (px > 30 && g.measureText(name).width > 680);
  g.fillText(name, 384, 86);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function lightBeam(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying float vY;
void main() { vY = -position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uTime;
varying float vY;
void main() {
  float ring = 0.6 + 0.4 * sin(vY * 40.0 + uTime * 9.0);
  gl_FragColor = vec4(0.5, 1.0, 0.65, 0.2 + 0.16 * ring);
  #include <colorspace_fragment>
}`,
  });
}
