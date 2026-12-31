import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Euler,
  FogExp2,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Scene,
  Vector3,
  type Material,
  type Texture,
  type WebGLRenderer,
} from "three";
import { TOY_IDS, type ToyId } from "@/lib/tides-out/cars";
import { roadAt } from "@/lib/tides-out/drive";
import type { LandsGot } from "@/lib/tides-out/progress";
import {
  crownOf,
  landAt,
  type Crown,
  type LandWorld,
  type PlaceId,
  type Thing,
} from "@/lib/tides-out/lands";
import { smooth, TURN } from "@/lib/tides-out/math";
import type { Session } from "@/lib/tides-out/session";
import { AIR } from "../air";
import { Crowd, Shoal, type Place } from "../crowd";
import type { Specks } from "../fx";
import { Mood } from "../look";
import { buildItem } from "../models";
import type { Scenery } from "../scenery";
import { patchMaterial } from "../SeaScene";
import { makeSky, type Sky } from "../sky";
import type { Stock } from "../stock";
import { buildFun, buildToy } from "../toys";
import { DoorView } from "./door";
import { FlagView, painted, plainGnome, ramp, tinted, weld } from "./gear";
import type {
  Backdrop,
  LandCar,
  LandExtra,
  LandLook,
  LandModel,
} from "./types";

const PARTY = [0xf2571a, 0xffd23a, 0x2fd6c8, 0xef4c8b, 0x8a6bff].map(
  (c) => new Color(c)
);
const GOLD = new Color(0xffd23a);
/** The path from level to level: what is still to do, and what is done. */
const TO_DO = new Color(0xfff3dc);
const DONE = new Color(0xffa51e);
const CROWN: Readonly<Record<Crown, string>> = {
  bronze: "#d08146",
  silver: "#cfe0ea",
  gold: "#ffc21e",
};
const Q = new Quaternion();
const E = new Euler();
const isToy = (id: string): id is ToyId =>
  (TOY_IDS as readonly string[]).includes(id);
/** Little arches: this much of the big ones on the sea bed. */
const ARCH = 0.54;
const CHEER = 26;

/** One land, or one level of it, as it is drawn: all but the buggy. */
export class LandScene implements Scenery {
  readonly scene = new Scene();
  readonly mood: Mood;
  isAfloat = false;
  size = 1;
  whirl = 0;
  goal: Vector3 | null = null;
  /** Her, once the engine has said. */
  car: LandCar | null = null;
  private readonly at = new Vector3();
  private readonly sun: DirectionalLight;
  private readonly sky: Sky;
  private readonly backdrop: Backdrop | null;
  private readonly bin: { dispose(): void }[] = [];
  private readonly crowds: Crowd[] = [];
  private readonly movers = new Map<string, Shoal[]>();
  private readonly toys = new Map<ToyId, Shoal>();
  private readonly pearls: Shoal[];
  private readonly patch: Shoal;
  private readonly flag: FlagView | null = null;
  private readonly gold: Group;
  private readonly cheer: Shoal[];
  private readonly doors: DoorView[] = [];
  private path: { mesh: InstancedMesh; of: number[] } | null = null;
  private readonly extra: LandExtra | null;
  private readonly signs: { draw(got: LandsGot): void } | null = null;
  private readonly giant: Mesh;
  private giantT = -1;
  private seen = 0;
  private spark = 0;
  private got: LandsGot = {};

