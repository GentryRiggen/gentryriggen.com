import {
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Shape,
  Vector2,
  Vector3,
} from "three";
import {
  ball,
  block,
  crease,
  hoop,
  lathe,
  limb,
  metal,
  Sculpt,
  type At,
  type Tint,
} from "../../models/kit";
import { PAINT } from "../kinds";

/** What the road cars are pressed, welded and bolted together from. */

export const DARK = 0x2a3036;
export const RUBBER = 0x24282c;
/** Brighter than the kit's: there is a lot of it on a car. */
export const CHROME = metal(0xb9c6ce, 0.12);
export const GOLD = metal(0xf0b32a, 0.2);
export const STEEL = 0x6d777e;
export const CREAM = 0xf3e8cf;
export const { main: MAIN, trim: TRIM, glass: GLASS } = PAINT;

const WORN = new Set<number | Tint>([MAIN, TRIM, GLASS]);

/** A Sculpt whose painted parts come out in exactly the garage's colours. */
export class CarSculpt extends Sculpt {
  override add(
    g: BufferGeometry,
    paint: number | Tint,
    at?: At,
    scale?: At | number,
    turn?: At
  ): this {
    if (WORN.has(paint)) g.deleteAttribute("tone");
    return super.add(g, paint, at, scale, turn);
  }

  /** On both sides of the car: `z` and what turns with it are mirrored. */
  both(build: (side: 1 | -1) => void): this {
    build(1);
    build(-1);
    return this;
  }

  /** A round bar from one place to another. */
  bar(from: At, to: At, r: number, paint: number | Tint, n = 8): this {
    const a = new Vector3(...from);
    const d = new Vector3(...to).sub(a);
    const long = d.length();
    a.addScaledVector(d, 0.5);
    return this.stand(
      crease(new CylinderGeometry(r, r, long, n), 1.2),
      paint,
      [a.x, a.y, a.z],
      d.normalize()
    );
  }

  car(): BufferGeometry {
    const raw = this.bare().getAttribute("color").array;
    const g = this.done({ cell: 0.3, grain: 0.1, shade: [0.32, 0.3, 0.34] });
    const c = g.getAttribute("color").array;
    // Pure colours only ever come from PAINT.
    const isOne = (x: number) => x === 0 || x === 1;
    for (let i = 0; i < raw.length; i += 3)
      if (
        isOne(raw[i]) &&
        isOne(raw[i + 1]) &&
        raw[i + 2] === 1 &&
        raw[i] + raw[i + 1] < 2
      )
        for (let k = 0; k < 3; k += 1) c[i + k] = raw[i + k];
    return g;
  }
}

// ------------------------------------------------------------------ outlines

/** A corner, and how round it is. */
export type Corner = readonly [x: number, y: number, r?: number];

/** An outline with its corners rounded. */
export function outline(
  corners: readonly Corner[],
  isHole = false,
  steps = 3
): Shape | Path {
  const s = isHole ? new Path() : new Shape();
  const n = corners.length;
  const pts: Vector2[] = [];
  const [P, A, B] = [new Vector2(), new Vector2(), new Vector2()];
  corners.forEach(([x, y, r = 0], i) => {
    const before = corners[(i + n - 1) % n];
    const after = corners[(i + 1) % n];
    P.set(x, y);
    A.set(before[0], before[1]).sub(P);
    B.set(after[0], after[1]).sub(P);
    const reach = Math.min(r, A.length() * 0.49, B.length() * 0.49);
    if (reach < 0.02) {
      pts.push(P.clone());
      return;
    }
    A.setLength(reach).add(P);
    B.setLength(reach).add(P);
    for (let k = 0; k <= steps; k += 1) {
      const t = k / steps;
      const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
      pts.push(
        new Vector2(a * A.x + b * P.x + c * B.x, a * A.y + b * P.y + c * B.y)
      );
    }
  });
  s.setFromPoints(pts);
  return s;
}

