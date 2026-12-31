import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Euler,
  IcosahedronGeometry,
  LatheGeometry,
  Matrix3,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";

/**
 * What the sea bed's things are made of. A `Sculpt` gathers coloured parts
 * into one geometry and then shades it: dark where parts crowd together and
 * near the sand, lighter on top, grainy all over. No textures, one draw call.
 */

/** Foot at y = 0, facing +x. body has position, normal, color. glow: drawn
 *  unlit (lamps, lava, glowing things). */
export interface Model {
  body: BufferGeometry;
  glow?: BufferGeometry;
}

export type At = [x: number, y: number, z: number];
/** Sets `c` for a place on the part (scaled, but not yet turned or moved) and
 *  its normal (after). */
export type Tint = (
  c: Color,
  x: number,
  y: number,
  z: number,
  nx: number,
  ny: number,
  nz: number
) => void;

/** Numbers from 0 to 1, the same ones every time. */
export function dice(seed: number): () => number {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash = (i: number, j: number, k: number) => {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
  h = (h + Math.imul(k, 2147483647 ^ 0x5bd1e995)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
/** 0 to 1, one lump a unit. */
export function noise(x: number, y: number, z: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const k = Math.floor(z);
  const u = smooth(0, 1, x - i);
  const v = smooth(0, 1, y - j);
  const w = smooth(0, 1, z - k);
  const row = (b: number, c: number) =>
    lerp(hash(i, j + b, k + c), hash(i + 1, j + b, k + c), u);
  return lerp(lerp(row(0, 0), row(1, 0), v), lerp(row(0, 1), row(1, 1), v), w);
}
export const fbm = (x: number, y: number, z: number) =>
  0.55 * noise(x, y, z) +
  0.29 * noise(x * 2.1 + 5, y * 2.1, z * 2.1) +
  0.16 * noise(x * 4.3, y * 4.3 + 9, z * 4.3);

// ---------------------------------------------------------------- colours

const color = (hex: number) => new Color(hex);
export const plain = (hex: number): Tint => {
  const a = color(hex);
  return (c) => c.copy(a);
};
/** From `a` at one height to `b` at another. */
export const fade = (y0: number, a: number, y1: number, b: number): Tint => {
  const [p, q] = [color(a), color(b)];
  return (c, _x, y) => c.lerpColors(p, q, smooth(y0, y1, y));
};
/** Two colours in patches of about `size`. */
export const patchy = (a: number, b: number, size = 2, edge = 0.12): Tint => {
  const [p, q] = [color(a), color(b)];
  return (c, x, y, z) =>
    c.lerpColors(
      p,
      q,
      smooth(0.5 - edge, 0.5 + edge, fbm(x / size, y / size, z / size))
    );
};
/** Paint with rust coming through: patches, and streaks running down. */
export const rusty = (paint: number, much = 0.5, size = 3): Tint => {
  const p = color(paint);
  const [r1, r2] = [color(0x8a3d17), color(0x4a2213)];
  const m = new Color();
  return (c, x, y, z) => {
    const blot = fbm(x / size + 3, y / size, z / size);
    const run = noise(x * 0.9, y * 0.09, z * 0.9);
    const k = smooth(
      0.78 - much * 0.55,
      0.92 - much * 0.5,
      blot * 0.6 + run * 0.4
    );
    m.lerpColors(r1, r2, smooth(0.35, 0.7, noise(x * 1.3, y * 0.7, z * 1.3)));
    c.copy(p).lerp(m, k);
  };
};
/** Tints that are metal, and how polished: put() marks what wears one. */
const METALS = new WeakMap<Tint, number>();
export const asMetal = (t: Tint): Tint => {
  METALS.set(t, 1);
  return t;
};
/** Grey as steel is grey. Half a mark: only cars take it for metal. */
const isGrey = (hex: number): boolean => {
  const [r, g, b] = [hex >> 16, (hex >> 8) & 255, hex & 255];
  const top = Math.max(r, g, b);
  return (
    top > 88 && top < 224 && b >= r && top - Math.min(r, g, b) <= 0.15 * top
  );
};
export const steelOf = (paint: number | Tint): number =>
  typeof paint === "number"
    ? isGrey(paint)
      ? 0.5
      : 0
    : (METALS.get(paint) ?? 0);
/** Polished metal: marked as such, so the sky is really in it. A hint of a
 *  bright top and a dark underside helps it along. */
export const metal = (hex: number, dull = 0): Tint => {
  const p = color(hex);
  const hi = new Color().copy(p).lerp(color(0xffffff), 0.45 * (1 - dull));
  const lo = new Color().copy(p).multiplyScalar(lerp(0.2, 0.5, dull));
  lo.lerp(p, 0.55);
  return asMetal((c, x, y, z, nx, ny) => {
    const band = ny + 0.16 * nx + 0.2 * (noise(x * 2, y * 2, z * 2) - 0.5);
    c.lerpColors(lo, p, smooth(-0.4, 0.2, band)).lerp(hi, 0.6);
  });
};
/** `base` with something growing on what faces up, and in patches. */
export const mossy = (base: Tint, moss: number, much = 0.5, size = 3): Tint => {
  const m = color(moss);
  return (c, x, y, z, nx, ny, nz) => {
    base(c, x, y, z, nx, ny, nz);
    const k = fbm(x / size + 7, y / size, z / size) + 0.22 * ny;
    c.lerp(m, 0.85 * smooth(0.78 - much * 0.4, 0.95 - much * 0.4, k));
  };
};
export const GOLD = metal(0xeb9a0c);
export const BRASS = metal(0xb0761c, 0.25);
export const CHROME = metal(0x8b9aa5);
export const IRON = patchy(0x3a3c3e, 0x6b3a20, 1.4);
export const ROPE = 0xb0946a;

/** The sea bed's colour in each sea, heaped against what stands on it. */
export const SAND = {
  coral: 0xb08a5a,
  wrecks: 0x86725a,
  smokers: 0x4b4040,
  ice: 0xc9dbe4,
  trench: 0x3b4657,
} as const;

// ------------------------------------------------------------------ shapes

type Grid = { p: number[]; ix: number[]; tone?: number[] };
function make(g: Grid): BufferGeometry {
  const out = new BufferGeometry();
  out.setAttribute("position", new BufferAttribute(new Float32Array(g.p), 3));
  if (g.tone)
    out.setAttribute("tone", new BufferAttribute(new Float32Array(g.tone), 1));
  out.setIndex(g.ix);
  return out;
}

/** Joins corners in the same place, then splits them again where the
 *  surface bends by more than `angle` (radians). Uses up `g`. */
export function crease(g: BufferGeometry, angle = 0.6): BufferGeometry {
  const at = g.getAttribute("position").array;
  const n = at.length / 3;
  const same = new Int32Array(n);
  const seen = new Map<number, number[]>();
  const welded: number[] = [];
  const q = (x: number) => Math.round(x * 2000);
  for (let i = 0; i < n; i += 1) {
    const [x, y, z] = [q(at[i * 3]), q(at[i * 3 + 1]), q(at[i * 3 + 2])];
    const key =
      Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791);
    const list = seen.get(key);
    const hit = list?.find(
      (j) =>
        q(welded[j * 3]) === x &&
        q(welded[j * 3 + 1]) === y &&
        q(welded[j * 3 + 2]) === z
    );
    if (hit !== undefined) same[i] = hit;
    else {
      const j = welded.length / 3;
      welded.push(at[i * 3], at[i * 3 + 1], at[i * 3 + 2]);
      same[i] = j;
      if (list) list.push(j);
      else seen.set(key, [j]);
    }
  }
  const from = g.index ? g.index.array : null;
  const corners = from ? from.length : n;
  const ix: number[] = [];
  for (let i = 0; i < corners; i += 3) {
    const a = same[from ? from[i] : i];
    const b = same[from ? from[i + 1] : i + 1];
    const c = same[from ? from[i + 2] : i + 2];
    if (a !== b && b !== c && c !== a) ix.push(a, b, c);
  }
  g.dispose();
  const tris = ix.length / 3;
  // Each triangle's normal, as long as it is big.
  const fn = new Float32Array(tris * 3);
  const unit = new Float32Array(tris * 3);
  const count = new Int32Array(welded.length / 3 + 1);
  const [A, B, C] = [new Vector3(), new Vector3(), new Vector3()];
  for (let t = 0; t < tris; t += 1) {
    A.fromArray(welded, ix[t * 3] * 3);
    B.fromArray(welded, ix[t * 3 + 1] * 3).sub(A);
    C.fromArray(welded, ix[t * 3 + 2] * 3).sub(A);
    B.cross(C).toArray(fn, t * 3);
    B.normalize().toArray(unit, t * 3);
    for (let k = 0; k < 3; k += 1) count[ix[t * 3 + k] + 1] += 1;
  }
  for (let i = 1; i < count.length; i += 1) count[i] += count[i - 1];
  const faces = new Int32Array(ix.length);
  const fill = count.slice();
  for (let i = 0; i < ix.length; i += 1) {
    faces[fill[ix[i]]] = Math.floor(i / 3);
    fill[ix[i]] += 1;
  }
  const cos = Math.cos(angle);
  const p: number[] = [];
  const nn: number[] = [];
  const out: number[] = [];
  const made: number[][] = [];
  for (let i = 0; i < ix.length; i += 1) {
    const v = ix[i];
    const t = Math.floor(i / 3) * 3;
    A.set(0, 0, 0);
    for (let f = count[v]; f < count[v + 1]; f += 1) {
      const o = faces[f] * 3;
      const dot =
        unit[o] * unit[t] +
        unit[o + 1] * unit[t + 1] +
        unit[o + 2] * unit[t + 2];
      if (dot >= cos) {
        A.x += fn[o];
        A.y += fn[o + 1];
        A.z += fn[o + 2];
      }
    }
    A.normalize();
    const mine = (made[v] ??= []);
    const hit = mine.find(
      (j) =>
        nn[j * 3] * A.x + nn[j * 3 + 1] * A.y + nn[j * 3 + 2] * A.z > 0.9995
    );
    if (hit !== undefined) out.push(hit);
    else {
      const j = p.length / 3;
      p.push(welded[v * 3], welded[v * 3 + 1], welded[v * 3 + 2]);
      nn.push(A.x, A.y, A.z);
      mine.push(j);
      out.push(j);
    }
  }
  const made2 = make({ p, ix: out });
  made2.setAttribute("normal", new BufferAttribute(new Float32Array(nn), 3));
  return made2;
}

/** Moves every corner of `g`. */
export function bend(
  g: BufferGeometry,
  move: (v: Vector3) => void
): BufferGeometry {
  const at = g.getAttribute("position");
  const v = new Vector3();
  for (let i = 0; i < at.count; i += 1) {
    move(v.fromBufferAttribute(at, i));
    at.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

export const ball = (w = 14, h = 10) => new SphereGeometry(1, w, h);
export const drum = (
  r0: number,
  r1: number,
  h: number,
  n = 12,
  rows = 1,
  isOpen = false
) => crease(new CylinderGeometry(r1, r0, h, n, rows, isOpen), 0.7);
export const hoop = (r: number, thick: number, n = 18, sides = 6, arc = 7) =>
  new TorusGeometry(r, thick, sides, n, Math.min(arc, Math.PI * 2));

/** A smooth lump about 1 in radius: flesh, sponge, old coral. */
export function blob(
  seed: number,
  detail = 4,
  rough = 0.3,
  size = 0.8
): BufferGeometry {
  return crease(
    bend(new IcosahedronGeometry(1, detail), (v) =>
      v.multiplyScalar(
        1 -
          rough / 2 +
          rough * fbm(v.x / size + seed * 7.3, v.y / size, v.z / size + seed)
      )
    ),
    1.4
  );
}

/** A broken stone about 1 in radius: flats and edges, as if split. */
export function rock(
  seed: number,
  detail = 5,
  cuts = 13,
  rough = 0.14
): BufferGeometry {
  const roll = dice(seed + 11);
  const planes = Array.from({ length: cuts }, () => {
    const y = roll() * 1.7 - 0.7;
    const a = roll() * Math.PI * 2;
    const r = Math.sqrt(Math.max(0.05, 1 - Math.min(1, y * y)));
    return {
      n: new Vector3(Math.cos(a) * r, y, Math.sin(a) * r).normalize(),
      d: 0.62 + 0.28 * roll(),
    };
  });
  return crease(
    bend(new IcosahedronGeometry(1, detail), (v) => {
      for (const { n, d } of planes) {
        const over = v.dot(n) - d;
        if (over > 0) v.addScaledVector(n, -over);
      }
      v.multiplyScalar(
        1 - rough / 2 + rough * fbm(v.x * 2.6 + seed, v.y * 2.6, v.z * 2.6)
      );
    }),
    0.42
  );
}

export interface BeamLook {
  /** Pieces along it. */
  seg?: number;
  /** Where its middle line goes at u (0 to 1) along it: up, and sideways. */
  curve?: (u: number) => [up: number, side: number];
  /** Its thickness at u, of the whole. */
  taper?: (u: number) => number;
  /** How much of the smaller side the worn corner takes. */
  worn?: number;
}
/** A plank, post or girder along x, its corners worn off and lighter. */
export function beam(
  long: number,
  high: number,
  wide: number,
  { seg = 1, curve, taper, worn = 0.16 }: BeamLook = {}
): BufferGeometry {
  const c = Math.min(high, wide) * worn;
  const [h, w] = [high / 2, wide / 2];
  const ring: [number, number][] = [
    [h, w - c],
    [h, c - w],
    [h - c, -w],
    [c - h, -w],
    [-h, c - w],
    [-h, w - c],
    [c - h, w],
    [h - c, w],
  ];
  const p: number[] = [];
  const ix: number[] = [];
  const tone: number[] = [];
  const at = (i: number, k: number): At => {
    const u = i / seg;
    const f = taper ? taper(u) : 1;
    const [up, side] = curve ? curve(u) : [0, 0];
    const [y, z] = ring[k % 8];
    return [(u - 0.5) * long, y * f + up, z * f + side];
  };
  for (let k = 0; k < 8; k += 1) {
    const base = p.length / 3;
    for (let i = 0; i <= seg; i += 1) {
      p.push(...at(i, k), ...at(i, k + 1));
      const t = k % 2 ? 1.32 : 1;
      tone.push(t, t);
    }
    for (let i = 0; i < seg; i += 1) {
      const o = base + i * 2;
      ix.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
    }
  }
  for (const i of [0, seg]) {
    const base = p.length / 3;
    for (let k = 0; k < 8; k += 1) {
      p.push(...at(i, k));
      tone.push(0.82);
    }
    for (let k = 1; k < 7; k += 1)
      if (i) ix.push(base, base + k + 1, base + k);
      else ix.push(base, base + k, base + k + 1);
  }
  const g = make({ p, ix, tone });
  g.computeVertexNormals();
  return g;
}
export const block = (long: number, high: number, wide: number, worn = 0.12) =>
  beam(long, high, wide, { worn });

/** Something turned on a lathe: [radius, height] from the bottom up. */
export function lathe(
  line: readonly (readonly [number, number])[],
  n = 18,
  angle = 0.55
): BufferGeometry {
  return crease(
    new LatheGeometry(
      line.map(([r, y]) => new Vector2(r, y)),
      n
    ),
    angle
  );
}

/** `n` places evenly along a curve through `points`. */
export const along = (points: readonly At[], n: number): At[] =>
  new CatmullRomCurve3(points.map(vec))
    .getSpacedPoints(n - 1)
    .map((p): At => [p.x, p.y, p.z]);

const vec = (p: At) => new Vector3(p[0], p[1], p[2]);
/** A round limb along `points`: `r` is its radius at u, or from and to. */
export function limb(
  points: readonly At[],
  r: number | [number, number] | ((u: number) => number),
  seg = 12,
  sides = 7,
  isClosed = false,
  angle = 1.1
): BufferGeometry {
  const curve = new CatmullRomCurve3(points.map(vec), isClosed);
  const g = new TubeGeometry(curve, seg, 1, sides, isClosed);
  const at = g.getAttribute("position");
  const thick =
    typeof r === "function"
      ? r
      : (u: number) => (typeof r === "number" ? r : lerp(r[0], r[1], u));
  const c = new Vector3();
  const p: number[] = [];
  for (let i = 0; i <= seg; i += 1) {
    curve.getPointAt(i / seg, c);
    const f = thick(i / seg);
    for (let k = 0; k <= sides; k += 1) {
      const n = i * (sides + 1) + k;
      p.push(
        c.x + (at.getX(n) - c.x) * f,
        c.y + (at.getY(n) - c.y) * f,
        c.z + (at.getZ(n) - c.z) * f
      );
    }
  }
  const ix = Array.from(g.index!.array);
  g.dispose();
  if (!isClosed) {
    // Ends, so nobody looks down a pipe.
    for (const [i, at0] of [
      [0, 0],
      [seg, 1],
    ]) {
      curve.getPointAt(at0, c);
      const mid = p.length / 3;
      p.push(c.x, c.y, c.z);
      for (let k = 0; k < sides; k += 1) {
        const o = i * (sides + 1) + k;
        if (i) ix.push(mid, o, o + 1);
        else ix.push(mid, o + 1, o);
      }
    }
  }
  return crease(make({ p, ix }), angle);
}

/** Laid rope along `points`: the strands wind round it. */
export function rope(
  points: readonly At[],
  r = 0.2,
  seg = 24,
  isClosed = false
): BufferGeometry {
  const curve = new CatmullRomCurve3(points.map(vec), isClosed);
  const SIDES = 6;
  const g = new TubeGeometry(curve, seg, r, SIDES, isClosed);
  const tone = new Float32Array(g.getAttribute("position").count);
  for (let i = 0; i <= seg; i += 1)
    for (let k = 0; k <= SIDES; k += 1)
      tone[i * (SIDES + 1) + k] = (i + k) % 3 === 0 ? 0.55 : 1.1;
  g.setAttribute("tone", new BufferAttribute(tone, 1));
  return g;
}

/** A flat strap along `points`, wide across z: leaves, weed, ribbons.
 *  `half` is half its width at u; `ruffle` waves its edges. */
export function strap(
  points: readonly At[],
  half: (u: number) => number,
  seg = 8,
  thick = 0.05,
  ruffle = 0
): BufferGeometry {
  const curve = new CatmullRomCurve3(points.map(vec));
  const p: number[] = [];
  const tone: number[] = [];
  const ix: number[] = [];
  const [c, t, n] = [new Vector3(), new Vector3(), new Vector3()];
  const side = new Vector3(0, 0, 1);
  for (let i = 0; i <= seg; i += 1) {
    const u = i / seg;
    curve.getPointAt(u, c);
    curve.getTangentAt(u, t);
    n.crossVectors(side, t).normalize();
    const w = Math.max(0.004, half(u));
    const wave = ruffle * w * Math.sin(u * seg * 2.1);
    for (const [z, y, k] of [
      [w, wave, 1.18],
      [0, thick, 0.86],
      [-w, -wave, 1.18],
      [0, -thick, 0.86],
    ]) {
      p.push(c.x + n.x * y, c.y + n.y * y, c.z + n.z * y + z);
      tone.push(k);
    }
    if (i)
      for (let k = 0; k < 4; k += 1) {
        const [a, b] = [(i - 1) * 4 + k, (i - 1) * 4 + ((k + 1) % 4)];
        ix.push(a, a + 4, b, b, a + 4, b + 4);
      }
  }
  const g = make({ p, ix, tone });
  g.computeVertexNormals();
  return g;
}

/** Paints each square of `g` in one colour, so stripes have clean edges. */
export function crisp(g: BufferGeometry): BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  if (out !== g) g.dispose();
  const at = out.getAttribute("position");
  const mid = new Float32Array(at.count * 3);
  const v = [new Vector3(), new Vector3(), new Vector3()];
  for (let i = 0; i < at.count; i += 3) {
    v.forEach((p, k) => p.fromBufferAttribute(at, i + k));
    // The middle of the longest side is the middle of the square.
    let far = -1;
    let k = 0;
    for (let e = 0; e < 3; e += 1) {
      const d = v[e].distanceToSquared(v[(e + 1) % 3]);
      if (d > far) [far, k] = [d, e];
    }
    const m = v[k].add(v[(k + 1) % 3]).multiplyScalar(0.5);
    for (let e = 0; e < 3; e += 1) m.toArray(mid, (i + e) * 3);
  }
  out.setAttribute("mid", new BufferAttribute(mid, 3));
  return out;
}

export interface SheetLook {
  /** 0: a skin with no back, for what is closed. */
  thick?: number;
  /** Which squares are there: the middle of one, 0 to 1 both ways. */
  keep?: (u: number, v: number) => boolean;
  /** The first and the last column are the same one. */
  isLoop?: boolean;
  angle?: number;
}
/** A bent sheet with holes in it and a thickness: hulls, sails, ice. Seen
 *  from the side u × v points to, the back is `thick` behind. */
export function sheet(
  at: (u: number, v: number) => At,
  nu: number,
  nv: number,
  { thick = 0.3, keep, isLoop = false, angle = 0.6 }: SheetLook = {}
): BufferGeometry {
  const p: number[] = [];
  const ix: number[] = [];
  const row = nu + 1;
  const [A, B, N] = [new Vector3(), new Vector3(), new Vector3()];
  const e = 0.002;
  const back: number[] = [];
  for (let j = 0; j <= nv; j += 1)
    for (let i = 0; i <= nu; i += 1) {
      const [u, v] = [i / nu, j / nv];
      const o = at(u, v);
      const wrap = (t: number) => (isLoop ? (t + 1) % 1 : t);
      A.set(...at(wrap(u + e), v)).sub(N.set(...at(wrap(u - e), v)));
      B.set(...at(u, v + e)).sub(N.set(...at(u, v - e)));
      N.crossVectors(A, B).normalize().multiplyScalar(thick);
      p.push(...o);
      back.push(o[0] - N.x, o[1] - N.y, o[2] - N.z);
    }
  const half = p.length / 3;
  for (const x of back) p.push(x);
  const has = (i: number, j: number) => {
    const c = isLoop ? (i + nu) % nu : i;
    if (c < 0 || c >= nu || j < 0 || j >= nv) return false;
    return keep ? keep((c + 0.5) / nu, (j + 0.5) / nv) : true;
  };
  const isSkin = thick === 0;
  const quad = (a: number, b: number, c: number, d: number) =>
    ix.push(a, b, c, a, c, d);
  for (let j = 0; j < nv; j += 1)
    for (let i = 0; i < nu; i += 1) {
      if (!has(i, j)) continue;
      const a = j * row + i;
      const [b, c, d] = [a + 1, a + row + 1, a + row];
      quad(a, b, c, d);
      if (isSkin) continue;
      quad(a + half, d + half, c + half, b + half);
      if (!has(i, j - 1)) quad(a, a + half, b + half, b);
      if (!has(i, j + 1)) quad(d, c, c + half, d + half);
      if (!has(i - 1, j)) quad(a, d, d + half, a + half);
      if (!has(i + 1, j)) quad(b, b + half, c + half, c);
    }
  return crease(make({ p, ix }), angle);
}

/** A low heap of sand, x by z, its edge just under the ground. */
export function heap(
  rx: number,
  rz: number,
  h: number,
  seed = 1,
  n = 16
): BufferGeometry {
  const p: number[] = [0, h, 0];
  const ix: number[] = [];
  const ROWS = 4;
  for (let j = 1; j <= ROWS; j += 1)
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      const u = j / ROWS;
      const f =
        0.82 +
        0.4 * noise(Math.cos(a) * 1.6 + seed * 3, seed, Math.sin(a) * 1.6);
      const y = h * (1 - smooth(0, 1, u)) * (0.75 + 0.5 * noise(i, j, seed));
      p.push(
        Math.cos(a) * rx * u * f,
        j === ROWS ? -0.5 : y,
        Math.sin(a) * rz * u * f
      );
      const at = (jj: number, ii: number) => 1 + (jj - 1) * n + (ii % n);
      if (j === 1) ix.push(0, at(1, i + 1), at(1, i));
      else
        ix.push(
          at(j - 1, i),
          at(j - 1, i + 1),
          at(j, i + 1),
          at(j - 1, i),
          at(j, i + 1),
          at(j, i)
        );
    }
  const g = make({ p, ix });
  g.computeVertexNormals();
  return g;
}

/** One barnacle, a unit across. */
function barnacle(): BufferGeometry {
  const p: number[] = [];
  const ix: number[] = [];
  const N = 5;
  for (const [r, y] of [
    [0.55, -0.1],
    [0.3, 0.5],
    [0.05, 0.2],
  ])
    for (let i = 0; i < N; i += 1) {
      const a = (i / N) * Math.PI * 2;
      p.push(Math.cos(a) * r, y, Math.sin(a) * r);
    }
  for (let j = 0; j < 2; j += 1)
    for (let i = 0; i < N; i += 1) {
      const [a, b] = [j * N + i, j * N + ((i + 1) % N)];
      ix.push(a, a + N, b);
      if (j === 0) ix.push(b, a + N, b + N);
    }
  return crease(make({ p, ix }), 0.5);
}

// ------------------------------------------------------------------ sculpt

export interface Finish {
  /** How far apart things may be and still darken each other. */
  cell?: number;
  /** What deep corners turn: a multiplier, 0 to 1 each. */
  shade?: At;
  /** How grainy, 0 to 1. */
  grain?: number;
  /** Dark and wet up to here. */
  damp?: number;
}

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const DIRS = Array.from({ length: 18 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 18;
  const a = i * 2.39996;
  const r = Math.sqrt(1 - y * y);
  return [Math.cos(a) * r, y, Math.sin(a) * r];
});

export class Sculpt {
  private readonly p: number[] = [];
  private readonly n: number[] = [];
  private readonly c: number[] = [];
  /** 1 metal, 0.5 a grey that may be. */
  private readonly steel: number[] = [];
  private readonly ix: number[] = [];
  /** The least light each corner gets, however crowded it is. */
  private readonly lit: number[] = [];
  private least = 0;
  private frame = new Matrix4();

  /** Everything `build` adds is moved, turned and scaled together. */
  within(at: At, turn: At, build: () => void, scale: At | number = 1): this {
    const was = this.frame;
    this.frame = was.clone().multiply(place(at, scale, turn));
    build();
    this.frame = was;
    return this;
  }

  /** Adds `g` (used up): scaled, then turned, then moved. */
  add(
    g: BufferGeometry,
    paint: number | Tint,
    at: At = [0, 0, 0],
    scale: At | number = 1,
    turn: At = [0, 0, 0]
  ): this {
    return this.put(g, paint, place(at, scale, turn));
  }

  /** Adds `g`, its +y along `up`, spun round it. */
  stand(
    g: BufferGeometry,
    paint: number | Tint,
    at: At,
    up: Vector3,
    scale: At | number = 1,
    spin = 0
  ): this {
    const q = new Quaternion()
      .setFromUnitVectors(Y, up)
      .multiply(new Quaternion().setFromAxisAngle(Y, spin));
    const s = typeof scale === "number" ? [scale, scale, scale] : scale;
    return this.put(
      g,
      paint,
      new Matrix4().compose(vec(at), q, new Vector3(s[0], s[1], s[2]))
    );
  }

  /** A beam from one place to another. */
  strut(
    from: At,
    to: At,
    high: number,
    wide: number,
    paint: number | Tint,
    look?: BeamLook
  ): this {
    const a = vec(from);
    const d = vec(to).sub(a);
    const long = d.length();
    const m = new Matrix4();
    const f = d.divideScalar(long);
    const side = new Vector3().crossVectors(f, Math.abs(f.y) > 0.99 ? X : Y);
    side.normalize();
    m.makeBasis(f, new Vector3().crossVectors(side, f), side);
    m.setPosition(a.addScaledVector(f, long / 2));
    return this.put(beam(long, high, wide, look), paint, m);
  }

  private put(g: BufferGeometry, paint: number | Tint, own: Matrix4): this {
    const m = this.frame.clone().multiply(own);
    const nm = new Matrix3().getNormalMatrix(m);
    const at = g.getAttribute("position");
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    const no = g.getAttribute("normal");
    const tone = g.getAttribute("tone");
    const mid = g.getAttribute("mid");
    const tint = typeof paint === "number" ? plain(paint) : paint;
    const [sx, sy, sz] = [0, 1, 2].map((k) =>
      new Vector3().setFromMatrixColumn(own, k).length()
    );
    const base = this.p.length / 3;
    const steel = steelOf(paint);
    const [v, w, c] = [new Vector3(), new Vector3(), new Color()];
    for (let i = 0; i < at.count; i += 1) {
      v.fromBufferAttribute(at, i);
      w.fromBufferAttribute(no, i).applyMatrix3(nm).normalize();
      const o = mid ?? at;
      tint(c, o.getX(i) * sx, o.getY(i) * sy, o.getZ(i) * sz, w.x, w.y, w.z);
      if (tone) c.multiplyScalar(tone.getX(i));
      v.applyMatrix4(m);
      this.p.push(v.x, v.y, v.z);
      this.n.push(w.x, w.y, w.z);
      this.c.push(c.r, c.g, c.b);
      this.lit.push(this.least);
      this.steel.push(steel);
    }
    const flip = m.determinant() < 0;
    const count = g.index ? g.index.count : at.count;
    const pick = (i: number) => base + (g.index ? g.index.getX(i) : i);
    for (let i = 0; i < count; i += 3)
      this.ix.push(pick(i), pick(i + (flip ? 2 : 1)), pick(i + (flip ? 1 : 2)));
    g.dispose();
    return this;
  }

  get triangles(): number {
    return this.ix.length / 3;
  }

  /** `n` places spread over what is there so far (from triangle `from` on)
   *  where `where` says yes. */
  scatter(
    n: number,
    seed: number,
    where: (p: Vector3, up: Vector3) => boolean,
    place: (p: At, up: Vector3, roll: () => number) => void,
    from = 0
  ): this {
    const roll = dice(seed);
    const { p, ix } = this;
    const sum: number[] = [];
    const [A, B, C, N] = Array.from({ length: 4 }, () => new Vector3());
    let all = 0;
    const last = ix.length / 3;
    for (let t = from; t < last; t += 1) {
      A.fromArray(p, ix[t * 3] * 3);
      B.fromArray(p, ix[t * 3 + 1] * 3).sub(A);
      C.fromArray(p, ix[t * 3 + 2] * 3).sub(A);
      all += B.cross(C).length();
      sum.push(all);
    }
    const spots: { at: At; up: Vector3 }[] = [];
    for (let tries = 0; tries < n * 14 && spots.length < n; tries += 1) {
      const want = roll() * all;
      let [lo, hi] = [0, sum.length - 1];
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (sum[mid] < want) lo = mid + 1;
        else hi = mid;
      }
      const t = (from + lo) * 3;
      let [u, v] = [roll(), roll()];
      if (u + v > 1) [u, v] = [1 - u, 1 - v];
      A.fromArray(p, ix[t] * 3);
      B.fromArray(p, ix[t + 1] * 3).sub(A);
      C.fromArray(p, ix[t + 2] * 3).sub(A);
      N.crossVectors(B, C).normalize();
      A.addScaledVector(B, u).addScaledVector(C, v);
      if (where(A, N)) spots.push({ at: [A.x, A.y, A.z], up: N.clone() });
    }
    for (const s of spots) place(s.at, s.up, roll);
    return this;
  }

  /** Barnacles in crowds, low down and on the sides. */
  barnacles(n: number, seed: number, top: number, size = 0.5, from = 0): this {
    const paint = [0xd8d0bb, 0xb9ad94, 0xcfc4a8, 0x9c927c];
    this.least = 0.5;
    this.scatter(
      n,
      seed,
      (p, up) =>
        p.y > 0 &&
        p.y < top &&
        up.y < 0.9 &&
        noise(p.x / 2.2 + seed, p.y / 2.2, p.z / 2.2) > 0.52,
      (p, up, roll) =>
        this.stand(
          barnacle(),
          paint[Math.floor(roll() * 4)],
          p,
          up,
          size * (0.6 + 0.9 * roll()),
          roll() * 6
        ),
      from
    );
    this.least = 0;
    return this;
  }

  /** Weed hanging off the upper edges. */
  weed(
    n: number,
    seed: number,
    low: number,
    long = 3,
    from = 0,
    paints: readonly number[] = [0x7a8a2c, 0x94882e, 0x5c7428, 0x8a6a2a],
    isOff: (p: Vector3) => boolean = () => false
  ): this {
    return this.scatter(
      n,
      seed,
      (p, up) => p.y > low && up.y > 0.35 && !isOff(p),
      (p, up, roll) => {
        const a = Math.atan2(up.z, up.x) + (up.y > 0.95 ? roll() * 6 : 0);
        this.hang(
          [p[0], p[1] + 0.05, p[2]],
          a,
          Math.min(long * (0.6 + 0.8 * roll()), p[1] * 0.9),
          0.13 * long * (0.6 + 0.6 * roll()),
          paints[Math.floor(roll() * paints.length)],
          roll()
        );
      },
      from
    );
  }

  /** One strap of weed over an edge at `at`, falling the way `a` points. */
  hang(
    at: At,
    a: number,
    long: number,
    wide: number,
    paint: number,
    sway = 0
  ): this {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const g = strap(
      [
        [-long * 0.2, 0.02, 0],
        [0, 0.06 * long, 0],
        [long * 0.12, -long * 0.3, (sway - 0.5) * long * 0.2],
        [long * 0.08, -long * 0.7, (0.5 - sway) * long * 0.2],
        [long * 0.12, -long, (sway - 0.5) * long * 0.4],
      ],
      (u) => wide * Math.sin(Math.PI * Math.min(0.97, 0.18 + u * 0.8)),
      6,
      0.04 * long,
      0.3
    );
    const q = new Matrix4().makeBasis(
      new Vector3(c, 0, s),
      Y,
      new Vector3(-s, 0, c)
    );
    q.setPosition(at[0] + c * 0.05 * long, at[1], at[2] + s * 0.05 * long);
    this.least = 0.6;
    this.put(
      g,
      (k, _x, y) =>
        k.set(paint).multiplyScalar(0.75 + 0.8 * smooth(0, -long, y)),
      q
    );
    this.least = 0;
    return this;
  }

  /** Sand blown up against it. */
  sand(
    hex: number,
    heaps: readonly (readonly [
      x: number,
      z: number,
      rx: number,
      rz: number,
      h: number,
    ])[]
  ): this {
    const tint = patchy(
      hex,
      new Color(hex).multiplyScalar(0.8).getHex(),
      3,
      0.3
    );
    heaps.forEach(([x, z, rx, rz, h], i) =>
      this.add(heap(rx, rz, h, i + 1), tint, [x, 0, z])
    );
    return this;
  }

  private build(colors: Float32Array): BufferGeometry {
    const g = new BufferGeometry();
    const set = (name: string, a: Float32Array) =>
      g.setAttribute(name, new BufferAttribute(a, 3));
    set("position", new Float32Array(this.p));
    set("normal", new Float32Array(this.n));
    set("color", colors);
    if (this.steel.some((k) => k > 0))
      g.setAttribute(
        "shine",
        new BufferAttribute(new Float32Array(this.steel), 1)
      );
    g.setIndex(this.ix);
    g.computeBoundingSphere();
    return g;
  }

  /** As it is: for what glows. */
  bare(): BufferGeometry {
    return this.build(new Float32Array(this.c));
  }

  /** Shaded and grained. */
  done({
    cell = 0.8,
    shade = [0.2, 0.17, 0.2],
    grain = 0.35,
    damp = 0,
  }: Finish = {}): BufferGeometry {
    const { p, n, ix } = this;
    // Where there is something, in cubes of `cell`.
    const low = [Infinity, Infinity, Infinity];
    const high = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.length; i += 1) {
      low[i % 3] = Math.min(low[i % 3], p[i]);
      high[i % 3] = Math.max(high[i % 3], p[i]);
    }
    const size = low.map((x, i) => Math.ceil((high[i] - x) / cell) + 3);
    const full = new Uint8Array(size[0] * size[1] * size[2]);
    const slot = (x: number, y: number, z: number) => {
      const i = Math.floor((x - low[0]) / cell) + 1;
      const j = Math.floor((y - low[1]) / cell) + 1;
      const k = Math.floor((z - low[2]) / cell) + 1;
      if (i < 0 || j < 0 || k < 0) return -1;
      if (i >= size[0] || j >= size[1] || k >= size[2]) return -1;
      return (k * size[1] + j) * size[0] + i;
    };
    const [A, B, C] = [new Vector3(), new Vector3(), new Vector3()];
    for (let t = 0; t < ix.length; t += 3) {
      A.fromArray(p, ix[t] * 3);
      B.fromArray(p, ix[t + 1] * 3).sub(A);
      C.fromArray(p, ix[t + 2] * 3).sub(A);
      const steps = Math.min(
        60,
        Math.ceil((Math.max(B.length(), C.length()) / cell) * 1.3) + 1
      );
      for (let i = 0; i <= steps; i += 1)
        for (let j = 0; j <= steps - i; j += 1) {
          const [u, v] = [i / steps, j / steps];
          const s = slot(
            A.x + B.x * u + C.x * v,
            A.y + B.y * u + C.y * v,
            A.z + B.z * u + C.z * v
          );
          if (s >= 0) full[s] = 1;
        }
    }
    const reach = [1.7, 2.8, 4.4, 6.6];
    const colors = new Float32Array(this.c);
    for (let i = 0; i < p.length; i += 3) {
      const [x, y, z] = [p[i], p[i + 1], p[i + 2]];
      const [nx, ny, nz] = [n[i], n[i + 1], n[i + 2]];
      let open = 0;
      let of = 0;
      for (const d of DIRS) {
        const dot = d[0] * nx + d[1] * ny + d[2] * nz;
        if (dot < 0.3) continue;
        of += dot;
        let free = 1;
        for (let r = 0; r < 4; r += 1) {
          const far = reach[r] * cell;
          const [hx, hy, hz] = [
            x + nx * cell * 0.8 + d[0] * far,
            y + ny * cell * 0.8 + d[1] * far,
            z + nz * cell * 0.8 + d[2] * far,
          ];
          const s = slot(hx, hy, hz);
          if (hy < -0.3 || (s >= 0 && full[s])) {
            free = r / 4;
            break;
          }
        }
        open += dot * free;
      }
      const light = of ? open / of : 1;
      const g =
        1 +
        grain *
          (0.9 * (noise(x * 0.55, y * 0.55, z * 0.55) - 0.5) +
            0.75 * (noise(x * 2.7, y * 2.7, z * 2.7) - 0.5));
      const up = 0.86 + 0.2 * smooth(-0.2, 0.9, ny);
      const wet = damp ? 0.55 + 0.45 * smooth(damp * 0.35, damp, y) : 1;
      const k = Math.max(this.lit[i / 3], smooth(0.05, 0.92, light));
      for (let a = 0; a < 3; a += 1)
        colors[i + a] *= (shade[a] + (1 - shade[a]) * k) * g * up * wet;
    }
    return this.build(colors);
  }
}

