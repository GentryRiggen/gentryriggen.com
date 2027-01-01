import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  Euler,
  Matrix4,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";

/**
 * The animals, each one geometry of a few hundred triangles. They face +z with
 * their feet at y = 0, about 1 long. Every corner says which part it is of, and
 * the joint that part turns about, so the shader can walk them.
 */

/** What a corner belongs to: the shader's own numbers. */
const BODY = 0;
/** 1 to 4: front left, front right, back left, back right. */
const LEG = [1, 2, 3, 4] as const;
const HEAD = 5;
const TAIL = 6;
const WING = [7, 8] as const;

type At = [number, number, number];

export class Beast {
  private readonly p: number[] = [];
  private readonly n: number[] = [];
  private readonly c: number[] = [];
  private readonly part: number[] = [];
  private readonly joint: number[] = [];
  private now = BODY;
  private at: At = [0, 0, 0];

  /** Corners so far. */
  get count(): number {
    return this.part.length;
  }

  /** What is added next turns about `at`. */
  of(part: number, at: At = [0, 0, 0]): this {
    this.now = part;
    this.at = at;
    return this;
  }

  private put(
    g: BufferGeometry,
    paint: number,
    at: At,
    size: At,
    turn: At,
    low: number
  ): this {
    const flat = g.index ? g.toNonIndexed() : g;
    const m = new Matrix4().compose(
      new Vector3(...at),
      new Quaternion().setFromEuler(new Euler(...turn)),
      new Vector3(...size)
    );
    flat.applyMatrix4(m);
    const [pos, nor] = [
      flat.getAttribute("position"),
      flat.getAttribute("normal"),
    ];
    const top = new Color(paint);
    const under = top.clone().multiplyScalar(low);
    const c = new Color();
    for (let i = 0; i < pos.count; i += 1) {
      this.p.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      this.n.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      c.lerpColors(under, top, Math.min(1, Math.max(0, nor.getY(i) + 0.75)));
      this.c.push(c.r, c.g, c.b);
      this.part.push(this.now);
      this.joint.push(...this.at);
    }
    return this;
  }

  lump(
    paint: number,
    at: At,
    size: At,
    turn: At = [0, 0, 0],
    detail = 1
  ): this {
    const g = new SphereGeometry(1, 5 + detail * 2, 3 + detail);
    return this.put(g, paint, at, size, turn, 0.62);
  }
  block(paint: number, at: At, size: At, turn: At = [0, 0, 0]): this {
    return this.put(new BoxGeometry(1, 1, 1), paint, at, size, turn, 0.7);
  }

  done(): BufferGeometry {
    const g = new BufferGeometry();
    const set = (name: string, list: number[], n: number) =>
      g.setAttribute(name, new BufferAttribute(new Float32Array(list), n));
    set("position", this.p, 3);
    set("normal", this.n, 3);
    set("color", this.c, 3);
    set("part", this.part, 1);
    set("joint", this.joint, 3);
    return g;
  }
}

/** Four straight legs with a hoof on each. */
function legs(
  b: Beast,
  paint: number,
  hoof: number,
  wide: number,
  long: number,
  high: number,
  thick: number
): void {
  LEG.forEach((part, i) => {
    const x = (i % 2 ? 1 : -1) * wide;
    const z = i < 2 ? long : -long;
    b.of(part, [x, high, z]);
    b.block(paint, [x, high / 2 + 0.03, z], [thick, high, thick]);
    b.block(hoof, [x, 0.035, z], [thick * 1.15, 0.07, thick * 1.25]);
  });
}

function eyes(b: Beast, x: number, y: number, z: number, r = 0.02): void {
  for (const side of [-1, 1])
    b.lump(0x14100e, [side * x, y, z], [r, r, r], [0, 0, 0], 0);
}

function sheep(): BufferGeometry {
  const b = new Beast();
  const wool = 0xe9e0cc;
  const face = 0x3a322e;
  legs(b, face, 0x1d1816, 0.13, 0.2, 0.26, 0.065);
  b.of(BODY);
  b.lump(wool, [0, 0.45, 0], [0.24, 0.225, 0.37], [0, 0, 0], 3);
  // The fleece in a few heaps.
  for (const [x, y, z, r] of [
    [0.1, 0.56, 0.17, 0.15],
    [-0.11, 0.57, 0.08, 0.16],
    [0.09, 0.58, -0.12, 0.17],
    [-0.08, 0.55, -0.22, 0.15],
    [0.17, 0.43, 0.02, 0.13],
    [-0.17, 0.43, -0.04, 0.13],
  ])
    b.lump(wool, [x, y, z], [r, r * 0.85, r]);
  b.of(HEAD, [0, 0.56, 0.3]);
  b.lump(wool, [0, 0.62, 0.34], [0.12, 0.12, 0.12]);
  b.lump(face, [0, 0.6, 0.47], [0.075, 0.085, 0.13], [0.35, 0, 0], 2);
  b.lump(wool, [0, 0.71, 0.4], [0.08, 0.05, 0.08]);
  for (const s of [-1, 1])
    b.lump(
      face,
      [s * 0.125, 0.64, 0.4],
      [0.07, 0.022, 0.035],
      [0, 0, s * -0.35]
    );
  eyes(b, 0.064, 0.645, 0.5);
  b.of(TAIL, [0, 0.52, -0.34]);
  b.lump(wool, [0, 0.45, -0.38], [0.05, 0.09, 0.05]);
  return b.done();
}

