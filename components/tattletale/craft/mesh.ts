import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";

/**
 * A workbench: shapes cut from a few materials, glued into one mesh. Every
 * vertex carries its colour and what it is made of, so a whole thing, or a
 * whole house, is one draw.
 */

/** What it is made of: the layer of the detail texture. */
export const FELT = 0;
export const WOOD = 1;
export const KNIT = 2;
export const WEAVE = 3;
export const PAPER = 4;
export const SMOOTH = 5;

export interface Stuff {
  is: number;
  rough: number;
  metal: number;
}

export const felt: Stuff = { is: FELT, rough: 1, metal: 0 };
/** Faces and hands: clay with a little oil in it. */
export const skin: Stuff = { is: SMOOTH, rough: 0.62, metal: 0 };
export const wood: Stuff = { is: WOOD, rough: 0.55, metal: 0 };
export const bare: Stuff = { is: WOOD, rough: 0.85, metal: 0 };
export const knit: Stuff = { is: KNIT, rough: 1, metal: 0 };
export const cloth: Stuff = { is: WEAVE, rough: 0.95, metal: 0 };
export const paper: Stuff = { is: PAPER, rough: 0.9, metal: 0 };
export const china: Stuff = { is: SMOOTH, rough: 0.16, metal: 0 };
export const paint: Stuff = { is: SMOOTH, rough: 0.42, metal: 0 };
export const clay: Stuff = { is: PAPER, rough: 0.72, metal: 0 };
export const brass: Stuff = { is: SMOOTH, rough: 0.27, metal: 1 };
export const iron: Stuff = { is: SMOOTH, rough: 0.5, metal: 0.85 };
export const rubber: Stuff = { is: SMOOTH, rough: 0.34, metal: 0 };
export const leather: Stuff = { is: PAPER, rough: 0.45, metal: 0 };

export interface Put {
  at?: readonly [number, number, number];
  turn?: readonly [number, number, number];
  size?: number | readonly [number, number, number];
  glow?: number;
  /** Which printed paper it is covered in. */
  print?: number;
  /** Out of doors: how much the wind moves it, for each step up (or down) from
   * where it stands (or hangs). */
  bend?: number;
  /** Out of doors: snow that gets deeper as the round goes on. */
  pile?: number;
}

interface Piece {
  geometry: BufferGeometry;
  color: Color;
  stuff: Stuff;
  glow: number;
  print: number;
  bend: number;
  /** Where it is held. */
  root: number;
  pile: number;
}

const m = new Matrix4();
const q = new Quaternion();
const e = new Euler();

export class Craft {
  private readonly pieces: Piece[] = [];

  /** Posts, legs and rails that stand up: their grain runs up them too. */
  upright(wooden: number): this {
    for (const { geometry: g, stuff, print } of this.pieces) {
      if (stuff.is !== wooden || print >= 0) continue;
      g.computeBoundingBox();
      const { min, max } = g.boundingBox!;
      const wide = Math.max(max.x - min.x, max.z - min.z);
      if (max.y - min.y < wide * 1.3) continue;
      const n = g.getAttribute("position").count;
      g.setAttribute(
        "uv",
        new BufferAttribute(new Float32Array(n * 2).fill(2), 2)
      );
    }
    return this;
  }

  /** How many points are on it so far. */
  get count(): number {
    return this.pieces.reduce(
      (n, p) => n + p.geometry.getAttribute("position").count,
      0
    );
  }

  /** Glues a piece on. Colours are as you would mix them (sRGB). */
  add(
    geometry: BufferGeometry,
    color: string,
    stuff: Stuff,
    put: Put = {}
  ): this {
    const g = geometry;
    const size = put.size ?? 1;
    const s = typeof size === "number" ? ([size, size, size] as const) : size;
    const t = put.turn ?? [0, 0, 0];
    m.compose(
      new Vector3(...(put.at ?? [0, 0, 0])),
      q.setFromEuler(e.set(t[0], t[1], t[2])),
      new Vector3(...s)
    );
    g.applyMatrix4(m);
    this.pieces.push({
      geometry: g,
      color: new Color(color),
      stuff,
      glow: put.glow ?? 0,
      print: put.print ?? -1,
      bend: put.bend ?? 0,
      root: put.at?.[1] ?? 0,
      pile: put.pile ?? 0,
    });
    return this;
  }