function place(at: At, scale: At | number, turn: At): Matrix4 {
  const s = typeof scale === "number" ? [scale, scale, scale] : scale;
  return new Matrix4().compose(
    vec(at),
    new Quaternion().setFromEuler(new Euler(turn[0], turn[1], turn[2])),
    new Vector3(s[0], s[1], s[2])
  );
}

/** Links of chain along `points`, each `size` long. */
export function chain(
  s: Sculpt,
  points: readonly At[],
  size: number,
  paint: number | Tint,
  sides = 5,
  n = 10
): void {
  const curve = new CatmullRomCurve3(points.map(vec));
  const count = Math.max(1, Math.round(curve.getLength() / (size * 0.72)));
  const m = new Vector3();
  for (let i = 0; i <= count; i += 1) {
    const at = curve.getPointAt(i / count);
    curve.getTangentAt(i / count, m);
    const yaw = Math.atan2(-m.z, m.x);
    const lift = Math.asin(Math.max(-1, Math.min(1, m.y)));
    s.within([at.x, at.y, at.z], [0, yaw, 0], () =>
      s.add(
        hoop(size * 0.32, size * 0.1, n, sides),
        paint,
        [0, 0, 0],
        [1.5, 1, 1],
        [i % 2 ? Math.PI / 2 - 0.3 : 0.3, 0, lift]
      )
    );
  }
}

