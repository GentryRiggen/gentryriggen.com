import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Object3D,
} from "three";
import { Painter, type At } from "@/components/shipwreck/bath/paint";
import { paceOf, type Drive } from "@/lib/tides-out/drive";
import { PAINTS } from "@/lib/tides-out/garage";
import type { PartId } from "@/lib/tides-out/ids";
import { ease, turnTo } from "@/lib/tides-out/math";
import type { Look } from "@/lib/tides-out/progress";
import { buildDriver, buildTopper, type Model } from "./models";

/** The beach buggy, with every part of the garage to be seen on it. */

const DARK = 0x1a1e22;
const STEEL = 0xcdd5da;
const CREAM = 0xf6ecd4;
const RED = 0xc7271c;

const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
const ball = (w = 20, h = 14) => new SphereGeometry(1, w, h);
const pipe = (points: At[], r: number, seg = 14) =>
  new TubeGeometry(
    new CatmullRomCurve3(points.map((p) => new Vector3(...p))),
    seg,
    r,
    8
  );

/** A skin over ribs along x: [x, middle height, half height, half width, squareness]. */
function hull(ribs: readonly (readonly number[])[]): BufferGeometry {
  const N = 28;
  const p: number[] = [];
  const index: number[] = [];
  ribs.forEach(([x, y, h, w, q], j) => {
    for (let i = 0; i <= N; i += 1) {
      const a = (i / N) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      p.push(
        x,
        y + Math.sign(s) * Math.abs(s) ** q * h,
        Math.sign(c) * Math.abs(c) ** q * w
      );
      if (i === N || j === ribs.length - 1) continue;
      const k = j * (N + 1) + i;
      index.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const TUB = [
  [4.95, 1.62, 0.04, 0.1, 1],
  [4.8, 1.66, 0.4, 1.05, 0.8],
  [4.2, 1.8, 0.68, 1.5, 0.7],
  [3, 2.05, 0.9, 1.72, 0.62],
  [1.5, 2.2, 0.98, 1.95, 0.5],
  [0.8, 1.92, 0.78, 2.1, 0.4],
  [-1.5, 1.92, 0.78, 2.1, 0.4],
  [-2.2, 2.2, 1.05, 1.95, 0.45],
  [-3, 2.25, 0.85, 1.75, 0.5],
  [-3.1, 2.25, 0.02, 0.1, 1],
] as const;

/** Paint laid on the top of a hull, between two sides. */
function stripeOn(
  ribs: readonly (readonly number[])[],
  z0: number,
  z1: number
): BufferGeometry {
  const p: number[] = [];
  const index: number[] = [];
  const N = 4;
  ribs.forEach(([x, y, h, w, q], j) => {
    for (let i = 0; i <= N; i += 1) {
      const z = z0 + ((z1 - z0) * i) / N;
      const up = (1 - (Math.abs(z) / w) ** (2 / q)) ** (q / 2);
      p.push(x + 0.01, y + h * up + 0.025, z);
      if (i === N || j === ribs.length - 1) continue;
      const k = j * (N + 1) + i;
      index.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function bodyGeometry(
  body: number,
  stripe: number,
  level: Readonly<Record<PartId, number>>
): BufferGeometry {
  const p = new Painter();
  // The tub: a drooping nose, open in the middle, cut off short behind.
  p.add(hull(TUB), body);
  // Three stripes over the nose.
  for (const [z, w] of [
    [0, 0.26],
    [-0.52, 0.1],
    [0.52, 0.1],
  ])
    p.add(stripeOn(TUB.slice(1, 5), z - w, z + w), stripe);
  p.add(box(2.4, 0.2, 3.3), DARK, [-0.4, 2.62, 0]);
  // A flag on a whip, so she's seen over the dunes.
  p.add(
    pipe(
      [
        [-3, 2.6, -1.5],
        [-3.3, 5, -1.55],
        [-4.1, 7.6, -1.6],
      ],
      0.05,
      10
    ),
    DARK
  );
  p.add(
    hull([
      [0, 0, 0.62, 0.05, 1],
      [-1.9, -0.25, 0.04, 0.05, 1],
    ]),
    stripe === 0xffffff || stripe === CREAM ? 0xffb52e : stripe,
    [-4, 7.05, -1.6]
  );
  for (const s of [-1, 1]) {
    // Flared arches, a running board between them, and a roundel on the side.
    for (const [x, r, a] of [
      [3.1, 1.8, 0.2],
      [-2.9, 1.9, 0.35],
    ]) {
      p.add(
        new TorusGeometry(r, 0.24, 8, 20, Math.PI - a).rotateZ(a * 0.5),
        body,
        [x, 1.5, s * 2.45],
        [1, 1, 3.4]
      );
      p.add(
        new TorusGeometry(r + 0.1, 0.1, 6, 20, Math.PI - a).rotateZ(a * 0.5),
        stripe,
        [x, 1.5, s * 3.2]
      );
    }
    p.add(box(2.6, 0.22, 0.95), DARK, [0.1, 1.2, s * 2.35]);
    p.add(
      new CylinderGeometry(0.66, 0.66, 0.1, 24),
      CREAM,
      [-0.35, 1.98, s * 2.1],
      [1, 1, 1],
      [Math.PI / 2, 0, 0]
    );
    p.add(box(0.16, 0.78, 0.12), DARK, [-0.35, 1.98, s * 2.13]);
    // Round lamps on stalks, bug-eyed.
    p.add(ball(), STEEL, [4.05, 2.72, s * 1.05], [0.42, 0.44, 0.44]);
    p.add(new CylinderGeometry(0.12, 0.16, 0.6, 8), DARK, [
      3.95,
      2.32,
      s * 1.02,
    ]);
    // Seats.
    p.add(
      box(0.42, 1.5, 1),
      CREAM,
      [-1.5, 3.05, s * 0.76],
      undefined,
      [0, 0, 0.2]
    );
    // The cage.
    p.add(
      pipe(
        [
          [1.4, 2.4, s * 1.5],
          [0.75, 3.7, s * 1.42],
          [0.1, 4.75, s * 1.2],
          [-0.9, 4.95, s * 1.18],
          [-1.9, 4.8, s * 1.18],
          [-2.9, 3.6, s * 1.22],
          [-4, 2.3, s * 1.2],
        ],
        0.14,
        26
      ),
      DARK
    );
    p.add(
      pipe(
        [
          [-2.1, 2.3, s * 1.5],
          [-1.95, 3.6, s * 1.3],
          [-1.85, 4.8, s * 1.16],
        ],
        0.13,
        8
      ),
      DARK
    );
  }
  const bar = (x: number, y: number, z: number, r: number, c: number) =>
    p.add(
      new CylinderGeometry(r, r, z * 2, 10),
      c,
      [x, y, 0],
      [1, 1, 1],
      [Math.PI / 2, 0, 0]
    );
  bar(0.1, 4.75, 1.2, 0.14, DARK);
  bar(-1.9, 4.8, 1.18, 0.14, DARK);
  bar(0.75, 3.7, 1.42, 0.09, DARK);
  bar(5.2, 1.35, 1.7, 0.17, STEEL);
  bar(5.3, 1.95, 1, 0.13, STEEL);
  // A wheel to hold.
  p.add(
    new TorusGeometry(0.5, 0.09, 6, 18),
    DARK,
    [0.75, 3, 0.05],
    [1, 1, 1],
    [0, Math.PI / 2 - 0.4, 0]
  );

  engine(p, level.engine);
  exhausts(p, level.turbo);
  magnet(p, level.magnet);
  // Springs, over each wheel: more coils, and redder.
  if (level.springs > 0)
    for (const x of [3.1, -2.9])
      for (const s of [-1, 1]) {
        const h = 1.1 + 0.22 * level.springs;
        const coil: At[] = [];
        for (let i = 0; i <= 40; i += 1) {
          const a = (i / 40) * Math.PI * 2 * 5;
          coil.push([
            x + Math.cos(a) * 0.36 - 0.5,
            1.6 + (i / 40) * h,
            s * 1.75 + Math.sin(a) * 0.36,
          ]);
        }
        p.add(
          pipe(coil, 0.07 + 0.025 * level.springs, 70),
          [0, 0xffc72e, 0xff9d1e, 0xff5a1f, 0xe8204a][level.springs]
        );
        p.add(new CylinderGeometry(0.13, 0.13, h + 0.4, 8), STEEL, [
          x - 0.5,
          1.6 + h / 2,
          s * 1.75,
        ]);
      }
  return p.geometry();
}

function engine(p: Painter, level: number): void {
  const x = -3.75;
  if (level < 4) {
    p.add(box(1.2 + 0.1 * level, 0.95, 1.2 + 0.16 * level), 0x8d979d, [
      x,
      2.35,
      0,
    ]);
    // Cooling fins down both sides.
    for (const s of [-1, 1])
      for (let i = 0; i < 4 + level; i += 1)
        p.add(box(1 + 0.1 * level, 0.72, 0.09), STEEL, [
          x,
          2.35,
          s * (0.72 + 0.08 * level + i * 0.15),
        ]);
    p.add(
      new CylinderGeometry(0.42, 0.42, 0.22, 18),
      DARK,
      [x - 0.72, 2.75, 0],
      [1, 1, 1],
      [0, 0, Math.PI / 2]
    );
  }
  if (level === 1 || level === 2)
    for (const s of level === 1 ? [0] : [-0.55, 0.55])
      p.add(new CylinderGeometry(0.5, 0.5, 0.42, 18), RED, [x, 3.15, s]);
  if (level === 3)
    // Eight chrome trumpets.
    for (let i = 0; i < 4; i += 1)
      for (const s of [-1, 1])
        p.add(
          new CylinderGeometry(0.24, 0.13, 0.95, 10),
          STEEL,
          [x - 0.55 + i * 0.37, 3.25, s * 0.48],
          [1, 1, 1],
          [s * 0.32, 0, 0]
        );
  if (level === 4) {
    // A rocket, bolted on.
    p.add(
      new CylinderGeometry(0.85, 0.95, 3, 20),
      CREAM,
      [x, 3.05, 0],
      [1, 1, 1],
      [0, 0, Math.PI / 2]
    );
    p.add(ball(), RED, [x + 1.5, 3.05, 0], [1.1, 0.85, 0.85]);
    p.add(
      new CylinderGeometry(0.62, 1.05, 0.8, 20, 1, true),
      DARK,
      [x - 1.8, 3.05, 0],
      [1, 1, 1],
      [0, 0, -Math.PI / 2]
    );
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
      p.add(
        box(1.1, 0.95, 0.12),
        RED,
        [x - 1, 3.05 + Math.sin(a) * 1.2, Math.cos(a) * 1.2],
        [1, 1, 1],
        [-a + Math.PI / 2, 0, 0]
      );
    }
  }
}

function exhausts(p: Painter, level: number): void {
  const at = [[0.75], [0.85], [0.7, 1.15], [0.95], [0.95]][level];
  const r = [0.18, 0.27, 0.25, 0.46, 0.5][level];
  for (const s of [-1, 1])
    for (const z of at) {
      p.add(
        pipe(
          [
            [-3, 1.5, s * z],
            [-4.2, 1.55, s * z],
            [-5.3, 1.95, s * z],
          ],
          r
        ),
        level === 4 ? 0x2f7d4f : level === 3 ? 0x5c6a73 : STEEL
      );
      if (level < 3) continue;
      p.add(
        new TorusGeometry(r, 0.11, 8, 16),
        level === 4 ? 0xffc72e : RED,
        [-5.35, 1.97, s * z],
        [1, 1, 1],
        [0, Math.PI / 2, -0.35]
      );
      if (level < 4) continue;
      // A little dragon round each mouth.
      for (const e of [-1, 1]) {
        p.add(
          ball(8, 6),
          0xffe08a,
          [-5, 2.45, s * z + e * 0.28],
          [0.17, 0.17, 0.17]
        );
        p.add(ball(6, 5), DARK, [-5.1, 2.5, s * z + e * 0.3], [0.1, 0.1, 0.1]);
        p.add(
          new CylinderGeometry(0.01, 0.12, 0.6, 6),
          CREAM,
          [-4.6, 2.65, s * z + e * 0.3],
          [1, 1, 1],
          [0, 0, -0.9]
        );
      }
    }
}

function magnet(p: Painter, level: number): void {
  if (level === 0) return;
  if (level === 4) {
    p.add(ball(24, 18), 0x08090d, [5.6, 2.1, 0], [0.8, 0.8, 0.8]);
    p.add(
      new TorusGeometry(1.15, 0.1, 6, 30),
      0xffb52e,
      [5.6, 2.1, 0],
      [1, 1, 1],
      [Math.PI / 2 - 0.4, 0.2, 0]
    );
    return;
  }
  const r = 0.45 + 0.2 * level;
  p.add(
    new TorusGeometry(r, 0.18 + 0.04 * level, 8, 16, Math.PI),
    RED,
    [5.35, 1.8, 0],
    [1, 1, 1],
    [Math.PI / 2, 0, Math.PI / 2 + Math.PI]
  );
  for (const s of [-1, 1])
    p.add(box(0.5, 0.36 + 0.08 * level, 0.36 + 0.08 * level), STEEL, [
      5.55,
      1.8,
      s * r,
    ]);
}

const wheelSize = (level: number) => ({
  r: 1.45 + 0.13 * level,
  w: 1.1 + 0.17 * level,
});

function wheelGeometry(level: number, stripe: number): BufferGeometry {
  const { r, w } = wheelSize(level);
  const p = new Painter();
  p.add(
    new TorusGeometry(r - 0.5, 0.5, 12, 26),
    0x1b1d1f,
    [0, 0, 0],
    [1, 1, w * 1.35]
  );
  const lugs = 10 + level * 2;
  const tall = 0.12 + 0.07 * level;
  if (level > 0)
    for (let i = 0; i < lugs; i += 1)
      for (const s of [-1, 1]) {
        const a = ((i + (s > 0 ? 0.5 : 0)) / lugs) * Math.PI * 2;
        p.add(
          box(tall * 2, 0.32, w * 0.55),
          0x2a2d30,
          [Math.cos(a) * r, Math.sin(a) * r, s * w * 0.3],
          [1, 1, 1],
          [0, 0, a]
        );
      }
  p.add(
    new CylinderGeometry(0.72, 0.72, w * 1.05, 20),
    level === 4 ? 0xf0b429 : CREAM,
    [0, 0, 0],
    [1, 1, 1],
    [Math.PI / 2, 0, 0]
  );
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    p.add(
      new CylinderGeometry(0.15, 0.15, w * 1.14, 8),
      stripe,
      [Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0],
      [1, 1, 1],
      [Math.PI / 2, 0, 0]
    );
  }
  return p.geometry();
}

const surfboard = (): Model => {
  const p = new Painter();
  const s = ball(26, 10);
  p.add(s, 0xfaf6ea, [0, 0.16, 0], [4.1, 0.16, 0.95]);
  p.add(ball(26, 10), 0x12a5a0, [0, 0.2, 0], [3.9, 0.17, 0.24]);
  p.add(box(0.7, 0.8, 0.09), 0xf2571a, [-3.3, 0.65, 0], undefined, [0, 0, 0.3]);
  return { body: p.geometry() };
};

/** Puts a thing on the ground the way it goes: yaw, then the slope. */
const UP = new Vector3(0, 1, 0);
const F = new Vector3();
const R = new Vector3();
const U = new Vector3();
const Q = new Quaternion();
const Q2 = new Quaternion();
const X = new Vector3(1, 0, 0);
const Z = new Vector3(0, 0, 1);

/** How anything on wheels sits: its slope eased in, its trick on top. */
export class Pose {
  private readonly tilt = new Quaternion();
  private lastYaw = 0;
  lean = 0;
  /** How hard she is turning. */
  rate = 0;

  set(
    o: Object3D,
    d: Drive,
    ground: (x: number, z: number, y: number) => number,
    dt: number
  ): void {
    // The lie of the land under the wheels.
    if (d.isAir) U.copy(UP);
    else {
      const c = Math.cos(d.yaw);
      const s = Math.sin(d.yaw);
      const a = ground(d.x + c * 3, d.z + s * 3, d.y + 2);
      const b = ground(d.x - c * 3, d.z - s * 3, d.y + 1);
      const l = ground(d.x - s * 2.5, d.z + c * 2.5, d.y + 1);
      const r = ground(d.x + s * 2.5, d.z - c * 2.5, d.y + 1);
      F.set(c * 6, a - b, s * 6);
      R.set(-s * 5, l - r, c * 5);
      U.crossVectors(R, F).normalize();
      if (U.y < 0.5) U.copy(UP);
    }
    Q.setFromUnitVectors(UP, U);
    this.tilt.slerp(Q, ease(d.isAir ? 2.5 : 14, dt));
    Q.setFromAxisAngle(UP, -d.yaw);
    o.quaternion.copy(this.tilt).multiply(Q);
    if (d.isAir && d.turn === 0) {
      // Nose up as she goes, down as she comes.
      Q.setFromAxisAngle(Z, Math.max(-0.45, Math.min(0.4, d.vy * 0.011)));
      o.quaternion.multiply(Q);
    }
    this.rate +=
      (turnTo(this.lastYaw, d.yaw) / Math.max(dt, 0.008) - this.rate) *
      ease(14, dt);
    this.lastYaw = d.yaw;
    const pace = paceOf(d);
    this.lean +=
      (Math.max(-3, Math.min(3, this.rate)) * Math.min(1, pace / 50) * 0.075 -
        this.lean) *
      ease(7, dt);
    Q2.setFromAxisAngle(X, this.lean);
    o.quaternion.multiply(Q2);
    if (d.turn !== 0) {
      Q.setFromAxisAngle(d.trick === "roll" ? X : Z, d.turn);
      o.quaternion.multiply(Q);
      // Round her own middle, not round her wheels.
      F.set(0, 2.2, 0).applyQuaternion(o.quaternion);
      o.position.set(d.x - F.x, d.y + 2.2 - F.y, d.z - F.z);
    } else o.position.set(d.x, d.y, d.z);
  }
}

export class Buggy {
  readonly root = new Group();
  private readonly car = new Group();
  private readonly pose = new Pose();
  private readonly shine = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.3,
    metalness: 0.08,
    envMapIntensity: 1.25,
  });
  private readonly rubber = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.7,
  });
  private readonly lit = new MeshBasicMaterial({ vertexColors: true });
  private readonly lampM = new MeshBasicMaterial({ color: 0xfff2c2 });
  private readonly fireM = new MeshBasicMaterial({
    color: 0x86e4ff,
    transparent: true,
    opacity: 0.85,
  });
  private readonly fireG = new CylinderGeometry(0.42, 0.02, 3.4, 12).translate(
    0,
    -1.7,
    0
  );
  private readonly lampG = new SphereGeometry(0.34, 14, 10);
  private bin: BufferGeometry[] = [];
  private wheels: { turn: Group; mesh: Mesh }[] = [];
  private driver = new Group();
  private shell = new Group();
  private shellUp = 0;
  private fires: Mesh[] = [];
  private key = "";
  private spin = 0;
  private steer = 0;
  private bob = 0;
  private bobV = 0;
  private radius = 1.45;

  constructor() {
    this.root.add(this.car);
  }

  /** Made again only when something about her has changed. */
  dress(look: Look, level: Readonly<Record<PartId, number>>): void {
    const key = JSON.stringify([look, level]);
    if (key === this.key) return;
    this.key = key;
    this.car.clear();
    for (const g of this.bin) g.dispose();
    this.bin = [];
    this.wheels = [];
    this.fires = [];
    const solid = (g: BufferGeometry, m: MeshStandardMaterial) => {
      this.bin.push(g);
      const mesh = new Mesh(g, m);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    };
    const put = (m: Model, into: Object3D) => {
      into.add(solid(m.body, this.shine));
      if (m.glow) {
        this.bin.push(m.glow);
        into.add(new Mesh(m.glow, this.lit));
      }
    };
    const { body, stripe } = PAINTS[look.paint];
    const { r, w } = wheelSize(level.tyres);
    this.radius = r;
    const shell = new Group();
    this.shell = shell;
    this.shellUp = (r - 1.45) * 0.8 + 0.14 * level.springs;
    shell.add(solid(bodyGeometry(body, stripe, level), this.shine));
    this.car.add(shell);
    const tyre = wheelGeometry(level.tyres, stripe);
    for (const [x, z] of [
      [3.1, 2.35],
      [3.1, -2.35],
      [-2.9, 2.4],
      [-2.9, -2.4],
    ]) {
      const turn = new Group();
      turn.position.set(x, r, z + Math.sign(z) * (w - 1.1) * 0.4);
      const mesh = solid(tyre, this.rubber);
      turn.add(mesh);
      this.car.add(turn);
      this.wheels.push({ turn, mesh });
    }
    this.driver = new Group();
    this.driver.position.set(-0.55, 2.5, 0);
    put(buildDriver[look.driver](), this.driver);
    shell.add(this.driver);
    if (look.topper !== "none") {
      const top = new Group();
      top.position.set(-0.9, 5.05, 0);
      put(
        look.topper === "surfboard" ? surfboard() : buildTopper[look.topper](),
        top
      );
      shell.add(top);
    }
    for (const z of [-1.05, 1.05]) {
      const lamp = new Mesh(this.lampG, this.lampM);
      lamp.position.set(4.24, 2.72, z);
      shell.add(lamp);
    }
    for (const z of [-0.95, 0.95]) {
      const fire = new Mesh(this.fireG, this.fireM);
      fire.position.set(-5.35, 1.95, z);
      fire.rotation.z = -Math.PI / 2 + 0.3;
      const k = 0.8 + 0.22 * level.turbo;
      fire.scale.setScalar(k);
      fire.visible = false;
      shell.add(fire);
      this.fires.push(fire);
    }
    if (level.engine === 4) {
      const fire = new Mesh(this.fireG, this.fireM);
      fire.position.set(-5.9, 3.05, 0);
      fire.rotation.z = -Math.PI / 2;
      fire.scale.set(1.9, 1.5, 1.9);
      fire.visible = false;
      shell.add(fire);
      this.fires.push(fire);
    }
  }

  update(
    d: Drive,
    ground: (x: number, z: number, y: number) => number,
    dt: number
  ): void {
    const pace = paceOf(d);
    this.pose.set(this.root, d, ground, dt);
    const ahead = d.vx * Math.cos(d.yaw) + d.vz * Math.sin(d.yaw);
    this.spin -= (d.isAir ? 1.2 : 1) * (ahead / this.radius) * dt;
    this.steer +=
      (Math.max(-0.5, Math.min(0.5, this.pose.rate * 0.3)) - this.steer) *
      ease(10, dt);
    this.wheels.forEach((w, i) => {
      w.turn.rotation.y = i < 2 ? -this.steer : 0;
      w.mesh.rotation.z = this.spin;
      // They hang when she is up.
      const hang = d.isAir ? -0.35 : 0;
      w.turn.position.y +=
        (this.radius + hang - w.turn.position.y) * ease(18, dt);
    });
    // She sinks on her springs, and comes back.
    this.bobV += (-190 * this.bob - 13 * this.bobV) * dt;
    this.bob = Math.max(-0.75, Math.min(0.5, this.bob + this.bobV * dt));
    this.shell.position.y = this.shellUp + this.bob;
    this.driver.rotation.set(this.pose.lean * 2.2, -this.steer * 0.8, 0);
    this.driver.position.y =
      2.5 +
      (d.isAir
        ? 0.25
        : 0.1 * Math.abs(Math.sin(d.t * 14)) * Math.min(1, pace / 30));
    for (const f of this.fires) {
      f.visible = d.isTurbo || d.push > 0 || (d.turnV !== 0 && d.isAir);
      f.scale.y = (0.8 + 0.5 * Math.random()) * Math.abs(f.scale.x);
    }
  }

  /** Down she came. */
  thump(hard: number): void {
    this.bobV -= 6 + 14 * hard;
  }

  dispose(): void {
    for (const g of this.bin) g.dispose();
    for (const x of [
      this.shine,
      this.rubber,
      this.lit,
      this.lampM,
      this.fireM,
      this.fireG,
      this.lampG,
    ])
      x.dispose();
  }
}
