import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Matrix3,
  Matrix4,
  Mesh,
  Sphere,
  Vector3,
  type Group,
  type Material,
} from "three";
import { sharing, thinned } from "../../../rooms/real/thin";

/**
 * Bones, bone by bone: eighty of them, of sixteen sorts, each as Blender made
 * it (scripts/tattletale-rooms/museum/bones.py) with the joint that it hangs
 * from at 0. They are all in one mesh, whose points are moved here: then he is
 * one thing to draw, and one for each lamp to throw a shadow of.
 */
export const SORTS = [
  "hips",
  "back",
  "rib",
  "belly",
  "blade",
  "arm",
  "hand",
  "neck",
  "skull",
  "jaw",
  "tail",
  "tip",
  "thigh",
  "shin",
  "ankle",
  "toes",
] as const;
type Sort = (typeof SORTS)[number];

const BACK = 11;
const NECK = 7;
const TAIL = 22;
const THIGH = 0.6;
const SHIN = 0.62;
const FOOT = 0.352;
const JAW = [0, -0.095, 0.07] as const;
/** The ball of his foot is so far over the ground, and his toes reach it. */
export const BALL = 0.05;

const RIB_DEEP = [0, 0.66, 0.8, 0.9, 0.97, 1, 1, 0.97, 0.9, 0.76, 0.55];
const RIB_WIDE = [0, 0.78, 0.9, 0.98, 1.02, 1.03, 1, 0.95, 0.86, 0.74, 0.6];
/** His neck with his head up, and with his nose on the ground. */
const UP = [-20, -17, -13, -6, 4, 12, 16];
const DOWN = [6, 9, 10, 9, 7, 4, 2];

const RAD = Math.PI / 180;
/** As fine as his shadow is, in metres. */
const ROUGH = 0.042;

export interface Foot {
  x: number;
  y: number;
  z: number;
  turn: number;
  /** Heel up, toes hanging: 0 to 1. */
  lift: number;
}

/** How he stands. Angles in radians, all of it in metres of his own size. */
export interface Stance {
  /** His hips, and which way his body goes. */
  x: number;
  z: number;
  yaw: number;
  high: number;
  /** Nose down is more. */
  pitch: number;
  roll: number;
  /** All of his back, and all of his neck, to his left. */
  bend: number;
  neck: number;
  /** His head, in the world's own directions, and its tilt to one side. */
  head: number;
  nod: number;
  tilt: number;
  /** How far down his neck goes: 0 up, 1 to the ground. */
  down: number;
  jaw: number;
  /** His tail: all of it to one side, up, and a wave along it. */
  tail: number;
  tailUp: number;
  wag: number;
  wagAt: number;
  /** His small arms. */
  arms: number;
  feet: readonly [Foot, Foot];
}

interface Bit {
  sort: Sort;
  /** Where its points begin, and how many. */
  from: number;
  count: number;
}

/** How many there are of each, in the order that `pose` puts them. */
function listOf(): { sort: Sort; isLeft: boolean }[] {
  const out: { sort: Sort; isLeft: boolean }[] = [];
  const one = (sort: Sort, isLeft = false) => out.push({ sort, isLeft });
  const two = (sort: Sort) => {
    one(sort);
    one(sort, true);
  };
  one("hips");
  for (let i = 0; i < BACK; i += 1) {
    one("back");
    if (i > 0) two("rib");
    if (i === 5) one("belly");
    if (i === 8)
      for (const left of [false, true]) {
        one("blade", left);
        one("arm", left);
        one("hand", left);
      }
  }
  for (let i = 0; i < NECK; i += 1) one("neck");
  one("skull");
  one("jaw");
  for (let i = 0; i < TAIL; i += 1) one(i < 13 ? "tail" : "tip");
  for (const left of [false, true])
    for (const sort of ["thigh", "shin", "ankle", "toes"] as const)
      one(sort, left);
  return out;
}

interface Shape {
  at: Float32Array;
  normal: Float32Array;
  uv: Float32Array;
  index: ArrayLike<number>;
}