/** An eye looking along +x (turned by `turn`), glossy, with a light in it. */
export function eye(
  s: Sculpt,
  at: At,
  r: number,
  turn: At = [0, 0, 0],
  white = 0xf4ecd6,
  pupil = 0x0c0c10
): void {
  s.within(at, turn, () => {
    const isSmall = r < 0.25;
    s.add(isSmall ? ball(8, 6) : ball(14, 10), white, [0, 0, 0], r);
    s.add(
      isSmall ? ball(7, 5) : ball(10, 8),
      pupil,
      [r * 0.55, 0, 0],
      [r * 0.52, r * 0.6, r * 0.6]
    );
    s.add(ball(4, 3), 0xffffff, [r * 0.98, r * 0.26, r * 0.2], r * 0.17);
  });
}

// -------------------------------------------------------- ramps and arches

/** How high a ramp is, `k` of the way up it: every ramp in the game. */
export const rise = (k: number) => 0.55 * k * k + 0.45 * k;

export interface Slope {
  x: number;
  z: number;
  yaw: number;
  long: number;
  wide: number;
  high: number;
  base?: number;
}

/** Lays `n` pieces up a ramp: `each` builds one about 0, 0, 0 on its top,
 *  `long` of the ramp along x. */
export function pave(
  s: Sculpt,
  r: Slope,
  n: number,
  each: (i: number, k: number, long: number, top: number) => void
): void {
  s.within([r.x, r.base ?? 0, r.z], [0, -r.yaw, 0], () => {
    for (let i = 0; i < n; i += 1) {
      const [y0, y1] = [r.high * rise(i / n), r.high * rise((i + 1) / n)];
      const run = r.long / n;
      const top = (y0 + y1) / 2;
      s.within(
        [((i + 0.5) / n - 0.5) * r.long, top, 0],
        [0, 0, Math.atan2(y1 - y0, run)],
        () => each(i, (i + 0.5) / n, Math.hypot(run, y1 - y0), top)
      );
    }
  });
}