function goat(): BufferGeometry {
  const b = new Beast();
  const coat = 0x8a5a38;
  const pale = 0xe6d3b2;
  legs(b, 0x5a3a26, 0x1d1512, 0.1, 0.21, 0.33, 0.055);
  b.of(BODY);
  b.lump(coat, [0, 0.46, 0], [0.165, 0.17, 0.35], [0, 0, 0], 3);
  b.lump(pale, [0, 0.41, -0.02], [0.15, 0.14, 0.27], [0, 0, 0], 2);
  b.lump(0x3f281b, [0, 0.6, -0.02], [0.035, 0.04, 0.3]);
  b.of(HEAD, [0, 0.52, 0.27]);
  b.lump(coat, [0, 0.62, 0.34], [0.075, 0.17, 0.09], [0.5, 0, 0], 2);
  b.lump(coat, [0, 0.76, 0.47], [0.07, 0.075, 0.14], [0.3, 0, 0], 2);
  b.lump(pale, [0, 0.72, 0.57], [0.05, 0.05, 0.05]);
  b.lump(pale, [0, 0.62, 0.55], [0.025, 0.08, 0.025], [0.2, 0, 0], 0);
  for (const s of [-1, 1]) {
    b.lump(coat, [s * 0.11, 0.77, 0.41], [0.065, 0.02, 0.03], [0, 0, s * -0.5]);
    // Horns that sweep back.
    b.block(
      0xcdbb94,
      [s * 0.04, 0.88, 0.4],
      [0.032, 0.15, 0.036],
      [-0.45, 0, 0]
    );
    b.block(
      0xb39f78,
      [s * 0.05, 0.96, 0.32],
      [0.024, 0.12, 0.026],
      [-1.15, 0, 0]
    );
  }
  eyes(b, 0.06, 0.79, 0.5);
  b.of(TAIL, [0, 0.55, -0.32]);
  b.lump(0x3f281b, [0, 0.62, -0.36], [0.03, 0.075, 0.03], [-0.4, 0, 0], 0);
  return b.done();
}

function pig(): BufferGeometry {
  const b = new Beast();
  const skin = 0xd99a86;
  const spot = 0x4c3833;
  legs(b, 0xc4826f, 0x4a322c, 0.12, 0.2, 0.18, 0.08);
  b.of(BODY);
  b.lump(skin, [0, 0.33, 0], [0.215, 0.2, 0.37], [0, 0, 0], 3);
  b.lump(spot, [0.1, 0.42, -0.1], [0.12, 0.115, 0.13], [0, 0, 0], 2);
  b.lump(spot, [-0.12, 0.4, 0.14], [0.1, 0.11, 0.1], [0, 0, 0], 2);
  b.of(HEAD, [0, 0.36, 0.28]);
  b.lump(skin, [0, 0.38, 0.38], [0.145, 0.14, 0.15], [0, 0, 0], 2);
  b.lump(skin, [0, 0.34, 0.5], [0.075, 0.068, 0.08], [0, 0, 0], 1);
  b.lump(0xe8b0a0, [0, 0.34, 0.57], [0.062, 0.055, 0.02], [0, 0, 0], 1);
  for (const s of [-1, 1])
    b.lump(
      spot,
      [s * 0.1, 0.5, 0.38],
      [0.055, 0.07, 0.022],
      [0.5, 0, s * -0.3]
    );
  eyes(b, 0.085, 0.42, 0.49, 0.018);
  b.of(TAIL, [0, 0.4, -0.35]);
  b.block(skin, [0.01, 0.43, -0.39], [0.025, 0.08, 0.025], [0.5, 0, 0.5]);
  b.block(skin, [-0.01, 0.48, -0.4], [0.06, 0.025, 0.025], [0.2, 0.5, 0]);
  return b.done();
}

