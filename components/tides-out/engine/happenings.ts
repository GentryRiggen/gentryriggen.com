import {
  Color,
  CylinderGeometry,
  Group,
  Matrix4,
  Mesh,
  Quaternion,
  SphereGeometry,
  Vector3,
  type InstancedMesh,
} from "three";
import type { ToyId } from "@/lib/tides-out/cars";
import type { Drive } from "@/lib/tides-out/drive";
import type { Actor, HappenEvent, LookId } from "@/lib/tides-out/happen";
import type { Play } from "@/lib/tides-out/openplay";
import { TOYS } from "@/lib/tides-out/toys";
import type { CarView } from "./car";
import { Shoal } from "./crowd";
import type { Specks } from "./fx";
import {
  ball,
  beam,
  blob,
  drum,
  hoop,
  lathe,
  limb,
  Sculpt,
  type Model,
} from "./models/kit";
import type { Stock } from "./stock";
import { buildToy } from "./toys";
import { mould, soft } from "./toys/bits";

/** Whoever is in whatever is happening; nothing at all while nothing is. */
export class Happenings {
  readonly group = new Group();
  private readonly shoals = new Map<string, Shoal>();
  private readonly rope: Mesh;
  private wheel: InstancedMesh | null = null;
  private readonly bin: { dispose(): void }[] = [];
  private spark = 0;
  /** Which of her wheels is gone, or -1. */
  lost = -1;

  constructor(
    private readonly stock: Stock,
    private readonly specks: Specks,
    private readonly car: CarView
  ) {
    const g = new CylinderGeometry(0.13, 0.13, 1, 5).translate(0, 0.5, 0);
    this.bin.push(g);
    const m = stock.get("happen-rope", () => {
      const s = new Sculpt();
      s.add(g.clone(), 0xfff3dc);
      return { body: s.bare() };
    });
    this.rope = new Mesh(m.body, stock.satin);
    this.rope.visible = false;
    this.rope.frustumCulled = false;
    this.group.add(this.rope);
  }

  private shoal(key: string, make: () => Model, most: number): Shoal {
    let s = this.shoals.get(key);
    if (!s) {
      s = new Shoal(
        this.stock.get(key, make).body,
        this.stock.satin,
        most
      ).into(this.group);
      this.shoals.set(key, s);
    }
    return s;
  }

  update(dt: number, play: Play | null, d: Drive): void {
    const h = play?.happen ?? null;
    for (const s of this.shoals.values()) s.start();
    this.rope.visible = false;
    if (this.wheel) this.wheel.visible = false;
    this.lost = h?.id === "thief" && h.n.lost ? 0 : -1;
    if (h) {
      for (const a of h.cast) this.draw(a, h.t);
      this.extras(h.id, h.n, h.cast, dt, d);
    }
    for (const s of this.shoals.values()) s.done();
  }

  private draw(a: Actor, t: number): void {
    if (a.size < 0.02) return;
    if (a.look === "wheel") {
      this.drawWheel(a);
      return;
    }
    const isToy = a.look in TOYS;
    const key = isToy ? `toy-${a.look}` : `happen-${a.look}`;
    const make = isToy
      ? buildToy[a.look as ToyId]
      : OWN[a.look as Exclude<LookId, ToyId | "wheel">];
    // Two rows of ducks may be the same duck.
    const s = this.shoal(key, make, 12);
    const mid = isToy ? (TOYS[a.look as ToyId].high / 2) * a.size : 0;
    let { x, y, z } = a;
    const { yaw } = a;
    if (a.isOnCar) {
      const { root, tall } = this.car;
      AT.set(-0.4, tall - 0.35, 0);
      root.localToWorld(AT);
      ({ x, y, z } = AT);
      E.copy(root.quaternion);
      UP.set(0, 1, 0).applyQuaternion(E);
      ROLL.setFromAxisAngle(ALONG, a.roll);
      E.multiply(ROLL);
      const k = a.size * Math.max(0.75, this.car.size ** 0.7);
      s.putQ(x + UP.x * mid, y + UP.y * mid, z + UP.z * mid, QA.set4(E), k);
      return;
    }
    const legs = a.legs > 0 && !isBooted(a.look);
    const lift = legs ? 1.7 * a.size : 0;
    s.put(x, y + mid + lift, z, yaw, a.size, a.pitch, a.roll);
    if (!legs) return;
    // Little legs, going like anything.
    const leg = this.shoal("happen-leg", OWN_LEG, 40);
    const [long, wide] =
      a.look in TOYS
        ? [TOYS[a.look as ToyId].long, TOYS[a.look as ToyId].wide]
        : [3, 3];
    const four = a.look === "sofa";
    const c = Math.cos(yaw);
    const n = Math.sin(yaw);
    for (const side of [-1, 1])
      for (const on of four ? [-1, 1] : [0]) {
        const u = on * long * 0.32 * a.size;
        const v = side * wide * (four ? 0.38 : 0.2) * a.size;
        const swing =
          Math.sin(
            t * (12 + 7 * a.legs) + a.n * 1.7 + (side * on || side) * 1.57
          ) *
          0.95 *
          a.legs;
        leg.put(
          x + c * u - n * v,
          y + lift + 0.5 * a.size,
          z + n * u + c * v,
          yaw,
          a.size * (a.look === "dino" ? 1.2 : 1),
          swing + a.pitch
        );
      }
  }