/** Corners round a wheel, from angle `a` to `b` (0 is ahead, 90 is up). */
export const archOf = (
  x: number,
  y: number,
  r: number,
  a: number,
  b: number,
  n = 12
): Corner[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = ((a + ((b - a) * i) / n) * Math.PI) / 180;
    return [x + Math.cos(t) * r, y + Math.sin(t) * r] as const;
  });

/** A side view cut out of something `wide` thick, middle at z = 0, its edges
 *  rolled over by `soft`. */
export function cut(
  corners: readonly Corner[],
  wide: number,
  soft = 0.12,
  holes: readonly (readonly Corner[])[] = [],
  steps = 3
): BufferGeometry {
  const s = outline(corners, false, steps) as Shape;
  s.holes = holes.map((h) => outline(h, true, steps));
  const g = new ExtrudeGeometry(s, {
    depth: Math.max(0.001, wide - soft * 2),
    bevelEnabled: soft > 0,
    bevelThickness: soft,
    bevelSize: soft,
    bevelOffset: -soft,
    bevelSegments: soft > 0.2 ? 2 : 1,
    curveSegments: 1,
  });
  g.deleteAttribute("uv");
  g.translate(0, 0, soft - wide / 2);
  const out = crease(g, 1);
  // Its two faces dead flat, whatever their edges do.
  const [at, no] = [out.getAttribute("position"), out.getAttribute("normal")];
  for (let i = 0; i < at.count; i += 1) {
    const z = at.getZ(i);
    if (Math.abs(Math.abs(z) - wide / 2) < 1e-3 && Math.abs(no.getZ(i)) > 0.3)
      no.setXYZ(i, 0, 0, Math.sign(z));
  }
  return out;
}

/** A flat plate with round corners, facing z. */
export const plate = (
  long: number,
  high: number,
  r: number,
  thick: number,
  soft = thick < 0.13 ? 0 : Math.min(0.05, thick * 0.4)
) => {
  const [l, h] = [long / 2, high / 2];
  return cut(
    [
      [-l, -h, r],
      [l, -h, r],
      [l, h, r],
      [-l, h, r],
    ],
    thick,
    soft,
    [],
    r < 0.4 ? 2 : 3
  );
};

/** A star with `n` points facing z, its middle raised. */
export function star(r: number, thick: number, n = 5): BufferGeometry {
  const p: number[] = [];
  const ix: number[] = [];
  p.push(0, 0, thick);
  for (let i = 0; i < n * 2; i += 1) {
    const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2;
    const k = i % 2 ? r * 0.42 : r;
    p.push(Math.cos(a) * k, Math.sin(a) * k, 0);
    ix.push(0, 1 + i, 1 + ((i + 1) % (n * 2)));
  }
  return crease(solid(p, ix), 0.1);
}

function solid(p: number[], ix: number[]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setIndex(ix);
  return g;
}

// -------------------------------------------------------------------- solids

/** A box with fat round edges. */
export function rbox(
  long: number,
  high: number,
  wide: number,
  r = 0.2,
  n = 1
): BufferGeometry {
  const half = [long / 2, high / 2, wide / 2];
  const R = Math.min(r, half[0], half[1], half[2]);
  const p: number[] = [];
  const no: number[] = [];
  const ix: number[] = [];
  // Along each side of a face: the corner's steps, then the other corner's.
  const row = Array.from({ length: 2 * n + 2 }, (_, i) =>
    i <= n
      ? { s: -1, t: Math.tan((1 - i / n) * (Math.PI / 4)) }
      : { s: 1, t: Math.tan(((i - n - 1) / n) * (Math.PI / 4)) }
  );
  const d = new Vector3();
  for (let axis = 0; axis < 3; axis += 1)
    for (const sign of [1, -1]) {
      const [b, c] = [(axis + 1) % 3, (axis + 2) % 3];
      const base = p.length / 3;
      for (const v of row)
        for (const u of row) {
          const dir = [0, 0, 0];
          dir[axis] = sign;
          dir[b] = u.s * u.t;
          dir[c] = v.s * v.t;
          d.set(dir[0], dir[1], dir[2]).normalize();
          const core = [0, 0, 0];
          core[axis] = sign * (half[axis] - R);
          core[b] = u.s * (half[b] - R);
          core[c] = v.s * (half[c] - R);
          p.push(core[0] + d.x * R, core[1] + d.y * R, core[2] + d.z * R);
          no.push(d.x, d.y, d.z);
        }
      const w = row.length;
      for (let j = 0; j < w - 1; j += 1)
        for (let i = 0; i < w - 1; i += 1) {
          const o = base + j * w + i;
          if (sign > 0) ix.push(o, o + 1, o + w + 1, o, o + w + 1, o + w);
          else ix.push(o, o + w + 1, o + 1, o, o + w, o + w + 1);
        }
    }
  const g = solid(p, ix);
  g.setAttribute("normal", new BufferAttribute(new Float32Array(no), 3));
  return g;
}