  /** Another bench's work, put somewhere. */
  take(other: Craft, put: Put = {}): this {
    const size = put.size ?? 1;
    const s = typeof size === "number" ? ([size, size, size] as const) : size;
    const t = put.turn ?? [0, 0, 0];
    const to = new Matrix4().compose(
      new Vector3(...(put.at ?? [0, 0, 0])),
      new Quaternion().setFromEuler(new Euler(t[0], t[1], t[2])),
      new Vector3(...s)
    );
    for (const p of other.pieces) {
      p.geometry.applyMatrix4(to);
      if (put.bend) {
        p.bend = put.bend;
        p.root = put.at?.[1] ?? 0;
      }
      this.pieces.push(p);
    }
    return this;
  }

  /**
   * One mesh of it all. `wobble`: nothing made by hand is quite straight.
   * `isSet`: mostly seen from the front, so the backs come last and aren't
   * drawn; `userData.fronts` is where they begin (see Look.go in).
   */
  done(wobble = 0.006, isSet = false): BufferGeometry {
    let n = 0;
    let k = 0;
    for (const { geometry: g } of this.pieces) {
      n += g.getAttribute("position").count;
      k += g.index ? g.index.count : g.getAttribute("position").count;
    }
    const pos = new Float32Array(n * 3);
    const nor = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const stu = new Float32Array(n * 4);
    const uvs = new Float32Array(n * 3);
    const index = new Uint32Array(k);
    let v = 0;
    let i = 0;
    for (const p of this.pieces) {
      const g = p.geometry;
      const a = g.getAttribute("position");
      const b = g.getAttribute("normal");
      const u = g.getAttribute("uv");
      const own = g.getAttribute("color");
      for (let j = 0; j < a.count; j += 1) {
        const o = v + j;
        const x = a.getX(j);
        const y = a.getY(j);
        const z = a.getZ(j);
        pos[o * 3] = x + wobble * Math.sin(y * 3.1 + z * 5.7 + 1.3);
        pos[o * 3 + 1] = y + wobble * 0.6 * Math.sin(x * 3.7 + z * 2.9);
        pos[o * 3 + 2] = z + wobble * Math.sin(x * 4.3 + y * 2.3 + 0.7);
        nor[o * 3] = b.getX(j);
        nor[o * 3 + 1] = b.getY(j);
        nor[o * 3 + 2] = b.getZ(j);
        col[o * 3] = p.color.r * (own ? own.getX(j) : 1);
        col[o * 3 + 1] = p.color.g * (own ? own.getY(j) : 1);
        col[o * 3 + 2] = p.color.b * (own ? own.getZ(j) : 1);
        stu[o * 4] = p.stuff.is;
        stu[o * 4 + 1] = p.stuff.rough;
        stu[o * 4 + 2] = p.stuff.metal;
        stu[o * 4 + 3] = p.glow;
        uvs[o * 3] = u ? u.getX(j) : 0;
        uvs[o * 3 + 1] = u ? u.getY(j) : 0;
        uvs[o * 3 + 2] = p.print;
        if (p.bend || p.pile) {
          uvs[o * 3] = p.bend * Math.pow(Math.abs(y - p.root), 1.3);
          uvs[o * 3 + 1] = p.pile;
          uvs[o * 3 + 2] = -2;
        }
      }
      if (g.index)
        for (let j = 0; j < g.index.count; j += 1)
          index[i + j] = g.index.getX(j) + v;
      else for (let j = 0; j < a.count; j += 1) index[i + j] = v + j;
      i += g.index ? g.index.count : a.count;
      v += a.count;
      g.dispose();
    }
    const out = new BufferGeometry();
    out.setAttribute("position", new BufferAttribute(pos, 3));
    out.setAttribute("normal", new BufferAttribute(nor, 3));
    out.setAttribute("color", new BufferAttribute(col, 3));
    out.setAttribute("stuff", new BufferAttribute(stu, 4));
    out.setAttribute("print", new BufferAttribute(uvs, 3));
    if (isSet) out.userData.fronts = sortBacks(index, nor);
    out.setIndex(new BufferAttribute(index, 1));
    if (isSet) out.setDrawRange(0, out.userData.fronts);
    out.computeBoundingSphere();
    return out;
  }
}