function shapesOf(from: Group): Map<string, Shape> {
  const out = new Map<string, Shape>();
  from.updateMatrixWorld(true);
  from.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const g = o.geometry as BufferGeometry;
    const turn = new Matrix3().getNormalMatrix(o.matrixWorld);
    const n = g.getAttribute("position").count;
    const shape: Shape = {
      at: new Float32Array(n * 3),
      normal: new Float32Array(n * 3),
      uv: new Float32Array(n * 2),
      index: g.index!.array,
    };
    const v = new Vector3();
    for (let i = 0; i < n; i += 1) {
      v.fromBufferAttribute(g.getAttribute("position"), i)
        .applyMatrix4(o.matrixWorld)
        .toArray(shape.at, i * 3);
      v.fromBufferAttribute(g.getAttribute("normal"), i)
        .applyMatrix3(turn)
        .normalize()
        .toArray(shape.normal, i * 3);
      const uv = g.getAttribute("uv");
      shape.uv[i * 2] = uv.getX(i);
      shape.uv[i * 2 + 1] = uv.getY(i);
    }
    out.set(o.name, shape);
  });
  return out;
}

const m4 = new Matrix4();
const [vx, vy, vz] = [new Vector3(), new Vector3(), new Vector3()];

/** A place that you can walk on from, as Blender does: moves and turns. */
class At {
  readonly m = new Matrix4();
  set(from: At): this {
    this.m.copy(from.m);
    return this;
  }
  /** At the size he is, standing there. */
  begin(x: number, y: number, z: number, size: number): this {
    this.m.makeScale(size, size, size).setPosition(x, y, z);
    return this;
  }
  go(x: number, y: number, z: number): this {
    this.m.multiply(m4.makeTranslation(x, y, z));
    return this;
  }
  x(a: number): this {
    this.m.multiply(m4.makeRotationX(a));
    return this;
  }
  y(a: number): this {
    this.m.multiply(m4.makeRotationY(a));
    return this;
  }
  z(a: number): this {
    this.m.multiply(m4.makeRotationZ(a));
    return this;
  }
  size(x: number, y: number, z: number): this {
    this.m.multiply(m4.makeScale(x, y, z));
    return this;
  }
}

export class Rig {
  readonly mesh: Mesh<BufferGeometry, Material>;
  /** Where his muzzle and the middle of his mouth are: for what he carries. */
  readonly mouth = new Vector3();
  readonly skull = new Matrix4();
  private readonly bits: Bit[] = [];
  private readonly made = new Map<string, Shape>();
  private readonly out: Float32Array;
  private readonly normals: Float32Array;
  private n = 0;
  private readonly body = new At();
  private readonly at = new At();
  private readonly to = new At();

  constructor(
    from: Group,
    material: Material,
    readonly size: number
  ) {
    this.made = shapesOf(from);
    let points = 0;
    let corners = 0;
    const list = listOf();
    for (const { sort } of list) {
      const s = this.made.get(sort)!;
      this.bits.push({ sort, from: points, count: s.at.length / 3 });
      points += s.at.length / 3;
      corners += s.index.length;
    }
    this.out = new Float32Array(points * 3);
    this.normals = new Float32Array(points * 3);
    const uv = new Float32Array(points * 2);
    const index = new Uint32Array(corners);
    let c = 0;
    list.forEach(({ sort, isLeft }, i) => {
      const s = this.made.get(sort)!;
      const { from: first } = this.bits[i];
      uv.set(s.uv, first * 2);
      for (let k = 0; k < s.index.length; k += 3) {
        // The ones on his left are the others in a mirror: inside out.
        index[c] = first + s.index[k];
        index[c + 1] = first + s.index[k + (isLeft ? 2 : 1)];
        index[c + 2] = first + s.index[k + (isLeft ? 1 : 2)];
        c += 3;
      }
    });
    // For his shadow: every bone of him, and a fifth of the sides.
    const rough = list.flatMap(({ sort }, i) => {
      const s = this.made.get(sort)!;
      const at = new BufferAttribute(s.at, 3);
      const { from: first } = this.bits[i];
      return thinned(at, s.index, ROUGH).map((n) => first + n);
    });
    const g = new BufferGeometry();
    const points3 = (a: Float32Array) =>
      new BufferAttribute(a, 3).setUsage(DynamicDrawUsage);
    g.setAttribute("position", points3(this.out));
    g.setAttribute("normal", points3(this.normals));
    g.setAttribute("uv", new BufferAttribute(uv, 2));
    g.setIndex(new BufferAttribute(index, 1));
    g.boundingSphere = new Sphere(new Vector3(), 3.4 * size);
    this.mesh = new Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.userData.pose = 0;
    this.mesh.userData.caster = sharing(g, rough);
  }