export interface RidgeLook {
  seed?: number;
  /** How far the sides run out at the foot, for each unit of height. */
  flare?: number;
  /** How lumpy the sides are. */
  rough?: number;
  nu?: number;
  nv?: number;
  /** How far over its high end the top leans out. */
  lip?: number;
  angle?: number;
}
/** A solid slope of rock, ice or sand up a ramp, along x about its middle. */
export function ridge(
  {
    long,
    wide,
    high,
    base = 0,
  }: Pick<Slope, "long" | "wide" | "high" | "base">,
  {
    seed = 1,
    flare = 0.35,
    rough = 1.2,
    nu = 20,
    nv = 14,
    lip = 0,
    angle = 0.5,
  }: RidgeLook = {}
): BufferGeometry {
  const brow = Math.round(nu * 0.82) / nu;
  return sheet(
    (u, v) => {
      // The last bit of u goes down the end of it.
      const down = Math.max(0, (u - brow) / (1 - brow));
      const k = Math.min(1, u / brow);
      const top = base + high * rise(k);
      const across = 2 * v - 1;
      const side = Math.max(0, (Math.abs(across) - 0.56) / 0.44);
      const drop = Math.max(side, down);
      const y = top - (top + 1.2) * drop ** 0.9;
      let x =
        (k - 0.5) * long - lip * down * (1 - down) * 4 * -1 - lip * 0.6 * down;
      let z =
        Math.sign(across) *
        ((wide / 2) * Math.min(1, Math.abs(across) / 0.56) +
          flare * (top - y) * side);
      const n = rough * Math.min(1, drop * 5);
      x += n * down * (fbm(z * 0.3 + seed, y * 0.35, seed) - 0.5) * 2;
      z +=
        n *
        side *
        Math.sign(across) *
        2.4 *
        (fbm(x * 0.25 + seed, y * 0.35, seed * 3) - 0.35);
      return [x, y - 0.06 * drop, -z];
    },
    nu,
    nv,
    { thick: 0, angle }
  );
}

