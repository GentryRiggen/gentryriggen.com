import {
  BoxGeometry,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Euler,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from "three";
import type { PropId } from "@/lib/tides-out/landmarks";
import { inAir } from "./air";

type Shape = "chunk" | "plank" | "shard";
interface Stuff {
  shape: Shape;
  colors: readonly number[];
  /** What hangs in the air after it. */
  dust: number;
}

const WOOD: Stuff = {
  shape: "plank",
  colors: [0x8c6a42, 0x75573a, 0x9c7a50, 0x66492e],
  dust: 0xc9a878,
};
const ICE: Stuff = {
  shape: "shard",
  colors: [0xbfe6f4, 0xe6f8ff, 0x8fd0ea],
  dust: 0xf0faff,
};
const STONE: Stuff = {
  shape: "chunk",
  colors: [0x6f6457, 0x8f8069, 0x7c7060],
  dust: 0xb8a68c,
};
const STUFF: Partial<Record<PropId, Stuff>> = {
  crate: WOOD,
  barrel: WOOD,
  iceblock: ICE,
  icespike: ICE,
  rock: STONE,
  slabrock: {
    shape: "chunk",
    colors: [0x5c5a60, 0x7e7a78, 0x6b686c],
    dust: 0x9a9694,
  },
  basalt: {
    shape: "chunk",
    colors: [0x2f2b2f, 0x4a4246, 0x3a3438],
    dust: 0x6a6062,
  },
  braincoral: {
    shape: "chunk",
    colors: [0xe2562a, 0xf0a030, 0xf2c79a, 0xd83a6e],
    dust: 0xf2c79a,
  },
};
export const stuffOf = (id: PropId): Stuff => STUFF[id] ?? STONE;

const MOST = 110;
const LIFE = 2.4;
const FALL = 62;

interface Bit {
  t: number;
  life: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: Vector3;
  q: Quaternion;
  spin: Vector3;
}

/** What is left of a rock, a crate or a lump of ice: it flies, bounces, and
 *  is gone. */
export class Bits {
  readonly group = new Group();
  private readonly pools: Record<
    Shape,
    { mesh: InstancedMesh; bits: Bit[]; at: number }
  >;
  private readonly m: MeshStandardMaterial;

  constructor() {
    this.m = new MeshStandardMaterial({ roughness: 0.8, flatShading: true });
    this.m.onBeforeCompile = (s) => inAir(s);
    this.m.customProgramCacheKey = () => "bits";
    const pool = (g: BufferGeometry) => {
      const mesh = new InstancedMesh(g, this.m, MOST);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      for (let i = 0; i < MOST; i += 1) mesh.setColorAt(i, C.set(0xffffff));
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.visible = false;
      this.group.add(mesh);
      const bits = Array.from({ length: MOST }, (): Bit => ({
        t: 0,
        life: 0,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: new Vector3(),
        q: new Quaternion(),
        spin: new Vector3(),
      }));
      return { mesh, bits, at: 0 };
    };
    this.pools = {
      chunk: pool(lumpy()),
      plank: pool(new BoxGeometry(1, 1, 1)),
      shard: pool(new IcosahedronGeometry(0.6, 0).scale(1, 0.45, 0.6)),
    };
  }

  /** It was `r` wide, and was hit by something going that way. */
  smash(
    id: PropId,
    at: { x: number; y: number; z: number; r: number },
    vx: number,
    vz: number
  ): void {
    const { shape, colors } = stuffOf(id);
    const pool = this.pools[shape];
    const { r } = at;
    // A small thing still makes bits big enough to see.
    const k = Math.max(r, 2.8);
    const n = Math.round(8 + 3.2 * Math.min(5, r));
    for (let i = 0; i < n; i += 1) {
      const b = pool.bits[pool.at];
      const a = Math.random() * Math.PI * 2;
      const u = Math.random();
      const big = k * (0.2 + 0.3 * u * u);
      b.t = 0;
      b.life = LIFE * (0.65 + 0.45 * Math.random());
      b.x = at.x + Math.cos(a) * r * 0.5;
      b.z = at.z + Math.sin(a) * r * 0.5;
      b.y = at.y + r * (0.3 + 1.1 * Math.random());
      // On ahead of her and out to the sides, never back at the eye.
      const on = 0.75 + 0.55 * Math.random();
      const out = 9 + 15 * Math.random();
      b.vx = vx * on + Math.cos(a) * out;
      b.vz = vz * on + Math.sin(a) * out;
      b.vy = 13 + 25 * Math.random();
      if (shape === "plank")
        b.size.set(
          k * (0.6 + 0.8 * Math.random()),
          0.12 * k,
          k * (0.2 + 0.15 * Math.random())
        );
      else b.size.setScalar(big * (shape === "shard" ? 1.7 : 1));
      b.q.setFromEuler(E.set(a, u * 6, a * 2));
      b.spin.set(
        (Math.random() - 0.5) * 17,
        (Math.random() - 0.5) * 9,
        (Math.random() - 0.5) * 17
      );
      C.set(colors[Math.floor(Math.random() * colors.length)]);
      pool.mesh.setColorAt(
        pool.at,
        C.multiplyScalar(0.85 + 0.3 * Math.random())
      );
      pool.at = (pool.at + 1) % MOST;
    }
    pool.mesh.instanceColor!.needsUpdate = true;
  }

  update(dt: number, ground: (x: number, z: number) => number): void {
    for (const { mesh, bits } of Object.values(this.pools)) {
      let isAny = false;
      for (let i = 0; i < MOST; i += 1) {
        const b = bits[i];
        if (b.t >= b.life) {
          if (mesh.visible) mesh.setMatrixAt(i, NONE);
          continue;
        }
        isAny = true;
        b.t += dt;
        b.vy -= FALL * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        const low = ground(b.x, b.z) + 0.3 * Math.min(b.size.y, b.size.z);
        if (b.y < low) {
          b.y = low;
          b.vy = b.vy < -9 ? -0.42 * b.vy : 0;
          b.vx *= 0.6;
          b.vz *= 0.6;
          b.spin.multiplyScalar(0.55);
        }
        W.copy(b.spin).multiplyScalar(dt);
        b.q.premultiply(Q.setFromEuler(E.set(W.x, W.y, W.z)));
        // Smaller and smaller at the end, not gone in a blink.
        const left = Math.min(1, (b.life - b.t) / 0.4);
        M.compose(
          P.set(b.x, b.y, b.z),
          b.q,
          S.copy(b.size).multiplyScalar(Math.max(0.001, left))
        );
        mesh.setMatrixAt(i, M);
      }
      if (isAny || mesh.visible) mesh.instanceMatrix.needsUpdate = true;
      mesh.visible = isAny;
    }
  }

  clear(): void {
    for (const { mesh, bits } of Object.values(this.pools)) {
      for (const b of bits) b.t = b.life;
      mesh.visible = false;
    }
  }

  dispose(): void {
    for (const { mesh } of Object.values(this.pools)) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.m.dispose();
  }
}

/** A broken lump: no two sides alike. */
function lumpy(): BufferGeometry {
  const g = new IcosahedronGeometry(1, 0);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i += 1) {
    P.fromBufferAttribute(p, i);
    // The same corner always moves the same way, so no seam opens.
    const k =
      0.78 + 0.34 * Math.abs(Math.sin(P.x * 12.9 + P.y * 78.2 + P.z * 37.7));
    p.setXYZ(i, P.x * k, P.y * k * 0.8, P.z * k);
  }
  g.computeVertexNormals();
  return g;
}

const NONE = new Matrix4().makeScale(0, 0, 0);
const C = new Color();
const E = new Euler();
const M = new Matrix4();
const P = new Vector3();
const Q = new Quaternion();
const S = new Vector3();
const W = new Vector3();
