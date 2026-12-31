import {
  BoxGeometry,
  CircleGeometry,
  Color,
  Euler,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  type BufferGeometry,
  type Material,
  type Object3D,
} from "three";
import { BOWL, CAT_AT, STRAW } from "@/lib/tides-out/lands/kitchen/bowl";
import {
  BUTTERY,
  CAKE,
  PLATE,
  TOASTER,
} from "@/lib/tides-out/lands/kitchen/cook";
import {
  BOX,
  BUTTER,
  GIANT,
  JAM,
  JAR,
  MUESLI,
  MUG,
  SALT,
  SHAKER,
  SPOON,
} from "@/lib/tides-out/lands/kitchen/place";
import type { KitchenWorld } from "@/lib/tides-out/lands/kitchen/table";
import { fbm, noise, smooth } from "@/lib/tides-out/math";
import type { Session } from "@/lib/tides-out/session";
import { Shoal } from "../../crowd";
import { plainGnome, painted, weld, withPlace } from "../gear";
import type { Extra, LandCar, LandExtra, LandModel } from "../types";
import { clothMaterial, spill, tableTop, woodMaterial } from "./cloth";
import * as T from "./things";

const E = new Euler();
const Q = new Quaternion();
const c = (hex: number) => new Color(hex);
const [WHITE, CREAM, RED, WARM, STEAM] = [
  0xffffff, 0xfff3dc, 0xd21f3a, 0xffe9c8, 0xf6f1ea,
].map(c);
/** Under the big bowl, a long way down, there is still a table. */
const UNDER = -62;

/** Everything in the kitchen but the car, the flag, the ramps and the toys. */
export class KitchenView implements LandExtra {
  private readonly w: KitchenWorld;
  private readonly bin: { dispose(): void }[] = [];
  /** One a frame for each thing that moves. */
  private readonly moves: ((dt: number, t: number, s: Session) => void)[] = [];
  /** What rides on her roof, once there is a roof. */
  private rider: Group | null = null;
  private ridden: Object3D | null = null;

  constructor(private readonly o: Extra) {
    this.w = o.world as KitchenWorld;
    this.w.told.length = 0;
    const { bits } = this.w;
    this.table();
    if (bits.giant) this.breakfast();
    if (bits.pea) this.pea();
    if (bits.egg) this.egg();
    if (bits.toasters) this.toast();
    if (bits.knives) this.chop();
    if (bits.flakes) this.cereal();
    if (bits.cat) this.cat();
  }

  private keep<X extends { dispose(): void }>(x: X): X {
    this.bin.push(x);
    return x;
  }
  private model(id: string, make: () => LandModel): LandModel {
    return this.o.stock.get(`kitchen-${id}`, make) as LandModel;
  }
  private mesh(
    g: BufferGeometry,
    m: Material = this.o.stock.satin,
    into: Object3D = this.o.into
  ): Mesh {
    const mesh = new Mesh(g, m);
    mesh.castShadow = mesh.receiveShadow = true;
    into.add(mesh);
    return mesh;
  }
  private thing(id: string, make: () => LandModel, into?: Object3D): Mesh {
    return this.mesh(this.model(id, make).body, undefined, into);
  }
  /** All that never moves, in one piece. */
  private still(
    list: readonly (readonly [
      id: string,
      make: () => LandModel,
      x: number,
      y: number,
      z: number,
      yaw?: number,
      size?: number,
    ])[]
  ): void {
    const g = this.keep(
      weld(
        list.map(([id, make, x, y, z, yaw = 0, size = 1]) =>
          this.model(id, make)
            .body.clone()
            .scale(size, size, size)
            .rotateY(-yaw)
            .translate(x, y, z)
        )
      )
    );
    this.mesh(g);
  }
  private shoal(id: string, make: () => LandModel, n: number): Shoal {
    const q = new Shoal(this.model(id, make).body, this.o.stock.satin, n).into(
      this.o.into
    );
    q.mesh.receiveShadow = true;
    return this.keepShoal(q);
  }
  private keepShoal(q: Shoal): Shoal {
    this.keep(q.mesh);
    return q;
  }