export interface ArchLook {
  /** The way through: half its width, and its height. */
  half: number;
  high: number;
  /** The outside: half its width, and its height. */
  outHalf: number;
  outHigh: number;
  /** Half its length, the way you drive. */
  deep: number;
  /** 0.5 a box, 1 round. */
  round?: number;
  outRound?: number;
  /** Lumps: how far out the rock comes at a place. Never into the way. */
  lump?: (x: number, y: number, z: number) => number;
  /** Lumps on top of it as well. */
  isRoughOnTop?: boolean;
  nu?: number;
  nv?: number;
  angle?: number;
}
/** A solid arch to drive through along x, its feet under the ground. */
export function arch({
  half,
  high,
  outHalf,
  outHigh,
  deep,
  round = 0.7,
  outRound = 0.6,
  lump = () => 0,
  isRoughOnTop = false,
  nu = 20,
  nv = 22,
  angle = 0.5,
}: ArchLook): BufferGeometry {
  const oval = (t: number, a: number, b: number, p: number) => {
    const [c, s] = [Math.cos(t), Math.sin(t)];
    return [
      Math.sign(c) * Math.abs(c) ** p * a,
      Math.max(0, s) ** p * b - (t < 0.02 || t > Math.PI - 0.02 ? 1.2 : 0),
    ];
  };
  return sheet(
    (u, v) => {
      const t = Math.max(0, Math.min(1, v)) * Math.PI;
      const [iz, iy] = oval(t, half, high, round);
      const [oz, oy] = oval(t, outHalf, outHigh, outRound);
      // Round the ring: inside, one face, outside, the other face.
      const w = (1 - (((u % 1) + 1) % 1)) * 4;
      let x = deep;
      let out = 0;
      if (w < 1) x = deep * (2 * w - 1);
      else if (w < 2) out = w - 1;
      else if (w < 3) [x, out] = [deep * (5 - 2 * w), 1];
      else [x, out] = [-deep, 4 - w];
      const y = iy + (oy - iy) * out;
      const z = iz + (oz - iz) * out;
      const l = Math.max(0, lump(x, y, z));
      const isTop = !isRoughOnTop && y > outHigh - 1.2;
      if (out === 0) {
        const far = Math.hypot(z, y) || 1;
        return [
          x,
          y + (l * 0.5 * Math.max(0, y)) / far,
          z + (l * 0.5 * z) / far,
        ];
      }
      if (out === 1 && isTop) return [x, y, z];
      const face = Math.sin(Math.PI * Math.min(1, out));
      return [
        x + Math.sign(x) * l * (0.35 + 0.65 * face) * (isTop ? 0.4 : 1),
        y + (out === 1 && isRoughOnTop ? l : 0),
        z + Math.sign(z) * l * (out === 1 ? 1 : 0),
      ];
    },
    nu,
    nv,
    { thick: 0, isLoop: true, angle }
  );
}