export interface Rib {
  x: number;
  /** Bottom and top. */
  y0: number;
  y1: number;
  /** Half its width. */
  w: number;
  /** 1 is an oval, 0.2 nearly a box. */
  q?: number;
  /** How wide the top is, of the bottom. */
  top?: number;
}
/** A skin over ribs, front to back, closed at both ends. */
export function loft(
  ribs: readonly Rib[],
  n = 24,
  angle = 0.8,
  isOpen = false
): BufferGeometry {
  const p: number[] = [];
  const ix: number[] = [];
  const pow = (v: number, q: number) => Math.sign(v) * Math.abs(v) ** q;
  ribs.forEach(({ x, y0, y1, w, q = 0.5, top = 1 }, j) => {
    for (let i = 0; i < n; i += 1) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      const up = pow(Math.sin(a), q);
      p.push(
        x,
        (y0 + y1) / 2 + (up * (y1 - y0)) / 2,
        pow(Math.cos(a), q) * w * (1 + ((top - 1) * (up + 1)) / 2)
      );
      if (j === ribs.length - 1) continue;
      const k = j * n + i;
      const m = j * n + ((i + 1) % n);
      ix.push(k, m, k + n, m, m + n, k + n);
    }
  });
  if (!isOpen)
    for (const j of [0, ribs.length - 1]) {
      const mid = p.length / 3;
      p.push(ribs[j].x, (ribs[j].y0 + ribs[j].y1) / 2, 0);
      for (let i = 0; i < n; i += 1) {
        const [a, b] = [j * n + i, j * n + ((i + 1) % n)];
        if (j) ix.push(mid, a, b);
        else ix.push(mid, b, a);
      }
    }
  return crease(solid(p, ix), angle);
}

/** A mudguard round a wheel: a band `wide` across z with rolled edges, from
 *  angle `a` to `b`; the middle of the wheel is at 0, 0. */
export function guard(
  r: number,
  wide: number,
  a: number,
  b: number,
  thick = 0.16,
  crown = 0.18,
  n = 14
): BufferGeometry {
  // Round the rim and back under it.
  const w = wide / 2;
  const ring: [z: number, r: number][] = [
    [-w, r - thick],
    [-w, r],
    [-w * 0.72, r + crown * 0.8],
    [0, r + crown],
    [w * 0.72, r + crown * 0.8],
    [w, r],
    [w, r - thick],
    [0, r + crown - thick * 1.4],
  ];
  const k = ring.length;
  const p: number[] = [];
  const ix: number[] = [];
  for (let i = 0; i <= n; i += 1) {
    const t = ((a + ((b - a) * i) / n) * Math.PI) / 180;
    for (const [z, rr] of ring) p.push(Math.cos(t) * rr, Math.sin(t) * rr, z);
    if (i < n)
      for (let j = 0; j < k; j += 1) {
        const o = i * k + j;
        const m = i * k + ((j + 1) % k);
        ix.push(o, o + k, m, m, o + k, m + k);
      }
  }
  // Its two ends.
  for (const i of [0, n])
    for (let j = 0; j < 7; j += 1) {
      const c = i * k + 7;
      const [u, v] = [i * k + j, i * k + ((j + 1) % k)];
      if (v === c) continue;
      if (i) ix.push(c, v, u);
      else ix.push(c, u, v);
    }
  const g = solid(p, ix);
  return crease(b > a ? g : turned(g), 0.9);
}