  constructor(
    readonly world: LandWorld,
    private readonly id: PlaceId,
    private readonly look: LandLook,
    private readonly stock: Stock,
    private readonly specks: Specks,
    noise: Texture,
    renderer: WebGLRenderer,
    font: string,
    /** Whether it is the land itself and not a level. */
    private readonly isLand: boolean
  ) {
    const { scene } = this;
    this.mood = new Mood([], [look.sky]);
    this.mood.mix([1]);
    const { mood } = this;
    this.sky = this.keep(makeSky(mood, noise, renderer));
    scene.environment = this.sky.env;
    scene.environmentIntensity = 0.75;
    this.backdrop = look.backdrop ? this.keep(look.backdrop(noise)) : null;
    scene.add(this.backdrop?.root ?? this.sky.mesh);
    if (look.haze) scene.fog = new FogExp2(look.sky.horizon, look.haze);
    scene.add(
      new HemisphereLight(look.sky.sky, look.sky.floor, look.sky.skyPower)
    );
    this.sun = new DirectionalLight(look.sky.sun, look.sky.sunPower);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.radius = 2.4;
    const c = this.sun.shadow.camera;
    c.left = c.bottom = -88;
    c.right = c.top = 88;
    c.near = 20;
    c.far = 520;
    this.sun.shadow.bias = -0.0002;
    this.sun.shadow.normalBias = 0.08;
    scene.add(this.sun, this.sun.target);

    const floor = this.keep(look.ground(noise));
    const lay = (g: BufferGeometry, m: Material) => {
      const mesh = new Mesh(this.keep(g), m);
      mesh.receiveShadow = true;
      scene.add(mesh);
      return mesh;
    };
    if (world.hasLand) lay(grid(world), floor);
    if (world.decks.length > 0)
      lay(
        weld(
          world.decks.map((k, i) =>
            look
              .deck(k, i)
              .rotateY(-(k.yaw ?? 0))
              .translate(k.x, k.y, k.z)
          )
        ),
        floor
      ).castShadow = true;
    if (world.ramps.length > 0)
      lay(
        weld(
          world.ramps.map((r) =>
            ramp(r, look.ramps).translate(r.x, r.foot + (r.base ?? 0), r.z)
          )
        ),
        stock.track
      ).castShadow = true;
    if (world.pads.length > 0)
      this.crowd(
        stock.get("boostpad", buildItem.boostpad),
        world.pads.map((p) => ({
          ...p,
          y: world.ground(p.x, p.z) + 0.05,
          size: 1,
        })),
        stock.dull
      );

    // What stands still, by kind; then what may move.
    const lots = new Map<string, Thing[]>();
    for (const t of world.things) {
      const list = lots.get(t.id);
      if (list) list.push(t);
      else lots.set(t.id, [t]);
    }
    for (const [id, list] of lots)
      this.crowd(
        this.model(id),
        list.map((t) => ({
          x: t.x,
          y: t.y,
          z: t.z,
          yaw: t.yaw ?? 0,
          size: t.size ?? 1,
          lean: t.roll,
        })),
        this.stuffOf(id)
      );
    const many = new Map<string, number>();
    for (const t of world.movers) many.set(t.id, (many.get(t.id) ?? 0) + 1);
    for (const [id, n] of many) this.movers.set(id, this.shoal(id, n + 6));

    // Toys to knock about.
    for (const s of world.sets)
      for (const { toy } of s.toys)
        if (!this.toys.has(toy)) {
          const n = world.sets
            .flatMap((q) => q.toys)
            .filter((q) => q.toy === toy).length;
          const own = look.toys?.[toy];
          const shoal = new Shoal(
            own
              ? stock.get(`${id}-toy-${toy}`, own).body
              : stock.get(`toy-${toy}`, buildToy[toy]).body,
            stock.satin,
            n
          ).into(scene);
          shoal.mesh.receiveShadow = true;
          this.toys.set(toy, shoal);
          this.keep(shoal.mesh);
        }
    const pearl = look.pearl
      ? (stock.get(`${id}-pearl`, look.pearl) as LandModel)
      : stock.get("pearl", buildItem.pearl);
    this.pearls = isLand
      ? [
          new Shoal(
            pearl.body,
            look.pearl ? stock.satin : stock.shiny,
            80
          ).into(scene),
        ]
      : [];
    for (const p of this.pearls) this.keep(p.mesh);

    this.patch = new Shoal(
      this.keep(new PlaneGeometry(13.5, 10).rotateX(-Math.PI / 2)),
      this.keep(patchMaterial()),
      1,
      false
    ).into(scene);
    this.patch.mesh.renderOrder = 2;
    this.keep(this.patch.mesh);

    if (world.flag) {
      this.flag = this.keep(new FlagView(stock));
      scene.add(this.flag.root);
    }
    this.cheer = this.shoal("cheer", CHEER);

    // The golden one: small, and hidden; or enormous.
    const golden = stock.get("land-goldgnome", () => ({
      body: tinted(plainGnome().body, 0xffc21e),
    })).body;
    this.gold = new Group();
    const small = new Mesh(golden, stock.gold);
    small.castShadow = true;
    small.scale.setScalar(0.85);
    this.gold.add(small);
    this.gold.visible = false;
    scene.add(this.gold);
    this.giant = new Mesh(golden, stock.gold);
    this.giant.castShadow = this.giant.receiveShadow = true;
    this.giant.visible = false;
    scene.add(this.giant);

    if (world.arches.length > 0) {
      this.crowd(
        stock.get("fun-arch", buildFun.arch),
        world.arches.map((a) => ({
          x: a.x,
          y: world.ground(a.x, a.z),
          z: a.z,
          yaw: a.yaw,
          size: ARCH,
        })),
        stock.satin
      );
      this.signs = this.numbers(font);
      this.path = this.lights();
    }
    for (const a of world.doors) {
      const view = this.keep(
        new DoorView(
          stock,
          specks,
          { x: a.x, y: world.ground(a.x, a.z), z: a.z, yaw: a.yaw },
          0x8a6bff
        )
      );
      scene.add(view.root);
      this.doors.push(view);
    }
    const more = new Group();
    scene.add(more);
    this.extra = look.extra
      ? this.keep(
          look.extra({ into: more, world, stock, specks, renderer, font })
        )
      : null;
  }

