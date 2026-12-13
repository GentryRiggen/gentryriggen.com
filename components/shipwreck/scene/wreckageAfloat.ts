import { BufferAttribute, TorusGeometry, type BufferGeometry } from "three";
import type { QualityTier } from "@/lib/shipwreck/playback";

/**
 * The wreckage left floating where she went under (`FloatingWreckage.tsx`):
 * planks, deck chairs, crates and lifebuoys. Each piece is laid out once
 * from a seed (no `Math.random`), pops up over the first minute after its
 * part went under, then drifts slowly outward and with a per-ship current.
 * Pure: where a piece is depends only on the shown time since the plunge,
 * so seeking forward or back shows the same layout.
 */

export type WreckageKind = "plank" | "chair" | "crate" | "buoy";

/** Pieces drawn by quality tier (one instanced draw). */
export const WRECKAGE_COUNT: Record<QualityTier, number> = {
  high: 120,
  medium: 70,
  low: 30,
};

/**
 * A lifebuoy's ring (1.53): its outside radius and its tube's (m, the
 * classic 76 cm ring), the bands of red and white around it, and how
 * finely it is cut (a few hundred triangles each, one instanced draw).
 */
export const LIFEBUOY_RING = {
  outerM: 0.38,
  tubeM: 0.08,
  bands: 8,
  around: 16,
  tube: 6,
} as const;
/** Its bands' colours (linear): orange-red and white. */
export const LIFEBUOY_RED: readonly [number, number, number] = [
  0.88, 0.2, 0.08,
];
export const LIFEBUOY_WHITE: readonly [number, number, number] = [
  0.92, 0.92, 0.88,
];

/**
 * A lifebuoy: a ring lying flat (its hole through y, up), each triangle
 * coloured by the band it sits in, so every band has a clean edge
 * (vertex colours: `vertexColors` on its material).
 */
export function lifebuoyGeometry(): BufferGeometry {
  const { outerM, tubeM, bands, around, tube } = LIFEBUOY_RING;
  const torus = new TorusGeometry(outerM - tubeM, tubeM, tube, around);
  torus.rotateX(-Math.PI / 2);
  const g = torus.toNonIndexed();
  torus.dispose();
  const pos = g.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i += 3) {
    // The triangle's middle: its angle around the ring picks the band.
    let x = 0;
    let z = 0;
    for (let k = 0; k < 3; k += 1) {
      x += pos.getX(i + k);
      z += pos.getZ(i + k);
    }
    const a = (Math.atan2(z, x) + Math.PI * 2) % (Math.PI * 2);
    const band = Math.floor((a / (Math.PI * 2)) * bands) % bands;
    const c = band % 2 === 0 ? LIFEBUOY_RED : LIFEBUOY_WHITE;
    for (let k = 0; k < 3; k += 1) colors.set(c, (i + k) * 3);
  }
  g.setAttribute("color", new BufferAttribute(colors, 3));
  return g;
}

/** Pieces surface over this many shown seconds after she goes. */
export const WRECKAGE_RISE_S = 60;
/** How long one piece takes to bob up to the surface (shown s). */
export const WRECKAGE_POP_S = 2.5;
/** The slowest and fastest current (m/s). */
export const DRIFT_MIN_MS = 0.05;
export const DRIFT_MAX_MS = 0.2;

export interface WreckagePiece {
  kind: WreckageKind;
  /** Size (m): length (x), thickness (y, up), width (z). */
  sx: number;
  sy: number;
  sz: number;
  /** Linear colour. */
  r: number;
  g: number;
  b: number;
  /** 0..1: which plunge place it comes up at. */
  src: number;
  /** Shown seconds after the plunge it surfaces. */
  delay: number;
  /** Its direction out from the place (rad) and where it surfaces (m). */
  angle: number;
  r0: number;
  /** The push out from the place, spent over a minute or so (m). */
  burst: number;
  /** Its own slow spread outward (m/s). */
  vOut: number;
  yaw0: number;
  /** Its slow turn (rad/s). */
  yawRate: number;
  /** Phase of its bob and rock (rad). */
  phase: number;
}

/** A piece's place now, relative to its plunge place (three x, z). */
export interface WreckagePlace {
  x: number;
  z: number;
  yaw: number;
  /** 0 just under the surface .. 1 floating. */
  rise: number;
}