  /** Hers, whichever she has on. */
  private drawWheel(a: Actor): void {
    const own = this.car.tyres;
    if (!own) return;
    if (this.wheel?.geometry !== own.geometry) {
      if (this.wheel) {
        this.group.remove(this.wheel);
        this.wheel.dispose();
      }
      this.wheel = own.clone() as InstancedMesh;
      this.wheel.count = 1;
      this.wheel.frustumCulled = false;
      this.group.add(this.wheel);
    }
    this.wheel.visible = true;
    const w = this.car.wheelsAt[0];
    const r = w.r * this.car.size * a.size;
    // Flat over his head, or rolling home.
    E.setFromAxisAngle(HIGH, -a.yaw);
    ROLL.setFromAxisAngle(ALONG, a.roll);
    E.multiply(ROLL);
    ROLL.setFromAxisAngle(OUT, a.pitch);
    E.multiply(ROLL);
    AT.set(a.x, a.y + (a.roll ? w.w * 0.5 : r), a.z);
    UP.set(r, r, w.w * this.car.size * a.size);
    this.wheel.setMatrixAt(0, M4.compose(AT, E, UP));
    this.wheel.instanceMatrix.needsUpdate = true;
  }

  private extras(
    id: string,
    n: Record<string, number>,
    cast: readonly Actor[],
    dt: number,
    d: Drive
  ): void {
    const { specks } = this;
    this.spark -= dt;
    const isDue = this.spark <= 0;
    if (id === "thief" && n.lost && !d.isAir && isDue) {
      // Her corner drags along the bottom.
      this.spark = 0.03;
      const w = this.car.wheelsAt[0];
      if (!w || Math.hypot(d.vx, d.vz) < 8) return;
      this.car.root.localToWorld(AT.set(w.x, 0.2, w.z));
      specks.add({
        kind: "star",
        x: AT.x,
        y: AT.y + 0.3,
        z: AT.z,
        vx: -d.vx * 0.15 + 16 * (Math.random() - 0.5),
        vy: 8 + 12 * Math.random(),
        vz: -d.vz * 0.15 + 16 * (Math.random() - 0.5),
        size: 2,
        life: 0.4,
        fall: 40,
        color: SPARK,
      });
    } else if (id === "cloud" && n.rain && isDue) {
      this.spark = 0.018;
      const [c] = cast;
      const a = Math.random() * 6.3;
      const r = 4.4 * Math.sqrt(Math.random()) * c.size;
      specks.add({
        kind: "drop",
        x: c.x + Math.cos(a) * r,
        y: c.y - 1,
        z: c.z + Math.sin(a) * r,
        vx: d.vx,
        vy: -32 - (n.cross > 0 ? 20 : 0),
        vz: d.vz,
        size: 0.95,
        life: 0.42,
        color: RAIN,
      });
    } else if (id === "sofa" && isDue) {
      const [q] = cast;
      if (n.asleep) {
        this.spark = 0.5;
        specks.add({
          kind: "bubble",
          x: q.x,
          y: q.y + 6,
          z: q.z,
          vy: 5,
          vx: 1.5,
          size: 1.6,
          life: 1.4,
          grow: 0.8,
          color: WHITE,
        });
      } else if (q.legs === 1) {
        this.spark = 0.08;
        this.puff(q, 2.6);
      }
    } else if (id === "sneeze" && cast[0].size > 0) {
      const [m] = cast;
      const isUp = m.vx === 0;
      if (isUp && isDue && (n.t ?? 0) < 1.3) {
        this.spark = 0.05;
        n.t = (n.t ?? 0) + 0.05;
        this.puff(m, 7, 13);
      }
    } else if (id === "skier") {
      const [board] = cast;
      if (isDue && Math.hypot(board.vx, board.vz) > 9) {
        this.spark = 0.03;
        if (board.y - (n.floor ?? 0) < 1) this.puff(board, 3, 2);
      }
      if (n.rope) this.tie(cast[1]);
    } else if (id === "bus" && isDue) {
      this.spark = 0.09;
      const [b] = cast;
      if (b.size > 0.9)
        specks.add({
          kind: "blob",
          x: b.x - Math.cos(b.yaw) * 10.5,
          y: b.y + 1.5,
          z: b.z - Math.sin(b.yaw) * 10.5,
          vy: 3,
          size: 1.6,
          life: 0.8,
          grow: 1.4,
          color: WHITE,
        });
    }
  }