/** Triangles that face away from the front go last. How many come before. */
function sortBacks(index: Uint32Array, nor: Float32Array): number {
  const backs: number[] = [];
  let n = 0;
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]];
    if (nor[a * 3 + 2] + nor[b * 3 + 2] + nor[c * 3 + 2] < -0.9) {
      backs.push(a, b, c);
      continue;
    }
    index[n] = a;
    index[n + 1] = b;
    index[n + 2] = c;
    n += 3;
  }
  index.set(backs, n);
  return n;
}

/** A box with its edges sanded, standing on y 0. */
export function block(
  w: number,
  h: number,
  d: number,
  r = 0.018
): BufferGeometry {
  const soft = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  // So little that nobody could see it: a plain box, a ninth of the work.
  if (soft < 0.0065) return new BoxGeometry(w, h, d).translate(0, h / 2, 0);
  const n = soft > 0.024 ? 2 : 1;
  const g = new BoxGeometry(1, 1, 1, n * 2 + 1, n * 2 + 1, n * 2 + 1);
  const p = g.getAttribute("position");
  const nn = g.getAttribute("normal");
  const uv = g.getAttribute("uv");
  const half = [w / 2, h / 2, d / 2];
  const c = new Vector3();
  const o = new Vector3();
  for (let i = 0; i < p.count; i += 1) {
    const at = [p.getX(i), p.getY(i), p.getZ(i)].map((v, a) => {
      // The outer rows bend round the edge; the middle stays flat.
      const k = Math.round((v + 0.5) * (n * 2 + 1));
      const side = k <= n ? -1 : 1;
      const t = (side < 0 ? n - k : k - n - 1) / n;
      return [side * (half[a] - soft), side * t] as const;
    });
    c.set(at[0][0], at[1][0], at[2][0]);
    const isFace = [nn.getX(i), nn.getY(i), nn.getZ(i)];
    o.set(at[0][1], at[1][1], at[2][1]);
    const main = isFace.findIndex((v) => Math.abs(v) > 0.5);
    o.setComponent(main, isFace[main]);
    o.normalize();
    nn.setXYZ(i, o.x, o.y, o.z);
    p.setXYZ(i, c.x + o.x * soft, c.y + o.y * soft + h / 2, c.z + o.z * soft);
    uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h);
  }
  return g;
}

/** Turned on a lathe: [radius, height] from the bottom up. */
export const turned = (
  profile: readonly (readonly [number, number])[],
  round = 20
): BufferGeometry =>
  new LatheGeometry(
    profile.map(([r, y]) => new Vector2(Math.max(0.0005, r), y)),
    round
  );

/** A smooth profile through a few points. */
export function curvy(
  points: readonly (readonly [number, number])[],
  steps = 18,
  round = 22
): BufferGeometry {
  const curve = new CatmullRomCurve3(
    points.map(([r, y]) => new Vector3(r, y, 0)),
    false,
    "centripetal"
  );
  return turned(
    curve.getPoints(steps).map((v) => [Math.max(0.0005, v.x), v.y] as const),
    round
  );
}

export const ball = (r: number, n = 16): BufferGeometry =>
  new SphereGeometry(r, n, Math.round(n * 0.7));

export const ring = (r: number, t: number, arc = Math.PI * 2): BufferGeometry =>
  new TorusGeometry(r, t, 8, 26, arc);

/** Cut from a flat board: its outline, and how thick it is. */
export const plate = (
  outline: readonly (readonly [number, number])[],
  deep: number
): BufferGeometry =>
  new ExtrudeGeometry(new Shape(outline.map(([x, y]) => new Vector2(x, y))), {
    depth: deep,
    bevelEnabled: false,
  });

/** A rod standing on y 0. */
export const rod = (
  r0: number,
  r1: number,
  h: number,
  n = 10
): BufferGeometry => new CylinderGeometry(r1, r0, h, n).translate(0, h / 2, 0);

type P3 = readonly [number, number, number];