  private keep<T extends { dispose(): void }>(x: T): T {
    this.bin.push(x);
    return x;
  }

  private model(id: string): LandModel {
    const { look, stock } = this;
    const own = look.models[id];
    if (own) return stock.get(`${this.id}-${id}`, own) as LandModel;
    if (id === "cheer")
      return stock.get(
        `${this.id}-cheer`,
        look.gnome ?? plainGnome
      ) as LandModel;
    if (id === "ufo") return stock.get("fun-ufo", buildFun.ufo);
    if (isToy(id))
      return stock.get(`stood-${id}`, () => {
        // The toy's own is about its middle.
        const { body } = buildToy[id]();
        body.computeBoundingBox();
        return { body: body.translate(0, -body.boundingBox!.min.y, 0) };
      });
    throw new Error(`The ${this.id} has no model for ${id}`);
  }
  private stuffOf(id: string): MeshStandardMaterial {
    return this.stock[this.look.stuff?.[id] ?? "satin"];
  }
  private glassy: MeshStandardMaterial | null = null;
  private get glass(): MeshStandardMaterial {
    this.glassy ??= this.keep(
      new MeshStandardMaterial({
        color: 0xcfeeff,
        transparent: true,
        opacity: 0.26,
        roughness: 0.06,
        envMapIntensity: 2.4,
        depthWrite: false,
      })
    );
    return this.glassy;
  }

  private crowd(m: LandModel, places: Place[], body: Material): void {
    const add = (q: LandModel, stuff: Material, hasShadow: boolean) => {
      const c = this.keep(
        new Crowd(q, stuff, this.stock.glow, places, hasShadow)
      );
      this.crowds.push(c);
      this.scene.add(c.group);
    };
    add(m, body, true);
    if (m.glass) add({ body: m.glass }, this.glass, false);
  }
  private shoal(id: string, n: number): Shoal[] {
    const m = this.model(id);
    const list = [new Shoal(m.body, this.stuffOf(id), n).into(this.scene)];
    list[0].mesh.receiveShadow = true;
    if (m.glow)
      list.push(new Shoal(m.glow, this.stock.glow, n, false).into(this.scene));
    if (m.glass)
      list.push(new Shoal(m.glass, this.glass, n, false).into(this.scene));
    for (const s of list) this.keep(s.mesh);
    return list;
  }

