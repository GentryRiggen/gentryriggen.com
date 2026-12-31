import {
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
  BufferAttribute,
  BufferGeometry,
  type DataTexture,
  type Material,
} from "three";
import { roadAt } from "@/lib/tides-out/drive";
import { smooth, TURN } from "@/lib/tides-out/math";
import { REGIONS, zoneAt } from "@/lib/tides-out/regions";
import { ROAD } from "@/lib/tides-out/road";
import type { World } from "@/lib/tides-out/world";
import type { SeaLook } from "./look";

/**
 * Small things on the ground just round her: tufts where the mats are
 * (land.ts draws those), stones and shells on the bare sand. They are never
 * bumped into, and there are none further off than she can see them. Each
 * square of the ground always has the same thing in it.
 */

const N = 46;
const CELL = 3.3;
/** Gone by here (Stock's `near` material shrinks them away). */
export const SCATTER_R = 70;

/** Shaded by how high it is, from corners and triangles. */
function shape(
  p: number[],
  ix: number[],
  tone: (y: number) => number
): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  const c = new Float32Array(p.length);
  for (let i = 0; i < p.length; i += 1)
    c[i] = tone(p[Math.floor(i / 3) * 3 + 1]);
  g.setAttribute("color", new BufferAttribute(c, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

/** A square's own number, 0 to 1. */
const hash = (x: number, z: number, k: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Blades from one foot, dark at the bottom. */
function tuft(): BufferGeometry {
  const p: number[] = [];
  const ix: number[] = [];
  const BLADES = 10;
  for (let i = 0; i < BLADES; i += 1) {
    const a = (i / BLADES) * TURN + hash(i, 1, 2);
    const out = 0.12 + 0.5 * hash(i, 3, 1);
    const tall = 0.7 + 0.9 * hash(i, 7, 4);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = p.length / 3;
    const put = (r: number, y: number, w: number) =>
      p.push(c * r - s * w, y, s * r + c * w);
    put(0.08, -0.1, -0.1);
    put(0.08, -0.1, 0.1);
    put(0.1 + out * 0.4, tall * 0.6, -0.07);
    put(0.1 + out * 0.4, tall * 0.6, 0.07);
    put(0.1 + out, tall, 0);
    ix.push(at, at + 1, at + 2, at + 2, at + 1, at + 3);
    ix.push(at + 2, at + 3, at + 4);
  }
  // Lit from above, like the ground it stands on: blades are too thin.
  const g = shape(p, ix, (y) => 0.3 + 0.75 * smooth(-0.1, 1.2, y));
  const n = g.getAttribute("normal");
  for (let i = 0; i < n.count; i += 1) n.setXYZ(i, 0, 1, 0);
  return g;
}

/** One big stone and two small. */
function stones(): BufferGeometry {
  const p: number[] = [];
  const ix: number[] = [];
  const lump = (x: number, z: number, r: number, k: number) => {
    const ring = 7;
    const at = p.length / 3;
    p.push(x, r * 0.62, z);
    for (const [y, w] of [
      [0.42, 0.72],
      [-0.15, 1.04],
    ])
      for (let i = 0; i < ring; i += 1) {
        const a = (i / ring) * TURN + k;
        const q = r * w * (0.8 + 0.4 * hash(i, k, 9));
        p.push(x + Math.cos(a) * q, y * r, z + Math.sin(a) * q * 0.8);
      }
    for (let i = 0; i < ring; i += 1) {
      const j = (i + 1) % ring;
      ix.push(at, at + 1 + j, at + 1 + i);
      const [a, b] = [at + 1 + i, at + 1 + j];
      ix.push(a, b, a + ring, b, b + ring, a + ring);
    }
  };
  lump(0, 0, 0.42, 1);
  lump(0.75, 0.3, 0.2, 2);
  lump(-0.35, 0.72, 0.15, 3);
  return shape(p, ix, (y) => 0.62 + 0.55 * smooth(-0.05, 0.25, y));
}

interface Kind {
  mesh: InstancedMesh;
  at: Float32Array;
  hue: Float32Array;
  /** Which square each is for. */
  isOn: Uint8Array;
}

export class Scatter {
  readonly group = new Group();
  private readonly kinds: readonly [Kind, Kind];
  private readonly mine = new Int32Array(N * N * 2).fill(1 << 30);
  private readonly pic: Uint8Array;
  private readonly wide: number;
  private readonly hues: Record<"life" | "top" | "stone" | "pale", Color>[];

  constructor(
    private readonly world: World,
    private readonly looks: readonly SeaLook[],
    noise: DataTexture,
    material: Material
  ) {
    this.pic = noise.image.data as Uint8Array;
    this.wide = noise.image.width;
    this.hues = looks.map((l) => ({
      life: new Color(l.life),
      top: new Color(l.lifeTop),
      stone: new Color(l.stone),
      pale: new Color(l.stoneTop),
    }));
    const kind = (g: BufferGeometry): Kind => {
      const mesh = new InstancedMesh(g, material, N * N);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.setColorAt(0, HUE.set(0xffffff));
      mesh.instanceColor!.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      mesh.count = 0;
      this.group.add(mesh);
      return {
        mesh,
        at: new Float32Array(N * N * 16),
        hue: new Float32Array(N * N * 3),
        isOn: new Uint8Array(N * N),
      };
    };
    this.kinds = [kind(tuft()), kind(stones())];
  }

  /** noise.ts's picture, as the ground's shader reads it. */
  private read(x: number, z: number, k: number, off: number, c: number) {
    const w = this.wide;
    const u = (x * k + off) * w - 0.5;
    const v = (z * k + off) * w - 0.5;
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [u - i, v - j];
    const at = (p: number, q: number) =>
      this.pic[((((q % w) + w) % w) * w + (((p % w) + w) % w)) * 4 + c] / 255;
    return (
      (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
      (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
    );
  }

  private mix(key: "life" | "top" | "stone" | "pale", out: Color): Color {
    if (this.hues.length === 1) return out.copy(this.hues[0][key]);
    out.setRGB(0, 0, 0);
    this.hues.forEach((h, i) => {
      const k = SHARE[i];
      if (k <= 0) return;
      const c = h[key];
      out.setRGB(out.r + c.r * k, out.g + c.g * k, out.b + c.b * k);
    });
    return out;
  }

  /** What stands in square `gx`, `gz`, if anything does. */
  private fill(slot: number, gx: number, gz: number): void {
    const [tufts, rocks] = this.kinds;
    tufts.isOn[slot] = rocks.isOn[slot] = 0;
    const { world, looks } = this;
    const x = (gx + hash(gx, gz, 1)) * CELL;
    const z = (gz + hash(gx, gz, 2)) * CELL;
    const y = world.ground(x, z);
    const sx = world.ground(x + 1, z) - world.ground(x - 1, z);
    const sz = world.ground(x, z + 1) - world.ground(x, z - 1);
    if (Math.hypot(sx, sz) > 0.9 || world.ice(x, z) > 0.3) return;
    if (this.onRoad(x, z)) return;
    zoneAt(x, z, SHARE);
    const of = (get: (l: SeaLook) => number) =>
      looks.length === 1
        ? get(looks[0])
        : looks.reduce((sum, l, i) => sum + get(l) * SHARE[i], 0);
    const bigR = this.read(x, z, 0.0017, 0, 0);
    const bigG = this.read(x, z, 0.0017, 0, 1);
    const midR = this.read(x, z, 0.0093, 0.37, 0);
    const midG = this.read(x, z, 0.0093, 0.37, 1);
    // Not in a pool.
    const wet = of((l) => l.wet);
    if (bigG * 0.6 + midR * 0.4 > 0.6 - 0.1 * wet) return;
    const field =
      this.read(x, z, 0.0052, 0.6, 0) * 0.62 + bigG * 0.25 + midG * 0.13;
    const thick = smooth(0.545, 0.66, field) * of((l) => l.growth);
    const roll = hash(gx, gz, 3);
    const isTuft = roll < 0.03 + thick * 2.4;
    if (!isTuft && roll < 1 - 0.1 - 0.35 * smooth(0.5, 0.62, bigR)) return;
    if (this.isTaken(x, y, z)) return;
    const k = isTuft ? tufts : rocks;
    k.isOn[slot] = 1;
    const many = hash(gx, gz, 4);
    const size = isTuft ? 0.65 + 0.75 * many : 0.5 + 1.3 * many ** 3;
    UP.set(-sx / 2, 1, -sz / 2).normalize();
    Q.setFromUnitVectors(Y, UP);
    Q.multiply(SPIN.setFromAxisAngle(Y, many * 37));
    M.compose(P.set(x, y, z), Q, S.setScalar(size)).toArray(k.at, slot * 16);
    if (isTuft) {
      const other = smooth(0.5, 0.62, this.read(x, z, 0.0063, 0.17, 1));
      this.mix("life", HUE).lerp(this.mix("top", HUE2), other * 0.8);
      HUE.multiplyScalar(1 + 0.5 * hash(gx, gz, 5));
    } else if (hash(gx, gz, 6) < 0.16) HUE.setRGB(0.92, 0.72, 0.62);
    else this.mix("stone", HUE).lerp(this.mix("pale", HUE2), hash(gx, gz, 7));
    HUE.toArray(k.hue, slot * 3);
  }

  /** The sand road is swept clean. */
  private onRoad(x: number, z: number): boolean {
    const { open, land } = this.world;
    if (!open) return false;
    const i = Math.round((x - land.x0) / land.cell);
    const j = Math.round((z - land.z0) / land.cell);
    if (i < 0 || j < 0 || i >= land.nx || j >= land.nz) return false;
    return open.roadMap.far[j * land.nx + i] < ROAD.wide / 2 + 3;
  }

  /** Something stands or lies here already. */
  private isTaken(x: number, y: number, z: number): boolean {
    const { world } = this;
    if (roadAt(world, x, z, y + 1).isRamp) return true;
    if (Math.hypot(x - world.home.x, z - world.home.z) < world.home.r + 6)
      return true;
    const { start, hole } = world;
    if (Math.hypot(x - start.x, z - start.z) < 24) return true;
    if (hole && Math.hypot(x - hole.x, z - hole.z) < hole.r + 14) return true;
    return world
      .solidsNear(x, z)
      .some((s) => Math.hypot(s.x - x, s.z - z) < s.r + 0.6);
  }

  /** `x`, `z`: the middle of what is seen. */
  update(x: number, z: number): void {
    const cx = Math.round(x / CELL) - N / 2;
    const cz = Math.round(z / CELL) - N / 2;
    const { mine } = this;
    let isNew = false;
    for (let j = 0; j < N; j += 1)
      for (let i = 0; i < N; i += 1) {
        const gx = cx + ((((i - cx) % N) + N) % N);
        const gz = cz + ((((j - cz) % N) + N) % N);
        const slot = j * N + i;
        if (mine[slot * 2] === gx && mine[slot * 2 + 1] === gz) continue;
        mine[slot * 2] = gx;
        mine[slot * 2 + 1] = gz;
        this.fill(slot, gx, gz);
        isNew = true;
      }
    if (!isNew) return;
    for (const { mesh, at, hue, isOn } of this.kinds) {
      const to = mesh.instanceMatrix.array as Float32Array;
      const tint = mesh.instanceColor!.array as Float32Array;
      let n = 0;
      for (let i = 0; i < isOn.length; i += 1) {
        if (!isOn[i]) continue;
        for (let q = 0; q < 16; q += 1) to[n * 16 + q] = at[i * 16 + q];
        for (let q = 0; q < 3; q += 1) tint[n * 3 + q] = hue[i * 3 + q];
        n += 1;
      }
      mesh.count = n;
      mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  }

  dispose(): void {
    for (const { mesh } of this.kinds) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
  }
}

const SHARE = new Float32Array(REGIONS);
const HUE = new Color();
const HUE2 = new Color();
const M = new Matrix4();
const P = new Vector3();
const S = new Vector3();
const Y = new Vector3(0, 1, 0);
const UP = new Vector3();
const Q = new Quaternion();
const SPIN = new Quaternion();