/** A tube through points, fat or thin along its way, with round ends. */
export function tube(
  points: readonly P3[],
  fat: number | readonly number[],
  along = 14,
  round = 9
): BufferGeometry {
  const curve = new CatmullRomCurve3(
    points.map((p) => new Vector3(...p)),
    false,
    "centripetal"
  );
  const radii = typeof fat === "number" ? [fat] : fat;
  const at = (t: number) => {
    const k = t * (radii.length - 1);
    const i = Math.min(radii.length - 1, Math.floor(k));
    const j = Math.min(radii.length - 1, i + 1);
    return radii[i] + (radii[j] - radii[i]) * (k - i);
  };
  const frames = curve.computeFrenetFrames(along, false);
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const c = new Vector3();
  const n = new Vector3();
  const CAP = 3;
  const rows: { t: number; r: number; lift: number; tilt: number }[] = [];
  for (let i = 0; i <= CAP; i += 1) {
    const a = (i / CAP) * (Math.PI / 2);
    rows.push({ t: 0, r: Math.sin(a), lift: -Math.cos(a), tilt: -Math.cos(a) });
  }
  for (let i = 1; i < along; i += 1)
    rows.push({ t: i / along, r: 1, lift: 0, tilt: 0 });
  for (let i = CAP; i >= 0; i -= 1) {
    const a = (i / CAP) * (Math.PI / 2);
    rows.push({ t: 1, r: Math.sin(a), lift: Math.cos(a), tilt: Math.cos(a) });
  }
  rows.forEach((row, i) => {
    const f = Math.round(row.t * along);
    const radius = at(row.t);
    curve.getPointAt(row.t, c);
    c.addScaledVector(frames.tangents[f], row.lift * radius);
    for (let j = 0; j <= round; j += 1) {
      const a = (j / round) * Math.PI * 2;
      n.set(0, 0, 0)
        .addScaledVector(frames.normals[f], Math.cos(a))
        .addScaledVector(frames.binormals[f], Math.sin(a));
      const s = Math.max(1e-4, row.r);
      pos.push(
        c.x + n.x * radius * s,
        c.y + n.y * radius * s,
        c.z + n.z * radius * s
      );
      n.multiplyScalar(s)
        .addScaledVector(frames.tangents[f], row.tilt)
        .normalize();
      nor.push(n.x, n.y, n.z);
      uv.push(j / round, row.t);
      if (i > 0 && j > 0) {
        const o = i * (round + 1) + j;
        index.push(
          o - round - 2,
          o - round - 1,
          o - 1,
          o - 1,
          o - round - 1,
          o
        );
      }
    }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  return g;
}

/** A flat sheet facing you, its print repeated by size. */
export function sheet(
  w: number,
  h: number,
  perW = w,
  perH = h
): BufferGeometry {
  const g = new BufferGeometry();
  const [x, y] = [w / 2, h];
  g.setAttribute(
    "position",
    new BufferAttribute(
      new Float32Array([-x, 0, 0, x, 0, 0, x, y, 0, -x, y, 0]),
      3
    )
  );
  g.setAttribute(
    "normal",
    new BufferAttribute(
      new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
      3
    )
  );
  g.setAttribute(
    "uv",
    new BufferAttribute(
      new Float32Array([0, 0, w / perW, 0, w / perW, h / perH, 0, h / perH]),
      2
    )
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

/** Cloth hanging in folds from a rail, its hem not quite even. */
export function drape(
  w: number,
  h: number,
  folds: number,
  deep = 0.06,
  gather = 0
): BufferGeometry {
  const nx = folds * 8;
  const ny = 8;
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= ny; j += 1)
    for (let i = 0; i <= nx; i += 1) {
      const u = i / nx;
      const v = j / ny;
      const pull =
        1 - gather * Math.sin(Math.PI * Math.min(1, (1 - v) * 1.15)) * 0.5;
      const a = u * folds * Math.PI * 2;
      pos.push(
        (u - 0.5) * w * pull,
        v * h + (1 - v) * Math.sin(a * 0.5 + 1) * 0.012,
        Math.sin(a + Math.sin(v * 3) * 0.4) * deep * (1.25 - v * 0.5)
      );
      uv.push(u * w, v * h);
      if (i > 0 && j > 0) {
        const o = j * (nx + 1) + i;
        index.push(o - nx - 2, o - nx - 1, o, o - nx - 2, o, o - 1);
      }
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