function crab(): BufferGeometry {
  const b = new Beast();
  const shell = 0xd4532c;
  const leg = 0xb8401f;
  LEG.forEach((part, i) => {
    const s = i % 2 ? 1 : -1;
    const z = i < 2 ? 0.1 : -0.12;
    b.of(part, [s * 0.2, 0.2, z]);
    for (const k of [0, 1]) {
      const zz = z + (k - 0.5) * 0.12;
      b.block(
        leg,
        [s * 0.33, 0.22, zz],
        [0.22, 0.035, 0.045],
        [0, 0, s * 0.35]
      );
      b.block(leg, [s * 0.47, 0.12, zz], [0.04, 0.24, 0.035], [0, 0, s * 0.3]);
    }
  });
  b.of(BODY);
  b.lump(shell, [0, 0.22, 0], [0.3, 0.13, 0.22], [0, 0, 0], 3);
  b.lump(0xf0c49a, [0, 0.16, 0.02], [0.26, 0.08, 0.19], [0, 0, 0], 2);
  b.of(HEAD, [0, 0.24, 0.12]);
  for (const s of [-1, 1]) {
    b.block(leg, [s * 0.07, 0.38, 0.17], [0.022, 0.14, 0.022]);
    b.lump(0x17110f, [s * 0.07, 0.46, 0.17], [0.034, 0.038, 0.034]);
    b.block(leg, [s * 0.3, 0.26, 0.26], [0.06, 0.06, 0.2], [0, s * 0.5, 0]);
    b.lump(
      shell,
      [s * 0.34, 0.3, 0.4],
      [s < 0 ? 0.12 : 0.09, 0.085, 0.13],
      [0, s * -0.3, 0],
      2
    );
    b.block(
      0xf0c49a,
      [s * 0.27, 0.32, 0.51],
      [0.035, 0.05, 0.13],
      [0, s * -0.45, 0]
    );
  }
  return b.done();
}

/** A bird that swims, stands and flies. */
function bird(
  body: number,
  head: number,
  breast: number,
  beak: number,
  tip: number,
  ring: number | null
): BufferGeometry {
  const b = new Beast();
  LEG.slice(0, 2).forEach((part, i) => {
    const x = i ? 0.07 : -0.07;
    b.of(part, [x, 0.14, 0]);
    b.block(beak, [x, 0.07, 0], [0.025, 0.14, 0.025]);
    b.block(beak, [x, 0.01, 0.04], [0.07, 0.02, 0.11]);
  });
  b.of(BODY);
  b.lump(body, [0, 0.27, -0.03], [0.165, 0.14, 0.32], [-0.08, 0, 0], 3);
  b.lump(breast, [0, 0.25, 0.13], [0.15, 0.13, 0.18], [0, 0, 0], 2);
  b.of(TAIL, [0, 0.3, -0.3]);
  b.block(tip, [0, 0.33, -0.4], [0.13, 0.03, 0.2], [0.35, 0, 0]);
  b.of(HEAD, [0, 0.3, 0.2]);
  b.lump(head, [0, 0.4, 0.24], [0.065, 0.14, 0.07], [0.2, 0, 0], 1);
  if (ring !== null)
    b.lump(ring, [0, 0.37, 0.235], [0.072, 0.02, 0.078], [0.2, 0, 0], 1);
  b.lump(head, [0, 0.53, 0.29], [0.09, 0.088, 0.105], [0, 0, 0], 2);
  b.block(beak, [0, 0.505, 0.42], [0.06, 0.028, 0.14], [0.08, 0, 0]);
  eyes(b, 0.077, 0.55, 0.335, 0.016);
  WING.forEach((part, i) => {
    const s = i ? 1 : -1;
    b.of(part, [s * 0.12, 0.35, 0.02]);
    // Folded in, it lies along the side; the shader opens it.
    b.block(body, [s * 0.3, 0.35, 0], [0.36, 0.03, 0.27]);
    b.block(tip, [s * 0.57, 0.35, -0.04], [0.2, 0.024, 0.18], [0, s * 0.2, 0]);
  });
  return b.done();
}
const mallard = () =>
  bird(0x9a8a76, 0x1f5a3c, 0x6b3d26, 0xe0a42c, 0x39393f, 0xf0ece0);
const gull = () => bird(0xb4bcc4, 0xf4f2ec, 0xf6f4ee, 0xe79a28, 0x2e3136, null);

/** Two wings and a dark stripe between. White: each has its own colour. */
export function butterfly(): BufferGeometry {
  const b = new Beast();
  b.of(BODY).block(0x2a2320, [0, 0, 0], [0.08, 0.06, 0.55]);
  WING.forEach((part, i) => {
    const s = i ? 1 : -1;
    b.of(part, [0, 0, 0]);
    b.block(0xffffff, [s * 0.3, 0, 0.14], [0.5, 0.01, 0.42], [0, s * 0.35, 0]);
    b.block(
      0xd8d8d8,
      [s * 0.23, 0, -0.2],
      [0.36, 0.01, 0.32],
      [0, s * -0.4, 0]
    );
  });
  return b.done();
}

export type Kin = "sheep" | "goat" | "pig" | "crab" | "mallard" | "gull";
export const KIN: Record<Kin, () => BufferGeometry> = {
  sheep,
  goat,
  pig,
  crab,
  mallard,
  gull,
};