  private table(): void {
    const { w } = this;
    if (w.bits.flakes) {
      // The bowl's own table: nobody drives on it.
      const board = { x0: -330, x1: 330, z0: -300, z1: 300 };
      const low = {
        ...w,
        cloth: () => UNDER,
        boards: [{ ...board, look: "cloth" as const }],
      };
      this.mesh(
        this.keep(tableTop(low, ["cloth"])!),
        this.keep(clothMaterial(0x2f6fc4))
      ).castShadow = false;
      return;
    }
    const cloth = tableTop(w, ["cloth"]);
    if (cloth) this.mesh(this.keep(cloth), this.keep(clothMaterial()));
    const wood = tableTop(w, ["board", "wood"]);
    if (wood) this.mesh(this.keep(wood), this.keep(woodMaterial()));
  }

  // ---- The table itself, laid for breakfast

  private breakfast(): void {
    const { w, o } = this;
    const { bits } = w;
    const k = new Color();
    const flat = (x: number, z: number) => w.cloth(x, z);
    const yellow = [c(0xffd23a), c(0xffee9c)];
    const wet = [
      spill(flat, BUTTER, (x, z) =>
        k.lerpColors(yellow[0], yellow[1], fbm(x / 7, z / 7))
      ),
      spill(
        flat,
        JAM,
        (x, z, _y, u) =>
          k
            .copy(RED)
            .multiplyScalar(0.55 + 0.6 * noise(x / 3, z / 3) + 0.3 * u),
        { thick: 1.3 }
      ),
    ];
    this.mesh(this.keep(weld(wet)), o.stock.shiny).castShadow = false;
    const snow = spill(
      flat,
      SALT,
      (x, z, y) =>
        k
          .set(0xdfe9f4)
          .lerp(WHITE, smooth(1, 9, y) * 0.7 + 0.5 * noise(x * 1.7, z * 1.7)),
      { rings: 34, sides: 96, thick: 0.9 }
    );
    this.mesh(this.keep(snow), o.stock.dull).castShadow = false;
    this.still([
      ["muesli", T.muesliBowl, MUESLI.x, 0, MUESLI.z],
      ["mug", T.mug, MUG.x, 0, MUG.z, -0.9],
      ["shaker", T.shaker, SHAKER.x, 0, SHAKER.z],
      ["jar", T.jamJar, JAR.x, 0, JAR.z, 0.6],
      ["box", T.cerealBox, BOX.x, 0, BOX.z, 0.785],
      [
        "cork",
        T.cork,
        SPOON.x - 15 * Math.cos(SPOON.yaw),
        0,
        SPOON.z - 15 * Math.sin(SPOON.yaw),
        SPOON.yaw,
      ],
    ]);
    this.milk(MUESLI.x, MUESLI.z, () => MUESLI.milk, 30);
    // What floats in it.
    const hoops = this.shoal("loop", T.loop, 22);
    hoops.start();
    for (let i = 0; i < 22; i += 1) {
      const a = i * 2.4;
      const r = 5 + 23 * Math.sqrt(((i * 0.618) % 1) * 0.96);
      hoops.put(
        MUESLI.x + Math.cos(a) * r,
        MUESLI.milk + 0.2,
        MUESLI.z + Math.sin(a) * r,
        a,
        0.72,
        0.2 * Math.sin(i),
        0.2 * Math.cos(i * 2)
      );
    }
    hoops.done();
    this.boxFront();

    const head = this.thing("giant", T.giantHead);
    head.position.set(GIANT.x, 0, GIANT.z);
    const lip = this.thing("moustache", T.moustache);
    lip.position.set(GIANT.x - 46, 17, GIANT.z);
    const spoon = this.thing("spoon", T.catapult);
    spoon.geometry.computeBoundingBox();
    // It swings about its cork.
    const swing = new Group();
    swing.position.set(
      SPOON.x - 15 * Math.cos(SPOON.yaw),
      5.6,
      SPOON.z - 15 * Math.sin(SPOON.yaw)
    );
    swing.rotation.y = -SPOON.yaw;
    spoon.position.set(15, -5.6, 0);
    swing.add(spoon);
    o.into.add(swing);

    const paw = this.thing("paw", T.pawArm);
    const dark = this.mesh(
      this.keep(new CircleGeometry(17, 28).rotateX(-Math.PI / 2)),
      this.keep(
        new MeshBasicMaterial({
          color: 0x2a0f08,
          transparent: true,
          opacity: 0.35,
          depthWrite: false,
        })
      )
    );
    dark.castShadow = dark.receiveShadow = false;

    let puffs = 0;
    this.moves.push((dt, t, s) => {
      const g = bits.giant!;
      const b = g.breath;
      const swell = 1 + 0.03 * Math.max(0, -b) + 0.006 * Math.sin(t);
      head.scale.set(1, swell, swell);
      const flap = Math.max(0, b);
      lip.scale.set(
        1 + 0.25 * flap,
        1 - flap * (1.7 + 0.35 * Math.sin(t * 31)),
        1 + 0.1 * flap * Math.sin(t * 23)
      );
      lip.position.x = GIANT.x - 46 + 3 * Math.max(0, -b);
      puffs += dt * Math.abs(b) * 46;
      while (puffs > 1) {
        puffs -= 1;
        const out = b > 0;
        const far = out ? 0 : 30 + 46 * Math.random();
        const z = (Math.random() - 0.5) * (12 + far);
        o.specks.add({
          kind: "dust",
          x: GIANT.x - 54 - far,
          y: 7 + 9 * Math.random(),
          z: GIANT.z + z,
          vx: out ? -60 - 40 * Math.random() : 42,
          vz: out ? z * 3 : -z * 1.1,
          vy: out ? -2 : 3,
          size: out ? 5 : 3,
          life: 0.9,
          grow: out ? 1.6 : 0,
          color: WHITE,
        });
      }
      const q = bits.spoon!.t;
      swing.rotation.z =
        q < 0
          ? 0
          : 0.62 * Math.exp(-2.4 * q) * Math.cos(q * 13) * smooth(0, 0.05, q);
      const p = bits.paw!;
      paw.visible = p.y < 88;
      paw.position.set(p.x, p.y, p.z);
      paw.rotation.set(
        0,
        -p.yaw,
        p.t > 0 && p.t < 0.75 ? 0.05 * Math.sin(t * 26) : 0
      );
      dark.visible = p.t >= 0 && p.t < 0.95;
      dark.position.set(p.x, w.ground(p.x, p.z) + 0.5, p.z);
      dark.scale.setScalar(0.5 + 0.55 * smooth(0, 0.95, p.t));
      if (Math.random() < dt * 5)
        o.specks.add({
          kind: "dust",
          x: MUG.x + (Math.random() - 0.5) * 14,
          y: MUG.high,
          z: MUG.z + (Math.random() - 0.5) * 14,
          vy: 9,
          size: 9,
          life: 2.6,
          grow: 1.4,
          color: STEAM,
        });
      // Jam on her wheels: it goes everywhere.
      const { drive: d } = s;
      if (
        (bits.jam ?? 0) > 0.05 &&
        !d.isAir &&
        Math.random() < dt * 40 * bits.jam!
      )
        o.specks.add({
          kind: "blob",
          x: d.x - 4 * Math.cos(d.yaw),
          y: d.y + 1,
          z: d.z - 4 * Math.sin(d.yaw),
          vx: -d.vx * 0.2 + (Math.random() - 0.5) * 16,
          vy: 10 + 12 * Math.random(),
          vz: -d.vz * 0.2 + (Math.random() - 0.5) * 16,
          size: 1.5,
          life: 0.8,
          fall: 46,
          color: RED,
        });
    });
  }