  /** A number over each arch, green with a flag on once it is won. */
  private numbers(font: string) {
    const cell = 192;
    const { levels } = landAt(this.id)!;
    const many = levels.length;
    const map = this.keep(painted(cell * many, cell, () => {}));
    const c = (map.image as HTMLCanvasElement).getContext("2d")!;
    const draw = (got: LandsGot) => {
      levels.forEach((level, i) => {
        const n = i + 1;
        const own = got[level.id];
        const crown = crownOf(level.quick, own);
        const x = cell * (i + 0.5);
        const y = cell / 2;
        const disc = (r: number, hue: string) => {
          c.fillStyle = hue;
          c.beginPath();
          c.arc(x, y, r, 0, TURN);
          c.fill();
        };
        disc(94, "#12343b");
        disc(87, own ? "#0b8f8a" : "#f2571a");
        disc(72, "#fff3dc");
        c.fillStyle = "#12343b";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.font = `${own ? 84 : 112}px ${font}`;
        c.fillText(String(n), x - 3, y - (own ? 18 : 2));
        if (!own) return;
        // Got: the crown, and the gnome.
        const pip = (k: number, isOn: boolean, hue: string) => {
          c.fillStyle = isOn ? hue : "#d9ccb0";
          c.beginPath();
          c.arc(x + (k - 0.5) * 34, y + 42, 13, 0, TURN);
          c.fill();
          c.lineWidth = 3;
          c.strokeStyle = "#12343b";
          c.stroke();
        };
        pip(0, true, CROWN[crown!]);
        pip(1, own.gnome, "#ffc21e");
      });
      map.needsUpdate = true;
    };
    const m = this.keep(
      new MeshBasicMaterial({ map, transparent: true, alphaTest: 0.5 })
    );
    const faces = this.world.arches.flatMap((a) =>
      [0, Math.PI].map((turn) => {
        const g = new PlaneGeometry(9, 9);
        const uv = g.getAttribute("uv");
        for (let i = 0; i < uv.count; i += 1)
          uv.setX(i, (uv.getX(i) + a.n - 1) / many);
        return g
          .rotateY(-Math.PI / 2)
          .translate(-0.2, 21.2 * ARCH + 4.6, 0)
          .rotateY(-(a.yaw + turn))
          .translate(a.x, this.world.ground(a.x, a.z), a.z)
          .toNonIndexed();
      })
    );
    // `weld` is for threes: these have two to a corner as well.
    const count = faces.length * 6;
    const g = this.keep(new BufferGeometry());
    for (const [name, n] of [
      ["position", 3],
      ["uv", 2],
    ] as const) {
      const data = new Float32Array(count * n);
      faces.forEach((f, i) =>
        data.set(f.getAttribute(name).array as Float32Array, i * 6 * n)
      );
      g.setAttribute(name, new BufferAttribute(data, n));
    }
    for (const f of faces) f.dispose();
    this.scene.add(new Mesh(g, m));
    draw({});
    return { draw };
  }