  private puff(a: Actor, size: number, wide = 1.5): void {
    this.specks.add({
      kind: "dust",
      x: a.x + (Math.random() - 0.5) * wide * 2,
      y: a.y + (a.look === "whale" ? 16 : 0.6),
      z: a.z + (Math.random() - 0.5) * wide * 2,
      vy: 5,
      size,
      life: 0.8,
      grow: 1.2,
      color: DUST,
    });
  }

  /** From her bumper to his hands. */
  private tie(g: Actor): void {
    const { root } = this.car;
    AT.set(-4.6, 1.8, 0);
    root.localToWorld(AT);
    UP.set(
      g.x + Math.cos(g.yaw) * 1.6 - AT.x,
      g.y + 2.6 - AT.y,
      g.z + Math.sin(g.yaw) * 1.6 - AT.z
    );
    const long = UP.length();
    this.rope.position.copy(AT);
    this.rope.quaternion.setFromUnitVectors(HIGH, UP.divideScalar(long));
    this.rope.scale.set(1, long, 1);
    this.rope.visible = true;
  }

  /** What it says bursts out as well. */
  show(e: HappenEvent): number {
    const { specks } = this;
    const at = { x: e.x, y: e.y + 3, z: e.z };
    switch (e.what) {
      case "choo":
        for (const color of [WHITE, SLIME])
          specks.burst(
            40,
            {
              kind: "drop",
              ...at,
              y: at.y + 8,
              size: 2.6,
              life: 1.3,
              fall: 34,
              color,
            },
            64,
            34
          );
        return 1;
      case "rumble":
        return 0.5;
      case "flump":
      case "bounce":
      case "sit":
      case "boot":
      case "caught":
      case "back":
        specks.burst(
          14,
          { kind: "star", ...at, size: 3.4, life: 0.6, fall: 18, color: SPARK },
          20,
          16
        );
        return 0.4;
      case "eek":
      case "steal":
        specks.burst(
          8,
          {
            kind: "star",
            ...at,
            y: at.y + 5,
            size: 2.6,
            life: 0.5,
            color: WHITE,
          },
          10,
          8
        );
        return 0;
      case "pardon":
        specks.burst(
          7,
          {
            kind: "heart",
            ...at,
            y: at.y + 12,
            size: 3,
            life: 1.4,
            fall: -3,
            color: PINK,
          },
          7,
          7
        );
        return 0;
      default:
        return e.id === "duck" && e.what === "quack" ? 0.35 : 0;
    }
  }