  /** The front of the cereal packet. */
  private boxFront(): void {
    const { o } = this;
    const map = this.keep(
      painted(360, 520, (g) => {
        g.fillStyle = "#f28a1a";
        g.fillRect(0, 0, 360, 520);
        g.fillStyle = "#ffd23a";
        g.beginPath();
        for (let i = 0; i < 28; i += 1) {
          const a = (i / 28) * Math.PI * 2;
          const r = i % 2 ? 176 : 138;
          g.lineTo(180 + Math.cos(a) * r, 306 + Math.sin(a) * r);
        }
        g.fill();
        g.fillStyle = "#2f6fc4";
        g.fillRect(0, 0, 360, 150);
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.lineJoin = "round";
        const word = (text: string, y: number, px: number, hue: string) => {
          g.font = `${px}px ${o.font}`;
          g.lineWidth = px * 0.2;
          g.strokeStyle = "#12343b";
          g.strokeText(text, 180, y);
          g.fillStyle = hue;
          g.fillText(text, 180, y);
        };
        word("GNOME", 46, 74, "#fff3dc");
        word("CRUNCH", 112, 74, "#ffd23a");
        word("Now with hats", 484, 38, "#fff3dc");
      })
    );
    const face = this.mesh(
      this.keep(new BoxGeometry(0.1, 50, 34.6)),
      this.keep(new MeshStandardMaterial({ map, roughness: 0.6 }))
    );
    const [x, z] = [BOX.x + 4.8, BOX.z + 4.8];
    face.position.set(x, 26, z);
    face.rotation.y = -Math.PI / 4;
    face.castShadow = false;
    const gnome = this.thing("packet-gnome", plainGnome);
    gnome.position.set(x + 0.6, 12, z + 0.6);
    gnome.rotation.y = -Math.PI / 4;
    gnome.scale.setScalar(3.6);
  }