  /** The next bone of the list, there. */
  private put({ m }: At): void {
    const { sort, from, count } = this.bits[this.n];
    this.n += 1;
    const s = this.made.get(sort)!;
    const e = m.elements;
    const { out, normals } = this;
    // A mirror or a squash: light falls on it the other way about.
    const [lx, ly, lz] = [
      1 / (e[0] * e[0] + e[1] * e[1] + e[2] * e[2]),
      1 / (e[4] * e[4] + e[5] * e[5] + e[6] * e[6]),
      1 / (e[8] * e[8] + e[9] * e[9] + e[10] * e[10]),
    ];
    for (let i = 0; i < count; i += 1) {
      const a = i * 3;
      const b = (from + i) * 3;
      const [x, y, z] = [s.at[a], s.at[a + 1], s.at[a + 2]];
      out[b] = e[0] * x + e[4] * y + e[8] * z + e[12];
      out[b + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      out[b + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const u = s.normal[a] * lx;
      const v = s.normal[a + 1] * ly;
      const w = s.normal[a + 2] * lz;
      normals[b] = e[0] * u + e[4] * v + e[8] * w;
      normals[b + 1] = e[1] * u + e[5] * v + e[9] * w;
      normals[b + 2] = e[2] * u + e[6] * v + e[10] * w;
    }
  }

  /** A bone that goes from there to there, its front to the front. */
  private reach(from: Vector3, to: Vector3, side: Vector3, left: number): At {
    vy.subVectors(from, to).normalize();
    vx.copy(side).addScaledVector(vy, -side.dot(vy)).normalize();
    vz.crossVectors(vx, vy);
    const { to: at, size } = this;
    at.m
      .makeBasis(vx, vy, vz)
      .scale(vz.set(size * left, size, size))
      .setPosition(from);
    return at;
  }

  private leg(s: Stance, foot: Foot, left: 1 | -1): void {
    const { size, body } = this;
    const hip = new Vector3(left * 0.155, 0, 0).applyMatrix4(body.m);
    const ball = new Vector3(foot.x, foot.y + BALL * size, foot.z);
    const [sin, cos] = [Math.sin(s.yaw), Math.cos(s.yaw)];
    // Heel over the ball of it and a little behind, more so on its way up.
    const lean = -0.34 + foot.lift * 0.95;
    const up = Math.cos(lean) * FOOT * size;
    const back = Math.sin(lean) * FOOT * size;
    const heel = new Vector3(
      ball.x + sin * back,
      ball.y + up,
      ball.z + cos * back
    );
    const way = heel.clone().sub(hip);
    const [l1, l2] = [THIGH * size, SHIN * size];
    const far = Math.min(way.length(), (l1 + l2) * 0.995);
    way.normalize();
    // Where he can't reach, his heel comes to him.
    heel.copy(hip).addScaledVector(way, far);
    const a = (l1 * l1 - l2 * l2 + far * far) / (2 * far);
    const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const ahead = new Vector3(sin, 0, cos);
    ahead.addScaledVector(way, -ahead.dot(way)).normalize();
    const knee = hip.clone().addScaledVector(way, a).addScaledVector(ahead, h);
    const side = new Vector3(cos, 0, -sin);
    this.put(this.reach(hip, knee, side, left));
    this.put(this.reach(knee, heel, side, left));
    this.put(this.reach(heel, ball, side, left));
    const { to } = this;
    to.begin(ball.x, ball.y, ball.z, size)
      .y(foot.turn + left * 0.12)
      .x(foot.lift * 0.75)
      .size(left, 1, 1);
    this.put(to);
  }

  pose(s: Stance): void {
    const { body, at, to, size } = this;
    this.n = 0;
    body
      .begin(s.x, s.high * size, s.z, size)
      .y(s.yaw)
      .z(s.roll)
      .x(s.pitch - 4 * RAD);
    this.put(body);

    at.set(body).go(0, 0.095, 0.272);
    for (let i = 0; i < BACK; i += 1) {
      at.y(s.bend / BACK)
        .x((-1.5 + 0.35 * i) * RAD)
        .go(0, 0, 0.056);
      const k = 1 - i * 0.012;
      this.put(to.set(at).size(k, k * (i > 7 ? 0.92 : 1), k));
      if (i > 0)
        for (const left of [1, -1])
          this.put(
            to
              .set(at)
              .x((7 - i * 0.6) * RAD)
              .size(left * RIB_WIDE[i], RIB_DEEP[i], 1)
          );
      if (i === 5) this.put(at);
      if (i === 8)
        for (const left of [1, -1]) {
          const arm = new At()
            .set(at)
            .go(left * 0.215, -0.335, 0.13)
            .z(6 * left * RAD);
          this.put(to.set(arm).size(left, 1, 1));
          arm
            .go(left * 0.02, -0.01, 0)
            .x(28 * RAD - s.arms * 0.5)
            .z(8 * left * RAD);
          this.put(to.set(arm).size(left, 1, 1));
          this.put(
            to
              .set(arm)
              .go(0, -0.215, 0)
              .x(-82 * RAD - s.arms * 0.4)
              .size(left, 1, 1)
          );
        }
      at.go(0, 0, 0.056);
    }
    for (let i = 0; i < NECK; i += 1) {
      at.y(s.neck / NECK)
        .x((UP[i] + (DOWN[i] - UP[i]) * s.down) * RAD)
        .go(0, 0, 0.047);
      const k = 1.06 - i * 0.022;
      this.put(to.set(at).size(k, k, k));
      at.go(0, 0, 0.047);
    }
    // His head looks where he likes, whatever his neck has come to.
    vx.setFromMatrixPosition(at.m);
    at.begin(vx.x, vx.y, vx.z, size).y(s.head).x(s.nod).z(s.tilt);
    at.go(0, 0, 0.03);
    this.skull.copy(at.m);
    this.put(at);
    this.put(
      to
        .set(at)
        .go(...JAW)
        .x(3 * RAD + s.jaw)
    );
    this.mouth.set(0, -0.14, 0.72).applyMatrix4(at.m);

    at.set(body).go(0, 0.095, -0.272);
    for (let i = 0; i < TAIL; i += 1) {
      const k = 1 - i * 0.034;
      const t = i / TAIL;
      at.y(
        -s.tail / TAIL + s.wag * (0.3 + t) * Math.sin(s.wagAt - t * 3.2) * 0.16
      )
        .x((i < 12 ? 5 - i * 0.75 : -5.5) * RAD + s.tailUp / TAIL)
        .go(0, 0, -0.058 * k);
      this.put(to.set(at).size(k, k, k));
      at.go(0, 0, -0.058 * k);
    }
    this.leg(s, s.feet[0], 1);
    this.leg(s, s.feet[1], -1);

    const { geometry: g } = this.mesh;
    g.boundingSphere!.center.set(
      s.x + Math.sin(s.yaw) * 0.6 * size,
      s.high * size,
      s.z + Math.cos(s.yaw) * 0.6 * size
    );
    g.getAttribute("position").needsUpdate = true;
    g.getAttribute("normal").needsUpdate = true;
    this.mesh.userData.pose += 1;
  }

  dispose(): void {
    (this.mesh.userData.caster as THREE.BufferGeometry).dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