/** A seeded generator in [0, 1) (an LCG, as `Wreckage.tsx`). */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
}

/** A fixed 32-bit hash of a string (her id: each ship her own layout). */
export function seedOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function lerp(a: number, b: number, u: number): number {
  return a + (b - a) * u;
}

/** `count` pieces laid out from `seed` (each prefix is a smaller set). */
export function wreckagePieces(count: number, seed: number): WreckagePiece[] {
  const rnd = seeded(seed);
  const out: WreckagePiece[] = [];
  for (let i = 0; i < count; i += 1) {
    const k = rnd();
    const v = rnd();
    const kind: WreckageKind =
      k < 0.4 ? "plank" : k < 0.65 ? "chair" : k < 0.85 ? "crate" : "buoy";
    let sx: number;
    let sy: number;
    let sz: number;
    let r: number;
    let g: number;
    let b: number;
    if (kind === "plank") {
      sx = lerp(2.5, 5, rnd());
      sy = 0.1;
      sz = lerp(0.25, 0.4, rnd());
      // Weathered to fresh-cut wood.
      r = lerp(0.32, 0.6, v);
      g = lerp(0.22, 0.48, v);
      b = lerp(0.13, 0.32, v);
    } else if (kind === "chair") {
      sx = lerp(1.4, 1.8, rnd());
      sy = 0.14;
      sz = lerp(0.55, 0.65, rnd());
      r = lerp(0.48, 0.62, v);
      g = lerp(0.33, 0.44, v);
      b = lerp(0.2, 0.27, v);
    } else if (kind === "crate") {
      sx = lerp(0.9, 1.3, rnd());
      sy = lerp(0.6, 0.9, rnd());
      sz = sx * lerp(0.8, 1, rnd());
      r = lerp(0.36, 0.5, v);
      g = lerp(0.28, 0.38, v);
      b = lerp(0.18, 0.25, v);
    } else {
      sx = 0.76;
      sy = 0.14;
      sz = 0.76;
      // Most orange-red, some white.
      const white = v < 0.35;
      r = white ? 0.9 : 0.88;
      g = white ? 0.9 : 0.24;
      b = white ? 0.86 : 0.1;
    }
    out.push({
      kind,
      sx,
      sy,
      sz,
      r,
      g,
      b,
      src: rnd(),
      // Square-root spread: more early, the last few near the minute.
      delay: Math.sqrt(rnd()) * WRECKAGE_RISE_S,
      angle: rnd() * Math.PI * 2,
      r0: 3 + Math.sqrt(rnd()) * 18,
      burst: 4 + rnd() * 14,
      vOut: 0.01 + rnd() * 0.04,
      yaw0: rnd() * Math.PI * 2,
      yawRate: (rnd() - 0.5) * 0.02,
      phase: rnd() * Math.PI * 2,
    });
  }
  return out;
}

/**
 * Her current (three x, z, m/s): a fixed direction and speed per ship from
 * her id, a little faster in a storm's wind (still at most
 * `DRIFT_MAX_MS`).
 */
export function shipDrift(id: string, windKn = 0): { x: number; z: number } {
  const rnd = seeded(seedOf(id) ^ 0x9e3779b9);
  const dir = rnd() * Math.PI * 2;
  const base = lerp(DRIFT_MIN_MS, 0.12, rnd());
  const speed = Math.min(DRIFT_MAX_MS, base + Math.max(0, windKn) * 0.002);
  return { x: Math.cos(dir) * speed, z: Math.sin(dir) * speed };
}

/**
 * Where `piece` is `age` shown seconds after its part went under (relative
 * to that place), into `out`; false (and `out` untouched) before it has
 * surfaced. The current carries every piece from the moment she went, so
 * a late piece comes up a little downstream.
 */
export function wreckageAt(
  piece: WreckagePiece,
  age: number,
  drift: { x: number; z: number },
  out: WreckagePlace
): boolean {
  const a = age - piece.delay;
  if (a < 0) return false;
  const dist =
    piece.r0 + piece.burst * (1 - Math.exp(-a / 45)) + piece.vOut * a;
  out.x = Math.cos(piece.angle) * dist + drift.x * age;
  out.z = Math.sin(piece.angle) * dist + drift.z * age;
  out.yaw = piece.yaw0 + piece.yawRate * a;
  out.rise = Math.min(1, a / WRECKAGE_POP_S);
  return true;
}