  /** A round of milk that ripples where she is. */
  private milk(x: number, z: number, y: () => number, r: number): Mesh {
    const { car, time } = this.o.stock;
    const m = this.keep(
      withPlace(
        new MeshStandardMaterial({ color: 0xffffff, roughness: 0.22 }),
        { uCar: car, uTime: time },
        "uniform vec3 uCar;\nuniform float uTime;",
        `float d = length(vAt.xz - uCar.xy);
  float w = sin(d * 0.75 - uTime * 7.0) * exp(-d / 20.0) * uCar.z;
  float slow = sin(vAt.x * 0.16 + uTime) * sin(vAt.z * 0.19 - uTime * 0.8);
  diffuseColor.rgb = mix(vec3(1.0, 0.97, 0.9), vec3(0.72, 0.83, 0.93), clamp(0.12 + 0.55 * w + 0.12 * slow, 0.0, 1.0));`
      )
    );
    const mesh = this.mesh(
      this.keep(new CircleGeometry(1, 72).rotateX(-Math.PI / 2)),
      m
    );
    mesh.castShadow = false;
    mesh.position.set(x, y(), z);
    mesh.scale.setScalar(r);
    return mesh;
  }

  // ---- The six games

  private pea(): void {
    const { w } = this;
    const p = w.bits.pea!;
    const mesh = this.thing("pea", T.bigPea);
    this.moves.push((_dt, t, s) => {
      let [sx, sy] = [1, 1];
      let y = p.r + w.cloth(p.x, p.z);
      let turn = -p.roll;
      if (p.mode === "wait") {
        // Getting ready: down, and shaking.
        y += 0.7 * Math.abs(Math.sin(t * 22)) * smooth(0.3, 1, p.t);
      } else if (p.mode === "over") y = p.y;
      else if (p.mode === "plug") {
        const in_ = smooth(0, 0.12, p.t);
        const wob = Math.exp(-3 * p.t) * Math.cos(p.t * 24);
        sy = 1 - 0.16 * in_ * (1 + 1.4 * wob);
        sx = 1 + 0.09 * in_ * (1 + 1.4 * wob);
        y = p.r * (1 - in_) + in_ * (2.4 - p.r * sy);
        // Stuck, and looking at you.
        turn = 1.8 + 0.05 * Math.sin(t * 2);
      }
      // A little over to the side, so it is rolling and not sliding.
      mesh.position.set(p.x, y, p.z);
      E.set(0, 0, turn);
      mesh.quaternion.setFromEuler(E);
      // While it waits it looks at her; it straightens up as it sets off.
      const side = p.mode === "wait" ? 1 : 1 - smooth(0, 6, p.roll);
      if (side > 0)
        mesh.quaternion.multiply(
          Q.setFromEuler(
            E.set(0, side * (Math.PI - Math.atan2(p.z - s.drive.z, 40)), 0)
          )
        );
      if (p.mode === "plug") mesh.scale.set(sy, sx, sx);
      else mesh.scale.setScalar(1);
    });
  }

  private egg(): void {
    const { w, o } = this;
    const e = w.bits.egg!;
    const roof = new Group();
    this.rider = roof;
    const eggs = T.eggs.map((make, i) => this.thing(`egg-${i}`, make, roof));
    const shell = this.thing("egg-half", T.halfShell, roof);
    const chick = this.thing("chick", T.chick);
    this.moves.push((_dt, t) => {
      const isOpen = e.mode === "open";
      eggs.forEach((m, i) => {
        m.visible = !isOpen && i === e.cracks;
        m.position.y = e.up;
        m.rotation.x = e.tilt;
      });
      shell.visible = isOpen;
      chick.visible = isOpen;
      if (!isOpen) return;
      const q = e.chick;
      const run = e.t > 0.7 ? Math.min(1, q.pace / 40) : 0;
      const beat = t * 22;
      chick.position.set(q.x, q.y + 1.5 * Math.abs(Math.sin(beat)) * run, q.z);
      E.set(0.22 * Math.sin(beat) * run, -q.yaw, -0.16 * run, "YXZ");
      chick.quaternion.setFromEuler(E);
      if (run > 0 && Math.random() < 0.14)
        o.specks.add({
          kind: "dust",
          x: q.x,
          y: 0.6,
          z: q.z,
          vy: 3,
          size: 3,
          life: 0.5,
          grow: 1,
          color: WARM,
        });
    });
  }