  dispose(): void {
    for (const s of this.shoals.values()) s.mesh.dispose();
    this.wheel?.dispose();
    for (const x of this.bin) x.dispose();
  }
}
const WHITE = new Color(0xffffff);
const SPARK = new Color(0xffd05a);
const RAIN = new Color(0xa9d8ff);
const SLIME = new Color(0xb6f08a);
const PINK = new Color(0xff8fb4);
const DUST = new Color(0xe8d2b0);
const HIGH = new Vector3(0, 1, 0);
const ALONG = new Vector3(1, 0, 0);
const OUT = new Vector3(0, 0, 1);
const AT = new Vector3();
const UP = new Vector3();
const E = new Quaternion();
const ROLL = new Quaternion();

/** These have feet of their own. */
const isBooted = (look: LookId) => look === "gnome";

const own =
  (build: (s: Sculpt) => void, cell = 0.7) =>
  (): Model => {
    const s = new Sculpt();
    s.within([0, 60, 0], [0, 0, 0], () => build(s));
    const body = s.done({ cell, grain: 0.06, shade: [0.45, 0.4, 0.45] });
    body.translate(0, -60, 0);
    body.computeBoundingSphere();
    return { body };
  };
/** From the hip down: a sock, and a boot far too big. */
const OWN_LEG = own((s) => {
  s.add(drum(0.26, 0.3, 1.6, 8), 0xf0a67c, [0, -0.8, 0]);
  s.add(drum(0.36, 0.33, 0.55, 8), 0xffffff, [0, -1.3, 0]);
  s.add(
    mould(ball(9, 6), (v) =>
      v.set(v.x * 0.95, Math.max(-0.45, v.y) * 0.62, v.z * 0.5)
    ),
    0xd7263d,
    [0.36, -1.85, 0]
  );
});

