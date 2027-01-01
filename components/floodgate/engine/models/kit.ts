import {
  BoxGeometry,
  BufferAttribute,
  Color,
  Matrix4,
  Vector3,
  type BufferGeometry as Geometry,
  BufferGeometry,
} from "three";
import {
  asMetal,
  dice,
  fbm,
  noise,
  Sculpt,
  sheet as openSheet,
  smooth,
  type At,
  type BeamLook,
  type Finish,
  type SheetLook,
  type Tint,
} from "@/components/tides-out/engine/models/kit";

/**
 * Model-maker's parts for Floodgate, on top of the Tide's Out kit: board
 * walls, laid stone and tiled roofs whose every piece has its own shade, all
 * cheap enough to stand by the dozen. Fronts face +z, long things lie along x.
 */

/** Flat squares, each its own shade. `mid`: the place its paint is picked by. */
class Quads {
  private readonly p: number[] = [];
  private readonly t: number[] = [];
  private readonly m: number[] = [];

  /** Corners anticlockwise, seen from outside. */
  quad(a: At, b: At, c: At, d: At, tone: number | At, mid?: At): void {
    const at = mid ?? [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
    // The tone may run from the first side (a, b) to the other (c, d).
    const [lo, hi] = typeof tone === "number" ? [tone, tone] : tone;
    const put = (v: At, k: number) => {
      this.p.push(v[0], v[1], v[2]);
      this.t.push(k);
      this.m.push(at[0], at[1], at[2]);
    };
    put(a, lo);
    put(b, lo);
    put(c, hi);
    put(a, lo);
    put(c, hi);
    put(d, hi);
  }

  done(): Geometry {
    const g = new BufferGeometry();
    const set = (name: string, list: number[], n: number) =>
      g.setAttribute(name, new BufferAttribute(new Float32Array(list), n));
    set("position", this.p, 3);
    set("tone", this.t, 1);
    set("mid", this.m, 3);
    g.computeVertexNormals();
    return g;
  }
}

/** The kit's bent sheet, but `at` is never asked for a place off its edges
 *  (roots and powers of those are no numbers). */
export const sheet = (
  at: (u: number, v: number) => At,
  nu: number,
  nv: number,
  look?: SheetLook
): Geometry => {
  const held = (k: number) => Math.min(1, Math.max(0, k));
  return openSheet((u, v) => at(held(u), held(v)), nu, nv, look);
};

/** A plain block with a lighter top and a darker underside: 12 triangles. */
export function slab(w: number, h: number, d: number): Geometry {
  const g = new BoxGeometry(w, h, d);
  const no = g.getAttribute("normal");
  const tone = new Float32Array(no.count);
  for (let i = 0; i < no.count; i += 1)
    tone[i] = 1 + 0.12 * no.getY(i) + 0.03 * no.getX(i);
  g.setAttribute("tone", new BufferAttribute(tone, 1));
  return g;
}

/** A bar from one place to another; with a `look`, one with worn corners. */
export function bar(
  s: Sculpt,
  from: At,
  to: At,
  high: number,
  wide: number,
  paint: number | Tint,
  look?: BeamLook
): void {
  if (look) {
    s.strut(from, to, high, wide, paint, look);
    return;
  }
  const [x, y, z] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const flat = Math.hypot(x, z);
  s.within(
    [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2],
    [0, flat ? Math.atan2(-z, x) : 0, Math.atan2(y, flat)],
    () => s.add(slab(Math.hypot(flat, y), high, wide), paint)
  );
}

export interface WallLook {
  /** How many boards. */
  n?: number;
  /** How much higher the middle is than the sides. */
  gable?: number;
  /** Its top is this wide, for walls that lean in. */
  top?: number;
  /** How far every other board stands out. */
  proud?: number;
  seed?: number;
  /** How different the boards are, 0 to 1. */
  vary?: number;
  /** Rain and mud: how dark the foot is. */
  foot?: number;
}
/** Upright boards, w by h, facing +z, their foot at y = 0. */
export function boards(
  w: number,
  h: number,
  {
    n = 9,
    gable = 0,
    top = w,
    proud = 0.05,
    seed = 1,
    vary = 0.3,
    foot = 0.66,
  }: WallLook = {}
): Geometry {
  const q = new Quads();
  const roll = dice(seed);
  const high = (u: number) => h + gable * (1 - Math.abs(2 * u - 1));
  // A board under the point of the gable needs its own middle.
  const cuts = Array.from({ length: n + 1 }, (_, i) => i / n);
  if (gable && n % 2) cuts.push(0.5);
  cuts.sort((a, b) => a - b);
  let was = 0;
  cuts.slice(0, -1).forEach((u0, i) => {
    const u1 = cuts[i + 1];
    const z = i % 2 ? proud : 0;
    const k = 1 - vary / 2 + vary * roll();
    const x = (u: number, y: number) =>
      (u - 0.5) * (w + ((top - w) * y) / (h + gable));
    const mid: At = [u0 * 9.7 + seed * 3, i * 3.1, seed];
    const low = 0.3 * h;
    q.quad(
      [x(u0, 0), 0, z],
      [x(u1, 0), 0, z],
      [x(u1, low), low, z],
      [x(u0, low), low, z],
      [k * foot, k, 0],
      mid
    );
    const [t0, t1] = [high(u0), high(u1)];
    q.quad(
      [x(u0, low), low, z],
      [x(u1, low), low, z],
      [x(u1, t1), t1, z],
      [x(u0, t0), t0, z],
      k,
      mid
    );
    if (i && z !== was) {
      const [a, b] = [Math.min(z, was), Math.max(z, was)];
      const [l, r] = z > was ? [a, b] : [b, a];
      q.quad(
        [x(u0, 0), 0, l],
        [x(u0, 0), 0, r],
        [x(u0, t0), t0, r],
        [x(u0, t0), t0, l],
        0.62,
        mid
      );
    }
    was = z;
  });
  return q.done();
}

export interface StoneLook {
  rows?: number;
  /** About how many stones in a row. */
  n?: number;
  /** How far they stand out of the mortar. */
  proud?: number;
  seed?: number;
  vary?: number;
  gable?: number;
  /** Its top is this wide. */
  top?: number;
  /** Bends the wall: a place across (-0.5 to 0.5) and up to a place. */
  bend?: (u: number, y: number, out: number) => At;
  isLoop?: boolean;
}
/** Laid stone, w by h, facing +z: every stone cut a little differently. */
export function stones(
  w: number,
  h: number,
  {
    rows = 5,
    n = 5,
    proud = 0.07,
    seed = 1,
    vary = 0.4,
    gable = 0,
    top = w,
    bend,
    isLoop = false,
  }: StoneLook = {}
): Geometry {
  const q = new Quads();
  const roll = dice(seed + 77);
  const at = (u: number, y: number, out: number): At =>
    bend ? bend(u, y, out) : [u * (w + ((top - w) * y) / (h + gable)), y, out];
  const levels = [0];
  for (let j = 1; j < rows; j += 1)
    levels.push((j + (roll() - 0.5) * 0.3) / rows);
  levels.push(1);
  const all = h + gable;
  for (let j = 0; j < rows; j += 1) {
    const [y0, y1] = [levels[j] * all, levels[j + 1] * all];
    const width = (y: number) =>
      y <= h || !gable ? 1 : Math.max(0, 1 - (y - h) / gable);
    const [w0, w1] = [width(y0), width(y1)];
    const count = Math.max(1, Math.round(n * ((w0 + w1) / 2)));
    const shift = isLoop ? (j % 2) * (0.5 / count) : 0;
    const cut = Array.from({ length: count + 1 }, (_, i) =>
      i === 0 || i === count
        ? i / count
        : (i + (j % 2 && !isLoop ? 0.32 : 0) + (roll() - 0.5) * 0.34) / count
    );
    for (let i = 0; i < count; i += 1) {
      const [a, b] = [cut[i] - 0.5 + shift, cut[i + 1] - 0.5 + shift];
      const e = Math.min(0.32 * (b - a), 0.09 * (y1 - y0) * (1 / w) * 2.2);
      const f = 0.12 * (y1 - y0);
      const out = proud * (0.6 + 0.7 * roll());
      const k = 1 - vary / 2 + vary * roll();
      const back = [
        at(a * w0, y0, 0),
        at(b * w0, y0, 0),
        at(b * w1, y1, 0),
        at(a * w1, y1, 0),
      ];
      const face = [
        at((a + e) * w0, y0 + f, out),
        at((b - e) * w0, y0 + f, out),
        at((b - e) * w1, y1 - f, out),
        at((a + e) * w1, y1 - f, out),
      ];
      const mid: At = [i * 5.3 + j * 2.1 + seed, j * 7.7, seed * 1.7];
      q.quad(face[0], face[1], face[2], face[3], [k * 0.94, k * 1.05, 0], mid);
      const edge = [0.5, 0.72, 1.12, 0.8];
      for (let s = 0; s < 4; s += 1) {
        const t = (s + 1) % 4;
        q.quad(back[s], back[t], face[t], face[s], k * edge[s], mid);
      }
    }
  }
  return q.done();
}

export interface TileLook {
  rows?: number;
  n?: number;
  thick?: number;
  seed?: number;
  vary?: number;
  /** How uneven their ends are. */
  ragged?: number;
  /** For `cone`: four flat sides instead of a round. `n` goes round it all. */
  isSquare?: boolean;
}
/** One side of a roof lying flat: the ridge along x at the origin, the
 *  rows running down to z = long. Tip it with a turn about x. */
export function tiles(
  w: number,
  long: number,
  {
    rows = 6,
    n = 8,
    thick = 0.07,
    seed = 1,
    vary = 0.45,
    ragged = 0.25,
  }: TileLook = {}
): Geometry {
  const q = new Quads();
  const roll = dice(seed + 31);
  const dz = long / rows;
  for (let j = 0; j < rows; j += 1)
    for (let i = 0; i <= n; i += 1) {
      const off = j % 2 ? 0.5 : 0;
      const x0 = Math.max(0, i - off);
      const x1 = Math.min(n, i + 1 - off);
      if (x1 <= x0) continue;
      const [a, b] = [(x0 / n - 0.5) * w, (x1 / n - 0.5) * w];
      const z0 = j * dz;
      const z1 = (j + 1) * dz + (j < rows - 1 ? ragged * dz * roll() : 0);
      const t = thick * (0.75 + 0.6 * roll());
      const k = 1 - vary / 2 + vary * roll();
      const mid: At = [i * 3.7 + seed, j * 5.1, seed * 2.3];
      q.quad(
        [a, t, z1],
        [b, t, z1],
        [b, 0.01, z0],
        [a, 0.01, z0],
        [k * 1.08, k * 0.72, 0],
        mid
      );
      q.quad(
        [a, -0.02, z1],
        [b, -0.02, z1],
        [b, t, z1],
        [a, t, z1],
        k * 0.55,
        mid
      );
      if (x0 === 0)
        q.quad([a, 0, z0], [a, 0, z1], [a, t, z1], [a, 0.01, z0], k * 0.7, mid);
      if (x1 === n)
        q.quad([b, 0, z1], [b, 0, z0], [b, 0.01, z0], [b, t, z1], k * 0.7, mid);
    }
  return q.done();
}

/** A pointed or tapering roof of tiles in rings, its foot at y = 0. */
export function cone(
  r: number,
  h: number,
  {
    rows = 5,
    n = 12,
    thick = 0.08,
    seed = 1,
    vary = 0.4,
    isSquare = false,
  }: TileLook = {},
  tip = 0
): Geometry {
  const q = new Quads();
  const roll = dice(seed + 53);
  const at = (i: number, rad: number, y: number): At => {
    const a = (i / n) * Math.PI * 2;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    const k = isSquare ? rad / Math.max(Math.abs(x), Math.abs(z)) : rad;
    return [x * k, y, z * k];
  };
  for (let j = 0; j < rows; j += 1) {
    const [r0, r1] = [j, j + 1].map((k) => r + ((tip - r) * k) / rows);
    const [y0, y1] = [(j / rows) * h, ((j + 1) / rows) * h];
    for (let i = 0; i < n; i += 1) {
      const s = i + (isSquare ? 0 : (j % 2) * 0.5);
      const k = 1 - vary / 2 + vary * roll();
      const mid: At = [i * 3.3 + seed, j * 4.7, seed];
      const [a, b] = [at(s, r0 + thick, y0), at(s + 1, r0 + thick, y0)];
      q.quad(a, b, at(s + 1, r1, y1), at(s, r1, y1), [k, k * 0.75, 0], mid);
      q.quad(
        at(s, r0 * 0.96, y0),
        at(s + 1, r0 * 0.96, y0),
        b,
        a,
        k * 0.5,
        mid
      );
    }
  }
  return q.done();
}

/** Turns a wall that faces +z into a round one, r0 across at the foot. */
export const round =
  (r0: number, r1: number, h: number) =>
  (u: number, y: number, out: number): At => {
    const a = u * Math.PI * 2;
    const r = r0 + ((r1 - r0) * y) / h + out;
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  };

// ---------------------------------------------------------------- paints

/** Pieces of two colours, a few of them grown over or bleached. */
export const pieces = (a: number, b: number, old?: number): Tint => {
  const [p, q, o] = [new Color(a), new Color(b), new Color(old ?? a)];
  return (c, x, y, z) => {
    c.lerpColors(p, q, noise(x * 1.7 + 3, y * 1.3, z * 2.1));
    if (old !== undefined)
      c.lerp(o, 0.8 * smooth(0.66, 0.74, noise(x * 0.9 + 40, y * 0.7, z)));
  };
};
/** Smooth stuff, a little uneven, dirtier towards `low`. */
export const worn = (
  a: number,
  dirt: number,
  low = 0,
  high = 1,
  much = 0.7
): Tint => {
  const [p, q] = [new Color(a), new Color(dirt)];
  return (c, x, y, z) => {
    const n = fbm(x * 2 + 9, y * 1.1, z * 2);
    const k = 1 - smooth(low, high, y + (n - 0.5) * (high - low) * 1.4);
    c.copy(p)
      .multiplyScalar(0.88 + 0.24 * n)
      .lerp(q, much * k);
  };
};

/** Gold and the like for a material that is not metal: the shine is painted. */
const cast =
  (low: number, mid: number, high: number): Tint =>
  (c, x, y, z, nx, ny) => {
    const up = ny + 0.2 * nx + 0.3 * (noise(x * 3, y * 3, z * 3) - 0.5);
    c.set(low).lerp(new Color(mid), smooth(-0.7, 0.15, up));
    c.lerp(new Color(high), 0.85 * smooth(0.35, 0.95, up));
  };
export const GOLD = cast(0x8f4a08, 0xe8960f, 0xffd24a);
export const BRASS = cast(0x5f3a10, 0xb87a1e, 0xe8b850);
export const CHROME = cast(0x4d565c, 0x9aa6ac, 0xeef4f4);

export const TIMBER = pieces(0x8a5f36, 0xa87a48, 0x9a917e);
export const OLD_TIMBER = pieces(0x7d6a52, 0x9a8a70, 0xb3a78f);
export const DARK_TIMBER = pieces(0x5a3b22, 0x71492a);
export const GREY_STONE = pieces(0xaaa28f, 0x8e887c, 0xb8a27e);
export const WARM_STONE = pieces(0xb59a70, 0x9a7f5b, 0x8a8a7c);
export const CLAY = pieces(0xb4532b, 0x96401f, 0x8f7a4a);
export const SLATE = pieces(0x55636f, 0x434c5a, 0x6f7a66);
export const THATCH = pieces(0xc29a4e, 0xa67b34, 0x8c7440);

// ------------------------------------------------------- parts of houses

/** Four walls of the same kind round a floor of w by d. */
export function box(
  s: Sculpt,
  w: number,
  d: number,
  build: (wide: number, i: number) => Geometry,
  paint: Tint | number,
  y = 0
): void {
  for (let i = 0; i < 4; i += 1) {
    const [wide, out] = i % 2 ? [d, w / 2] : [w, d / 2];
    s.within([0, y, 0], [0, (i * Math.PI) / 2, 0], () =>
      s.add(build(wide, i), paint, [0, 0, out])
    );
  }
}

/** Posts at the four corners. */
export function corners(
  s: Sculpt,
  w: number,
  d: number,
  h: number,
  thick: number,
  paint: Tint | number,
  y = 0
): void {
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      s.add(slab(thick, h, thick), paint, [
        (x * w) / 2,
        y + h / 2,
        (z * d) / 2,
      ]);
}

/** Both sides of a pitched roof, its ridge along x at (0, y, 0). */
export function pitched(
  s: Sculpt,
  at: At,
  w: number,
  half: number,
  rise: number,
  paint: Tint,
  { trim = 0x6b4a2c, ...look }: TileLook & { trim?: number } = {}
): void {
  const long = Math.hypot(half, rise);
  const tip = Math.atan2(rise, half);
  s.within(at, [0, 0, 0], () => {
    for (const side of [0, 1])
      s.within([0, 0, 0], [0, side * Math.PI, 0], () => {
        s.within([0, 0, 0], [tip, 0, 0], () => {
          s.add(
            tiles(w, long, { ...look, seed: (look.seed ?? 1) + side }),
            paint
          );
          s.add(slab(w - 0.04, 0.07, long), trim, [0, -0.05, long / 2]);
          // The boards along the gable ends.
          for (const x of [-1, 1])
            s.add(slab(0.07, 0.17, long + 0.02), trim, [
              x * (w / 2 + 0.02),
              -0.03,
              long / 2,
            ]);
        });
      });
    s.add(slab(w + 0.06, 0.09, 0.2), paint, [0, 0.05, 0]);
  });
}

/** Glass that a light shows through: `finish` marks its corners `lit`. */
export const lampGlass = (hex: number): Tint => {
  const p = new Color(hex);
  return asMetal((c) => c.copy(p));
};

/** A window in a wall that faces +z, its middle at `at`. */
export function pane(
  s: Sculpt,
  at: At,
  w: number,
  h: number,
  frame: number,
  {
    glass = 0x27394a,
    shutters,
    turn = 0,
  }: { glass?: number; shutters?: number; turn?: number } = {}
): void {
  s.within(at, [0, turn, 0], () => {
    s.add(slab(w + 0.14, h + 0.14, 0.08), frame);
    // The sky in the glass: lighter at the top.
    const [lo, hi] = [new Color(glass), new Color(0xe8b878)];
    s.add(
      slab(w, h, 0.03),
      asMetal((c, _x, y) =>
        c.lerpColors(lo, hi, 0.1 + 0.5 * smooth(-h / 2, h / 2, y))
      ),
      [0, 0, 0.04]
    );
    s.add(slab(0.045, h, 0.03), frame, [0, 0, 0.06]);
    s.add(slab(w, 0.045, 0.03), frame, [0, 0.02, 0.06]);
    s.add(slab(w + 0.24, 0.07, 0.17), frame, [0, -h / 2 - 0.08, 0.05]);
    if (shutters !== undefined)
      for (const x of [-1, 1])
        s.add(
          boards(w * 0.55, h + 0.1, { n: 3, proud: 0.025, foot: 0.9 }),
          shutters,
          [x * (w * 0.78 + 0.08), -h / 2 - 0.05, 0.05]
        );
  });
}

// ---------------------------------------------------------------- finish

/** Shades it and leaves only what the one material needs. */
export function finish(
  s: Sculpt,
  look: Finish & { drop?: number } = {}
): Geometry {
  const { drop = 0, ...rest } = look;
  const g = s.done({
    cell: 0.3,
    grain: 0.22,
    // Shade that stays warm: this is late sun, not the bottom of the sea.
    shade: [0.4, 0.33, 0.34],
    ...rest,
  });
  // The kit's mark for polished metal is this game's for glass with a light in.
  const mark = g.getAttribute("shine");
  const lit = new Float32Array(g.getAttribute("position").count);
  if (mark)
    for (let i = 0; i < lit.length; i += 1) lit[i] = +(mark.getX(i) > 0.9);
  g.setAttribute("lit", new BufferAttribute(lit, 1));
  g.deleteAttribute("shine");
  if (drop) g.translate(0, -drop, 0);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/** Fits `g` so that the most it reaches along x or z is `r`. */
export function fit(g: Geometry, r: number): Geometry {
  g.computeBoundingBox();
  const b = g.boundingBox!;
  const reach = Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z);
  return g.applyMatrix4(
    new Matrix4().makeScale(r / reach, r / reach, r / reach)
  );
}

/** Its middle at the origin and `half` its half width: for what is buried. */
export function centred(g: Geometry, half = 1): Geometry {
  g.computeBoundingBox();
  const mid = g.boundingBox!.getCenter(new Vector3());
  g.translate(-mid.x, -mid.y, -mid.z);
  return fit(g, half);
}