  private toast(): void {
    const { w, o } = this;
    const { toasters, slices } = w.bits;
    const list = toasters!;
    const isLevel = list.length > 1;
    this.still([
      ...list.map(
        (q) => ["toaster", T.toasterBody, q.x, 0, q.z, q.yaw] as const
      ),
      ...(isLevel ? [["plate", T.bigPlate, PLATE.x, 0, PLATE.z] as const] : []),
    ]);
    if (isLevel) {
      const k = new Color();
      const [a, b] = [c(0xffd23a), c(0xffee9c)];
      this.mesh(
        this.keep(
          spill(
            w.cloth,
            BUTTERY,
            (x, z) => k.lerpColors(a, b, fbm(x / 6, z / 6)),
            { thick: 0.7 }
          )
        ),
        o.stock.shiny
      ).castShadow = false;
    }
    const levers = this.shoal("lever", T.lever, list.length);
    const bread = this.shoal("slice", T.toastSlice, 9);
    // Red hot, inside.
    const { long, high } = TOASTER;
    const hot = list.map((q) => {
      const g = this.keep(
        weld([
          new BoxGeometry(long - 9.4, 0.1, 9),
          new BoxGeometry(long - 10.4, 0.1, 2.2).translate(0, 0, 7.8),
          new BoxGeometry(long - 10.4, 0.1, 2.2).translate(0, 0, -7.8),
        ])
      );
      const m = this.keep(new MeshBasicMaterial({ color: 0x140c0a }));
      const mesh = this.mesh(g, m);
      mesh.castShadow = mesh.receiveShadow = false;
      mesh.position.set(q.x, high + 0.14, q.z);
      mesh.rotation.y = -q.yaw;
      return m;
    });
    const [cold, fire] = [c(0x140c0a), c(0xff5a14)];
    this.moves.push((dt, t) => {
      levers.start();
      list.forEach((q, i) => {
        hot[i].color.lerpColors(
          cold,
          fire,
          q.glow * (0.86 + 0.14 * Math.sin(t * 17))
        );
        const y = 9.6 - 5.4 * q.down;
        const a = long / 2 + 0.9;
        levers.put(
          q.x + a * Math.cos(q.yaw),
          y,
          q.z + a * Math.sin(q.yaw),
          q.yaw
        );
        if (q.glow > 0.4 && Math.random() < dt * 22)
          o.specks.add({
            kind: "dust",
            x: q.x + (Math.random() - 0.5) * 20,
            y: high + 1,
            z: q.z + (Math.random() - 0.5) * 16,
            vy: 13,
            size: 5,
            life: 1.1,
            grow: 1.5,
            color: STEAM,
          });
      });
      levers.done();
      bread.start();
      for (const b of slices ?? []) {
        if (b.y < -90) continue;
        E.set(b.turn * 0.3, -b.yaw, b.turn, "YXZ");
        Q.setFromEuler(E);
        bread.putAs(b.x, b.y + 0.6, b.z, Q, 1, 1, 1);
      }
      bread.done();
    });
  }