const OWN: Readonly<Record<Exclude<LookId, ToyId | "wheel">, () => Model>> = {
  // Only its head: the rest is under the sand.
  whale: own((s) => {
    const [BLUE, PALE, INK] = [0x3f7fb8, 0xdcebf2, 0x14202b];
    s.add(
      mould(ball(26, 18), (v) => {
        // Flat on top, and a chin like a bath.
        const low = Math.max(0, -v.y);
        v.set(
          v.x * (11 + 2.4 * low),
          v.y * (v.y > 0 ? 10.5 : 15),
          v.z * (10.5 + 1.2 * low)
        );
      }),
      (c, _x, y, z, nx) => {
        c.set(y < 0.5 && nx > -0.15 ? PALE : BLUE);
        // The grooves in its chin.
        if (y < 0.5 && nx > -0.15 && Math.abs(((z + 40) % 2.4) - 1.2) < 0.28)
          c.set(0xb4cdd9);
      },
      [0, 8, 0]
    );
    // A mouth: a long, worried line.
    s.add(
      limb(
        [
          [4.5, 6.6, -10.1],
          [10.2, 8.1, -5.6],
          [11.6, 8.6, 0],
          [10.2, 8.1, 5.6],
          [4.5, 6.6, 10.1],
        ],
        0.42,
        26,
        6
      ),
      INK
    );
    for (const z of [-1, 1]) {
      s.add(ball(14, 10), 0xffffff, [7.3, 12.6, z * 5.7], [2, 2.4, 2.1]);
      s.add(ball(10, 8), INK, [9.1, 12.4, z * 5.5], [0.75, 1.25, 1.05]);
      s.add(ball(6, 5), 0xffffff, [9.8, 13, z * 5.1], 0.34);
      // Eyebrows, going up in the middle.
      s.add(beam(0.9, 0.75, 4.2), 0x24537d, [8.3, 15.7, z * 5.4], 1, [
        z * 0.42,
        0,
        0,
      ]);
      // Its nose, pink with the cold it has.
      s.add(ball(8, 6), 0xf08a9c, [11.6, 11, z * 1.05], [0.9, 0.8, 1.1]);
      s.add(ball(6, 5), 0x7c2c3f, [12.35, 10.9, z * 1.05], [0.3, 0.4, 0.5]);
      s.add(
        mould(ball(12, 6), (v) => v.set(v.x * 3, v.y * 0.7, v.z * 6)),
        BLUE,
        [-1.5, 4, z * 13],
        1,
        [z * 0.5, z * 0.4, 0]
      );
    }
    s.add(hoop(1.3, 0.5, 14, 6).rotateX(Math.PI / 2), 0x24537d, [-3, 18.1, 0]);
  }, 1.6),
  chute: own((s) => {
    const n = 16;
    s.add(
      mould(ball(n * 2, 12), (v) => {
        // A dome, scalloped round the rim.
        const a = Math.atan2(v.z, v.x);
        const rim = Math.abs(Math.sin((a * n) / 4));
        v.set(
          v.x * 8.2,
          v.y > 0 ? v.y * 5.4 : -0.2 + 0.7 * rim * (1 + v.y),
          v.z * 8.2
        );
      }),
      (c, x, _y, z) => {
        const k = Math.floor((Math.atan2(z, x) / (Math.PI * 2) + 1) * 8) % 2;
        c.set(k ? 0xf2571a : 0xfff3dc);
      },
      [0, 7.5, 0]
    );
    for (let i = 0; i < 8; i += 1) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      s.strut(
        [Math.cos(a) * 7.9, 7.6, Math.sin(a) * 7.9],
        [Math.cos(a) * 0.8, -1.5, Math.sin(a) * 0.8],
        0.16,
        0.16,
        0xfff3dc
      );
    }
  }),
  // Small, and cross about it.
  cloud: own((s) => {
    const puffs = [
      [0, 0, 0, 3],
      [3, -0.3, 0.6, 2.2],
      [-3, -0.2, -0.4, 2.3],
      [1.2, 1.2, -1.4, 2.3],
      [-1.3, 1.4, 0.8, 2.5],
      [0.8, -0.2, 2.2, 1.9],
      [-1, -0.4, -2.3, 1.9],
    ];
    for (const [x, y, z, r] of puffs)
      s.add(
        blob(x + z * 3 + 9, 3, 0.12),
        (c, _x, q) => c.set(q < -r * 0.35 ? 0x7f92a8 : 0xe6eef5),
        [x, y, z],
        r
      );
    // Its face is at the back, where the camera is.
    for (const z of [-1, 1]) {
      s.add(ball(8, 6), 0x27313c, [-4.95, 0.6, z * 0.95], [0.25, 0.5, 0.3]);
      s.add(beam(0.3, 0.28, 1.25), 0x27313c, [-4.85, 1.45, z * 1], 1, [
        z * 0.55,
        0,
        0,
      ]);
    }
    s.add(
      limb(
        [
          [-5, -0.75, -0.75],
          [-5.25, -0.35, 0],
          [-5, -0.75, 0.75],
        ],
        0.15,
        8,
        5
      ),
      0x27313c
    );
  }),
  bus: own((s) => {
    const [RED, CREAM, GLASS] = [0xd7263d, 0xfff3dc, 0x1d3a4a];
    const box = (l: number, h: number, w: number) => soft(l, h, w, 0.7);
    s.add(box(20, 6.2, 8.4), RED, [0, 4.6, 0]);
    s.add(box(20, 1, 8.7), CREAM, [0, 7.7, 0]);
    s.add(box(20, 6, 8.4), RED, [0, 11, 0]);
    s.add(box(19.2, 0.9, 7.8), CREAM, [0, 14.2, 0]);
    for (const z of [-1, 1])
      for (const y of [5.7, 11.2])
        for (let i = 0; i < 5; i += 1)
          s.add(soft(2.8, 2.7, 0.3, 0.12), GLASS, [-7.2 + i * 3.6, y, z * 4.2]);
    for (const y of [5.6, 11.2]) {
      s.add(soft(0.3, 3, 6.4, 0.12), GLASS, [10, y, 0]);
      s.add(soft(0.3, 2.8, 5.6, 0.12), GLASS, [-10, y, 0]);
    }
    s.add(soft(0.4, 1.3, 5, 0.12), 0x16181c, [10.1, 8.4, 0]);
    // Where it is going: a gnome's hat.
    s.add(
      lathe(
        [
          [0, 0],
          [0.6, 0],
          [0, 1.1],
        ],
        8
      ),
      0xffd23a,
      [10.4, 7.95, 0],
      [0.4, 1, 1]
    );
    for (const x of [-6.2, 6.2])
      for (const z of [-1, 1]) {
        s.add(drum(1.9, 1.9, 1.3, 16).rotateX(Math.PI / 2), 0x1b1d1f, [
          x,
          1.9,
          z * 3.7,
        ]);
        s.add(drum(0.9, 0.9, 1.5, 12).rotateX(Math.PI / 2), CREAM, [
          x,
          1.9,
          z * 3.7,
        ]);
      }
    for (const z of [-2.8, 2.8])
      s.add(ball(10, 7), 0xfff2c2, [10, 3.2, z], [0.4, 0.8, 0.8]);
  }, 1.2),
  stop: own((s) => {
    s.add(drum(0.32, 0.28, 10, 8), 0x3c4650, [0, 5, 0]);
    s.add(drum(1.1, 0.9, 0.6, 10), 0x3c4650, [0, 0.3, 0]);
    s.within([0, 10.6, 0], [0, 0, 0], () => {
      s.add(drum(2.2, 2.2, 0.5, 22).rotateZ(Math.PI / 2), 0xd7263d);
      s.add(drum(1.7, 1.7, 0.6, 22).rotateZ(Math.PI / 2), 0xfff3dc);
      // A bus, both sides.
      for (const x of [-0.33, 0.33]) {
        s.add(soft(0.12, 1.1, 2, 0.05), 0x1d3a4a, [x, 0.12, 0]);
        for (const z of [-0.55, 0.55])
          s.add(ball(8, 6), 0x1d3a4a, [x, -0.55, z], [0.1, 0.3, 0.3]);
      }
    });
  }),
  football: own((s) => {
    const spots = [
      [0, 1, 0],
      [0, -1, 0],
      ...Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2;
        return [Math.cos(a) * 0.89, 0.45, Math.sin(a) * 0.89];
      }),
      ...Array.from({ length: 5 }, (_, i) => {
        const a = ((i + 0.5) / 5) * Math.PI * 2;
        return [Math.cos(a) * 0.89, -0.45, Math.sin(a) * 0.89];
      }),
    ];
    s.add(
      new SphereGeometry(2.3, 40, 28),
      (c, x, y, z) => {
        const l = Math.hypot(x, y, z);
        const near = spots.some(
          ([a, b, d]) => (x * a + y * b + z * d) / l > 0.93
        );
        c.set(near ? 0x16181c : 0xffffff);
      },
      [0, 2.3, 0]
    );
  }),
  board: own((s) => {
    s.add(
      mould(ball(18, 8), (v) =>
        v.set(
          v.x * 4.6,
          v.y * 0.32 + 0.5 * Math.max(0, v.x - 0.6) * 2,
          v.z * 1.5
        )
      ),
      (c, _x, _y, z) => c.set(Math.abs(z) < 0.35 ? 0xfff3dc : 0x12a5a0),
      [0, 0.4, 0]
    );
  }),
  paddle: own((s) => {
    // Held up high, in his right hand.
    s.within([1.1, 0, 2.1], [0, 0, 0], () => {
      s.add(drum(0.2, 0.2, 8.4, 8), 0xfff3dc, [0, 5.4, 0]);
      s.within([0, 10.4, 0], [0, 0, 0], () => {
        s.add(
          drum(2.5, 2.5, 0.45, 8)
            .rotateX(Math.PI / 8)
            .rotateZ(Math.PI / 2),
          0xffffff
        );
        s.add(drum(2.2, 2.2, 0.6, 8).rotateZ(Math.PI / 2), 0xd7263d);
        // A hand: stop.
        for (const x of [-0.36, 0.36]) {
          s.add(ball(9, 7), 0xffffff, [x, -0.45, 0], [0.12, 0.75, 0.75]);
          for (let i = 0; i < 4; i += 1)
            s.add(
              ball(6, 5),
              0xffffff,
              [x, 0.55, -0.55 + i * 0.37],
              [0.1, 0.75, 0.17]
            );
          s.add(ball(6, 5), 0xffffff, [x, -0.3, 0.9], [0.1, 0.2, 0.45]);
        }
      });
    });
  }),
};
const M4 = new Matrix4();
/** A quaternion as `Shoal.putQ` likes it, with none made. */
const QA = Object.assign([0, 0, 0, 1], {
  set4(this: number[], q: Quaternion): number[] {
    [this[0], this[1], this[2], this[3]] = [q.x, q.y, q.z, q.w];
    return this;
  },
});