/** Inside out. */
function turned(g: BufferGeometry): BufferGeometry {
  const ix = Array.from(g.index!.array);
  for (let i = 0; i < ix.length; i += 3)
    [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
  g.setIndex(ix);
  return g;
}

// ---------------------------------------------------------------- fittings

/** A little box, its edges just taken off: for what is small or half hidden. */
export const chip = (long: number, high: number, wide: number) =>
  block(long, high, wide, 0.14);

/** A coil spring standing on 0, 0, 0. */
export function coil(
  r: number,
  high: number,
  thick: number,
  turns = 4
): BufferGeometry {
  const pts: At[] = [];
  const n = turns * 6;
  for (let i = 0; i <= n; i += 1) {
    const a = (i / n) * Math.PI * 2 * turns;
    pts.push([Math.cos(a) * r, (i / n) * high, Math.sin(a) * r]);
  }
  return limb(pts, thick, turns * 7, 4);
}

/** A lamp's chrome bowl, looking along +x; its glass is the lamp itself. */
export function bezel(s: CarSculpt, at: At, r: number, deep = r * 1.1): void {
  s.add(
    lathe(
      [
        [0, -deep],
        [r * 0.55, -deep * 0.92],
        [r * 1.02, -deep * 0.4],
        [r * 1.16, 0],
        [r * 1.16, r * 0.14],
        [r * 1.02, r * 0.16],
        [r * 0.9, -r * 0.05],
      ],
      13,
      0.6
    ),
    CHROME,
    at,
    1,
    [0, 0, -Math.PI / 2]
  );
}

/** A steering wheel for a driver whose foot is at `seat`. */
export function helm(
  s: CarSculpt,
  seat: At,
  size: number,
  paint = DARK,
  /** How much of the column shows. */
  long = 1.1
): void {
  s.within(
    [seat[0] + 1.62 * size, seat[1] + 1.35 * size, seat[2]],
    [0, 0, 0.5],
    () => {
      s.add(hoop(0.52 * size, 0.085 * size, 14, 4), paint, [0, 0, 0], 1, [
        0,
        Math.PI / 2,
        0,
      ]);
      s.add(ball(8, 6), CHROME, [0, 0, 0], 0.14 * size);
      for (const a of [0.5, 2.6, 4.71])
        s.bar(
          [0, 0, 0],
          [0, Math.sin(a) * 0.5 * size, Math.cos(a) * 0.5 * size],
          0.05 * size,
          5
        );
      s.bar([0, 0, 0], [long * size, 0, 0], 0.08 * size, STEEL, 6);
    }
  );
}

/** Rivets or bolts in a row. */
export function studs(
  s: CarSculpt,
  from: At,
  to: At,
  n: number,
  r = 0.07,
  paint: number | Tint = CHROME
): void {
  for (let i = 0; i < n; i += 1) {
    const u = n === 1 ? 0.5 : i / (n - 1);
    s.add(
      ball(5, 3),
      paint,
      [0, 1, 2].map((k) => from[k] + (to[k] - from[k]) * u) as At,
      r
    );
  }
}

/** A tail lamp, looking back. */
export function tailLamp(s: CarSculpt, at: At, r: number): void {
  s.add(
    lathe(
      [
        [0, 0],
        [r * 1.25, 0],
        [r * 1.25, r * 0.4],
        [r, r * 0.45],
      ],
      10,
      0.5
    ),
    CHROME,
    at,
    1,
    [0, 0, Math.PI / 2]
  );
  s.add(
    ball(8, 5),
    0xd8201a,
    [at[0] - r * 0.4, at[1], at[2]],
    [r * 0.55, r * 0.92, r * 0.92]
  );
}