  private chop(): void {
    const { w, o } = this;
    const { knives, cake } = w.bits;
    const list = knives!;
    const k = cake!;
    // Where they have been coming down for years.
    const cuts = this.keep(
      weld(
        list.flatMap(({ x }) => [
          new BoxGeometry(1.5, 0.1, 64).translate(x, 0.06, 0),
          new BoxGeometry(0.4, 0.1, 40).translate(x + 2.4, 0.06, -6),
          new BoxGeometry(0.4, 0.1, 30).translate(x - 2.6, 0.06, 9),
        ])
      )
    );
    this.mesh(
      cuts,
      this.keep(new MeshBasicMaterial({ color: 0x5f3514 }))
    ).castShadow = false;
    const blades = this.shoal("knife", T.knife, list.length);
    blades.mesh.material = o.stock.shiny;
    const big = this.thing("knife", T.knife);
    const cakeMesh = this.thing("cake", T.carrotCake);
    const flames = this.model("cake", T.carrotCake).glow;
    if (flames) this.mesh(flames, o.stock.glow, cakeMesh).castShadow = false;
    const covers = [0, 1].map(() => {
      const m = this.thing("cover", T.coverHalf);
      m.material = o.stock.shiny;
      return m;
    });
    cakeMesh.position.set(CAKE.x, 0, 0);
    this.moves.push((_dt, t, s) => {
      blades.start();
      for (const q of list) {
        // Just behind her it would be all there is to see.
        const behind = s.drive.x - q.x;
        if (behind > 3 && behind < 60) continue;
        // A shiver just before it goes.
        const up = 25 * q.up;
        blades.put(
          q.x,
          up,
          0,
          0,
          1,
          0,
          q.up === 1 ? 0.012 * Math.sin(t * 9 + q.x) : 0
        );
      }
      blades.done();
      const open = k.t - 1.83;
      big.visible = k.t >= 0 && k.t < 3.1;
      big.scale.setScalar(1.7);
      big.position.set(CAKE.x, 3 + 78 * k.knife + 50 * smooth(0.5, 0, k.t), 0);
      cakeMesh.visible = open >= 0;
      const pop = 1 + 0.14 * Math.exp(-4 * open) * Math.sin(open * 22);
      if (open >= 0) cakeMesh.scale.set(2 - pop, pop, 2 - pop);
      covers.forEach((m, i) => {
        const side = i ? -1 : 1;
        const u = Math.max(0, open);
        m.visible = u < 1.6;
        const shake =
          k.t > 0.6 && open < 0
            ? 0.2 * Math.sin(t * 60) * smooth(0.6, 1.6, k.t)
            : 0;
        m.position.set(
          CAKE.x + shake,
          30 * u - 60 * u * u,
          side * (0.02 + 74 * u)
        );
        E.set(side * 2.2 * u, i ? Math.PI : 0, 0, "XYZ");
        m.quaternion.setFromEuler(E);
      });
    });
  }

  private cereal(): void {
    const { w } = this;
    const { milk, flakes, boat } = w.bits;
    const m = milk!;
    const bowl = this.thing("bowl", T.bigBowl);
    bowl.castShadow = false;
    const wet = this.milk(0, 0, () => m.y, 100);
    const crisps = this.shoal("flake", T.flake, flakes!.length);
    const crew = this.thing("captain", plainGnome);
    crew.scale.setScalar(1.25);
    const straw = this.thing("straw", T.straw);
    const deep = BOWL.high - BOWL.deep;
    this.moves.push((_dt, t) => {
      const up = m.y - BOWL.deep;
      wet.visible = up > 0.3;
      wet.position.y = m.y;
      wet.scale.setScalar(BOWL.r * (Math.max(0, up) / deep) ** (1 / 2.6) + 0.5);
      crisps.start();
      flakes!.forEach((f, i) => {
        const isBoat = f === boat;
        const bob = 0.35 * Math.sin(t * 1.8 + i * 2);
        const tip = 0.05 * Math.sin(t * 1.3 + i);
        crisps.putAs(
          f.x,
          f.y + 0.35 + bob * (up > 1 ? 1 : 0),
          f.z,
          Q.setFromEuler(E.set(tip, -f.yaw, tip, "YXZ")),
          f.r,
          isBoat ? f.r * 1.25 : f.r,
          f.r
        );
      });
      crisps.done();
      const b = boat!;
      const fast = Math.hypot(b.vx, b.vz);
      const yaw = fast > 2 ? Math.atan2(b.vz, b.vx) : b.yaw;
      crew.position.set(
        b.x + 4.4 * Math.cos(yaw),
        b.y + 1.2 + 0.5 * Math.abs(Math.sin(t * 5)),
        b.z + 4.4 * Math.sin(yaw)
      );
      crew.rotation.y = -yaw;
      straw.visible = m.t >= 0 && m.t < 7.6;
      // Straight up out of the milk and past the top of the picture.
      straw.position.set(STRAW.x, BOWL.deep + 6 + m.strawY, STRAW.z);
      straw.rotation.set(
        -0.12,
        0,
        0.1 + (m.t > 1.8 && m.t < 6 ? 0.012 * Math.sin(t * 34) : 0)
      );
    });
  }