  /** Lights in the ground from each arch to the next: lit once it is won. */
  private lights() {
    const { world } = this;
    const door = world.doors[0];
    const stops = [...world.arches].sort((a, b) => a.n - b.n);
    const spots: { x: number; z: number; of: number }[] = [];
    [door, ...stops.slice(0, -1)].forEach((a, i) => {
      const b = stops[i];
      if (!a || !b) return;
      const far = Math.hypot(b.x - a.x, b.z - a.z);
      const n = Math.floor((far - 20) / 7);
      for (let k = 0; k <= n; k += 1) {
        const u = (10 + ((far - 20) * k) / Math.max(1, n)) / far;
        const x = a.x + (b.x - a.x) * u;
        const z = a.z + (b.z - a.z) * u;
        const isBlocked = world
          .solidsNear(x, z)
          .some((s) => Math.hypot(s.x - x, s.z - z) < s.r + 1.5);
        if (!isBlocked && world.ground(x, z) > world.floor)
          spots.push({ x, z, of: i });
      }
    });
    if (spots.length === 0) return null;
    const mesh = new InstancedMesh(
      this.keep(new CylinderGeometry(1.15, 1.35, 0.5, 18)),
      this.keep(new MeshBasicMaterial()),
      spots.length
    );
    const m = new Matrix4();
    spots.forEach((p, i) =>
      mesh.setMatrixAt(
        i,
        m.makeTranslation(p.x, world.ground(p.x, p.z) + 0.15, p.z)
      )
    );
    mesh.frustumCulled = false;
    this.scene.add(this.keep(mesh));
    return { mesh, of: spots.map((p) => p.of) };
  }
  private lightUp(got: LandsGot): void {
    if (!this.path) return;
    const { levels } = landAt(this.id)!;
    const { mesh, of } = this.path;
    // The first stretch is always lit: it is the way in.
    of.forEach((k, i) =>
      mesh.setColorAt(i, k === 0 || got[levels[k - 1].id] ? DONE : TO_DO)
    );
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  /** What has been got: on the arches, the path, and the giant. */
  setLands(lands: LandsGot): void {
    const all = (got: LandsGot) =>
      landAt(this.id)!.levels.every((l) => got[l.id]);
    const isAll = all(lands) && this.isLand && !!this.world.plinth;
    if (isAll && this.giantT < 0) this.giantT = 0;
    this.got = lands;
    this.signs?.draw(lands);
    this.lightUp(lands);
    this.extra?.setLands?.(lands);
  }
  setStars(): void {}
  cut(): void {}

  update(dt: number, t: number, s: Session, eye: Vector3, way: Vector3): void {
    const { world } = this;
    const { drive: d } = s;
    const q = s.land!;
    AIR.uAirSun.value.copy(this.mood.sunWay);
    AIR.uAirHue.value.copy(this.mood.sun);
    AIR.uAirHot.value = 1 - 0.6 * this.mood.night;
    this.sky.update(t, eye);
    this.backdrop?.update(t, eye);
    this.seen -= dt;
    if (this.seen <= 0) {
      this.seen = 0.12;
      for (const c of this.crowds) c.look(eye, way);
    }
    const snap = 176 / 2048;
    const sx = Math.round((d.x + Math.cos(d.yaw) * 26) / snap) * snap;
    const sz = Math.round((d.z + Math.sin(d.yaw) * 26) / snap) * snap;
    this.sun.target.position.set(sx, d.y, sz);
    this.sun.position
      .copy(this.mood.sunWay)
      .multiplyScalar(260)
      .add(this.sun.target.position);

    this.patch.start();
    const under = roadAt(world, d.x, d.z, d.y).y;
    const high = Math.max(0, d.y - under);
    if (high < 60)
      this.patch.put(
        d.x,
        under + 0.16,
        d.z,
        d.yaw,
        this.size * (1 + high * 0.012)
      );
    this.patch.done();

    for (const list of this.movers.values()) for (const m of list) m.start();
    for (const o of world.movers) {
      const list = this.movers.get(o.id);
      if (!list || o.isHidden) continue;
      const k = o.size ?? 1;
      const turn = o.q
        ? Q.fromArray(o.q as unknown as number[])
        : Q.setFromEuler(
            E.set(o.roll ?? 0, -(o.yaw ?? 0), o.pitch ?? 0, "YXZ")
          );
      for (const m of list)
        m.putAs(
          o.x,
          o.y,
          o.z,
          turn,
          k * (o.wide ?? 1),
          k * (o.up ?? 1),
          k * (o.wide ?? 1)
        );
    }
    for (const list of this.movers.values()) for (const m of list) m.done();

    for (const m of this.toys.values()) m.start();
    for (const set of s.play?.sets ?? [])
      for (const o of set.toys) this.toys.get(o.id)?.putQ(o.x, o.y, o.z, o.q);
    for (const m of this.toys.values()) m.done();
    for (const m of this.pearls) {
      m.start();
      s.items.forEach((it, i) => {
        if (!it.isGot)
          m.put(it.x, it.y + 0.45 * Math.sin(t * 2.4 + i), it.z, t + i);
      });
      m.done();
    }

    const { flag, gnome } = q;
    if (this.flag) {
      this.flag.root.visible = !!flag?.isShown;
      if (flag) {
        this.flag.root.position.set(flag.x, flag.y, flag.z);
        this.flag.root.scale.setScalar(flag.size);
        if (flag.q)
          this.flag.root.quaternion.fromArray(flag.q as unknown as number[]);
        else this.flag.root.rotation.set(0, -flag.yaw, 0);
        this.flag.update(t);
      }
    }
    this.gold.visible = !!gnome && !gnome.isGot;
    if (gnome && !gnome.isGot) {
      this.gold.position.set(
        gnome.x,
        gnome.y + 0.25 + 0.25 * Math.sin(t * 3),
        gnome.z
      );
      this.gold.rotation.y = t * 1.4;
      if (Math.random() < dt * 7)
        this.specks.add({
          kind: "star",
          x: gnome.x + (Math.random() - 0.5) * 5,
          y: gnome.y + 6 * Math.random(),
          z: gnome.z + (Math.random() - 0.5) * 5,
          vy: 3,
          size: 3.4,
          life: 0.7,
          color: GOLD,
        });
    }
    this.drawCheer(q.wonT, t, d, eye);
    if (q.wonT >= 0 && q.wonT < 4) {
      this.spark -= dt;
      if (this.spark <= 0) {
        this.spark = 0.16;
        const a = Math.random() * TURN;
        this.specks.burst(
          7,
          {
            kind: "paper",
            x: d.x + Math.cos(a) * 14,
            y: d.y + 3,
            z: d.z + Math.sin(a) * 14,
            size: 1.5,
            life: 2.4,
            fall: 16,
            color: PARTY[Math.floor(Math.random() * PARTY.length)],
          },
          14,
          34
        );
      }
    }

    for (const o of this.doors) o.update(dt, t, d.x, d.z);
    this.drawGiant(dt, t);
    this.extra?.update(dt, t, s, this.car);
    this.scene.updateMatrixWorld();
  }

  /** All round her they pop up out of the ground, and go wild. */
  private drawCheer(
    wonT: number,
    t: number,
    d: Session["drive"],
    eye: Vector3
  ): void {
    for (const m of this.cheer) m.start();
    if (wonT >= 0)
      for (let i = 0; i < CHEER; i += 1) {
        const row = i % 2;
        const a = (i / CHEER) * TURN + 0.2;
        const r = (15 + row * 7) * Math.max(1, this.size);
        const x = d.x + Math.cos(a) * r;
        const z = d.z + Math.sin(a) * r;
        // Not with his hat in the picture.
        if (Math.hypot(x - eye.x, z - eye.z) < 13) continue;
        const y = this.world.ground(x, z);
        const isStood = y > this.world.floor && Math.abs(y - d.y) < 14;
        const out = smooth(0, 0.3, wonT - 0.05 - (i % 7) * 0.06);
        if (out <= 0) continue;
        const beat = t * (6 + (i % 3)) + i * 1.9;
        const hop = Math.abs(Math.sin(beat)) * (2.4 + (i % 4) * 0.7);
        const face = a + Math.PI;
        // Nowhere to stand is no reason to miss it.
        const foot = isStood ? y : d.y + 1 + Math.sin(t * 2 + i);
        E.set(
          0.3 * Math.sin(beat * 0.5),
          -(face + (i % 5 === 0 ? t * 9 : 0)),
          0.25 * Math.sin(beat),
          "YXZ"
        );
        Q.setFromEuler(E);
        const k = 1.15 * out;
        for (const m of this.cheer)
          m.putAs(
            x,
            foot + hop * out - 5 * (1 - out),
            z,
            Q,
            k,
            k * (1 + 0.14 * Math.sin(beat * 2)),
            k
          );
      }
    for (const m of this.cheer) m.done();
  }

  /** Every flag: up he comes. */
  private drawGiant(dt: number, t: number): void {
    const { plinth } = this.world;
    this.giant.visible = this.giantT >= 0 && !!plinth;
    if (this.giantT < 0 || !plinth) return;
    this.giantT += dt;
    const up = smooth(0.8, 3.6, this.giantT);
    const y = this.world.ground(plinth.x, plinth.z);
    this.giant.position.set(plinth.x, y - 46 * (1 - up), plinth.z);
    this.giant.scale.setScalar(8);
    this.giant.rotation.y = Math.PI + 0.12 * Math.sin(t * 0.5);
    if (up > 0 && up < 1 && Math.random() < dt * 40)
      this.specks.burst(
        2,
        {
          kind: "dust",
          x: plinth.x + (Math.random() - 0.5) * 26,
          y: y + 1,
          z: plinth.z + (Math.random() - 0.5) * 26,
          size: 7,
          life: 1.2,
          grow: 1.4,
          color: this.mood.sandHigh,
        },
        10,
        9
      );
  }

  dispose(): void {
    this.sun.shadow.map?.dispose();
    for (const x of this.bin) x.dispose();
  }
}

/** The land's ground, in one piece: it is small enough. */
function grid(world: LandWorld): BufferGeometry {
  const { nx, nz, cell, x0, z0, h } = world.land;
  const p = new Float32Array(nx * nz * 3);
  const q = new Float32Array(nx * nz * 3);
  const n = new Vector3();
  const at = (i: number, j: number) =>
    h[Math.max(0, Math.min(nz - 1, j)) * nx + Math.max(0, Math.min(nx - 1, i))];
  for (let j = 0; j < nz; j += 1)
    for (let i = 0; i < nx; i += 1) {
      const k = (j * nx + i) * 3;
      p[k] = x0 + i * cell;
      p[k + 1] = h[j * nx + i];
      p[k + 2] = z0 + j * cell;
      n.set(at(i - 1, j) - at(i + 1, j), 2 * cell, at(i, j - 1) - at(i, j + 1))
        .normalize()
        .toArray(q, k);
    }
  const index = new Uint32Array((nx - 1) * (nz - 1) * 6);
  let e = 0;
  for (let j = 0; j < nz - 1; j += 1)
    for (let i = 0; i < nx - 1; i += 1) {
      const k = j * nx + i;
      index.set([k, k + nx, k + 1, k + 1, k + nx, k + nx + 1], e);
      e += 6;
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(p, 3));
  g.setAttribute("normal", new BufferAttribute(q, 3));
  g.setIndex(new BufferAttribute(index, 1));
  return g;
}
