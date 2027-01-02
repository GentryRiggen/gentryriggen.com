import {
  BufferAttribute,
  BufferGeometry,
  Matrix4,
  Mesh,
  Sphere,
  Vector3,
  type Group,
} from "three";

/** One stiff plate: its points round its own joint. */
interface Piece {
  position: Float32Array;
  normal: Float32Array;
  uv: Float32Array;
  index: ArrayLike<number>;
}

function read(from: Mesh): Piece {
  from.updateMatrix();
  const g = from.geometry as BufferGeometry;
  const plain = (name: string, n: number) => {
    const a = g.getAttribute(name);
    const out = new Float32Array(a.count * n);
    for (let i = 0; i < a.count; i += 1)
      for (let c = 0; c < n; c += 1) out[i * n + c] = a.getComponent(i, c);
    return new BufferAttribute(out, n);
  };
  const to = new BufferGeometry();
  to.setAttribute("position", plain("position", 3));
  to.setAttribute("normal", plain("normal", 3));
  to.setAttribute("uv", plain("uv", 2));
  to.applyMatrix4(from.matrix);
  return {
    position: to.getAttribute("position").array as Float32Array,
    normal: to.getAttribute("normal").array as Float32Array,
    uv: to.getAttribute("uv").array as Float32Array,
    index: g.index!.array,
  };
}

/** What is made for his left, for his right. */
function mirrored(p: Piece): Piece {
  const flip = (a: Float32Array) => a.map((v, i) => (i % 3 === 0 ? -v : v));
  const index = Uint32Array.from(p.index);
  for (let i = 0; i < index.length; i += 3)
    [index[i], index[i + 1]] = [index[i + 1], index[i]];
  return {
    position: flip(p.position),
    normal: flip(p.normal),
    uv: p.uv,
    index,
  };
}

/** Every plate he is made of: its name in clank.py, and on which side. */
export type Plate =
  | "helm"
  | "chest"
  | "skirt"
  | "sword"
  | `${"pauldron" | "arm" | "fore" | "hand" | "thigh" | "shin" | "foot"}${"L" | "R"}`;

const SIDES = ["pauldron", "arm", "fore", "thigh", "shin", "foot"];

/**
 * All of his plates as one shape, so that he is one thing to draw and one
 * shadow: each is put where its joint is, and never bent.
 */
export class Plates {
  readonly geometry = new BufferGeometry();
  readonly at = {} as Record<Plate, Matrix4>;
  private readonly spans: {
    at: Matrix4;
    from: Piece;
    start: number;
  }[] = [];
  private readonly position: Float32Array;
  private readonly normal: Float32Array;

  constructor(group: Group) {
    const has = new Map<string, Piece>();
    for (const o of group.children)
      if (o instanceof Mesh) has.set(o.name.replace(/[._]\d+$/, ""), read(o));
    const all: [Plate, Piece][] = (
      ["helm", "chest", "skirt", "sword"] as const
    ).map((n): [Plate, Piece] => [n, has.get(n)!]);
    for (const n of SIDES) {
      all.push([`${n}L` as Plate, has.get(n)!]);
      all.push([`${n}R` as Plate, mirrored(has.get(n)!)]);
    }
    all.push(
      ["handL", has.get("fist")!],
      ["handR", mirrored(has.get("point")!)]
    );
    const many = all.reduce((n, [, p]) => n + p.position.length / 3, 0);
    this.position = new Float32Array(many * 3);
    this.normal = new Float32Array(many * 3);
    const uv = new Float32Array(many * 2);
    const index: number[] = [];
    let start = 0;
    for (const [name, from] of all) {
      this.at[name] = new Matrix4();
      this.spans.push({ at: this.at[name], from, start });
      uv.set(from.uv, start * 2);
      for (let i = 0; i < from.index.length; i += 1)
        index.push(from.index[i] + start);
      start += from.position.length / 3;
    }
    const { geometry: g } = this;
    g.setAttribute("position", new BufferAttribute(this.position, 3));
    g.setAttribute("normal", new BufferAttribute(this.normal, 3));
    g.setAttribute("uv", new BufferAttribute(uv, 2));
    g.setIndex(index);
    // Wherever his arms are, and his sword.
    g.boundingSphere = new Sphere(new Vector3(0, 1, 0), 1.5);
  }

  /** Every plate to where its joint is now. */
  put(): void {
    const { position: to, normal: turned } = this;
    for (const { at, from, start } of this.spans) {
      const e = at.elements;
      const { position: p, normal: n } = from;
      for (let i = 0, k = start * 3; i < p.length; i += 3, k += 3) {
        const [x, y, z] = [p[i], p[i + 1], p[i + 2]];
        to[k] = e[0] * x + e[4] * y + e[8] * z + e[12];
        to[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
        to[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        const [a, b, c] = [n[i], n[i + 1], n[i + 2]];
        turned[k] = e[0] * a + e[4] * b + e[8] * c;
        turned[k + 1] = e[1] * a + e[5] * b + e[9] * c;
        turned[k + 2] = e[2] * a + e[6] * b + e[10] * c;
      }
    }
    this.geometry.getAttribute("position").needsUpdate = true;
    this.geometry.getAttribute("normal").needsUpdate = true;
  }
}