  private cat(): void {
    const { w, o } = this;
    const { cat, kittens } = w.bits;
    const q = cat!;
    const { head, nose } = CAT_AT;
    const small = kittens!.map((k, i) => {
      const m = this.thing(`kitten-${i}`, () =>
        T.kitten(k.r, k.high, T.KITTEN_COATS[i], i % 2 ? 1 : -1, i * 1.7)()
      );
      m.position.set(k.x, 0, k.z);
      return m;
    });
    const big = this.thing("cat", T.bigCat);
    big.position.set(head.x, 0, head.z);
    const eyes = [-1, 1].map((side) => {
      const at = new Group();
      at.position.set(head.x - 27, 13.5, side * 15);
      o.into.add(at);
      const ball = this.thing("cat-eye", T.catEye, at);
      const lash = this.thing("cat-lash", T.catLash, at);
      lash.scale.setScalar(7);
      lash.position.set(-5.4, 2.4, 0);
      return { ball, lash };
    });
    let snuff = 0;
    this.moves.push((dt, t) => {
      kittens!.forEach((k, i) => {
        const hit =
          k.t >= 0 ? Math.exp(-3.4 * k.t) * Math.cos(k.t * 15) * 0.24 : 0;
        const y = 1 - hit + 0.012 * Math.sin(t * 2.2 + i);
        small[i].scale.set(1 + hit * 0.4, y, 1 + hit * 0.4);
      });
      for (const { ball, lash } of eyes) {
        ball.visible = q.lids > 0.06;
        lash.visible = !ball.visible;
        ball.scale.set(8.4, 8.4 * q.lids, 8.4);
        ball.rotation.set(0, q.look, 0.28);
      }
      // She sniffs, and it all goes that way.
      const isSniff = q.mode === "sniff";
      big.rotation.x = isSniff ? 0.008 * Math.sin(t * 40) : 0;
      if (isSniff) snuff += dt * 60;
      while (snuff > 1) {
        snuff -= 1;
        const a = (Math.random() - 0.5) * 2;
        const far = 14 + 30 * Math.random();
        o.specks.add({
          kind: "dust",
          x: nose.x - Math.cos(a) * far,
          y: 3 + 14 * Math.random(),
          z: Math.sin(a) * far,
          vx: Math.cos(a) * 46,
          vz: -Math.sin(a) * 46,
          size: 2.4,
          life: far / 46,
          color: CREAM,
        });
      }
    });
  }

  /** What only the picture knows how to do about what just happened. */
  private react(): void {
    const { told } = this.w;
    const { specks } = this.o;
    for (const e of told) {
      if (e.what === "sneeze")
        for (let i = 0; i < 70; i += 1) {
          const a = (Math.random() - 0.5) * 1.5;
          const v = 70 + 90 * Math.random();
          specks.add({
            kind: i % 3 ? "dust" : "drop",
            x: e.x - 3,
            y: e.y,
            z: e.z,
            vx: -Math.cos(a) * v,
            vy: 8 + 26 * Math.random(),
            vz: Math.sin(a) * v,
            size: i % 3 ? 9 : 2.4,
            life: 0.7 + 0.6 * Math.random(),
            fall: i % 3 ? 0 : 40,
            grow: 1.4,
            color: WHITE,
          });
        }
      if (e.what === "paw" || e.what === "plug" || e.what === "toast")
        for (let i = 0; i < 26; i += 1) {
          const a = (i / 26) * Math.PI * 2;
          specks.add({
            kind: "dust",
            x: e.x + Math.cos(a) * 13,
            y: e.y + 1.5,
            z: e.z + Math.sin(a) * 13,
            vx: Math.cos(a) * 34,
            vy: 4,
            vz: Math.sin(a) * 34,
            size: 6,
            life: 0.8,
            grow: 1.2,
            color: WARM,
          });
        }
    }
    told.length = 0;
  }

  update(dt: number, t: number, s: Session, car: LandCar | null): void {
    if (this.rider && car) {
      if (this.ridden !== car.root) {
        car.root.add(this.rider);
        this.ridden = car.root;
      }
      this.rider.position.y = car.tall - 0.7;
    }
    for (const move of this.moves) move(dt, t, s);
    this.react();
  }

  dispose(): void {
    this.rider?.removeFromParent();
    for (const x of this.bin) x.dispose();
  }
}
