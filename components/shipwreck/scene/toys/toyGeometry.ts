import {
  BoxGeometry,
  BufferAttribute,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Matrix4,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { ToyKind } from "./avalanche";

/**
 * The toys, made in code (generic toy shapes: no maker's design, name or
 * figure). Drawn as giants, so a child sees them from across the storm:
 * a brick is some 5 m long here. Metres, y up, the waterline at y = 0.
 * White parts take the instance's colour; coloured ones multiply it, so
 * eyes stay dark and rims stay pale.
 */

type Part = {
  g: BufferGeometry;
  /** sRGB; white: the toy's own colour. */
  c?: number;
  at?: readonly [number, number, number];
  rot?: readonly [number, number, number];
  scale?: readonly [number, number, number];
};

const tint = new Color();

function build(parts: Part[]): BufferGeometry {
  const made = parts.map(({ g, c = 0xffffff, at, rot, scale }) => {
    const geo = g.index ? g.toNonIndexed() : g.clone();
    geo.deleteAttribute("uv");
    const m = new Matrix4();
    if (rot) {
      const rx = new Matrix4().makeRotationX(rot[0]);
      const ry = new Matrix4().makeRotationY(rot[1]);
      const rz = new Matrix4().makeRotationZ(rot[2]);
      m.multiply(ry).multiply(rz).multiply(rx);
    }
    if (scale) m.scale(new Vector3(...scale));
    if (at) m.setPosition(...at);
    geo.applyMatrix4(m);
    const n = geo.getAttribute("position").count;
    const colour = new Float32Array(n * 3);
    tint.setHex(c);
    for (let i = 0; i < n; i += 1) tint.toArray(colour, i * 3);
    geo.setAttribute("color", new BufferAttribute(colour, 3));
    g.dispose();
    return geo;
  });
  const out = mergeGeometries(made);
  for (const g of made) g.dispose();
  return out;
}

const box = (x: number, y: number, z: number) => new BoxGeometry(x, y, z);
/**
 * `fine` for the beach, where a toy is held up close; the thousand in the
 * storm are plainer (an iPad mini draws them all), and those too far off to
 * show it plainer still; `giant` is the one duck as big as a house. Set
 * while one is built.
 */
export type ToyDetail = "giant" | "fine" | "near" | "far";
let detail: ToyDetail = "fine";
const FINER: Record<ToyDetail, number> = {
  giant: 1.6,
  fine: 1,
  near: 0.62,
  far: 0.42,
};
const LEAST: Record<ToyDetail, number> = { giant: 5, fine: 1, near: 5, far: 4 };
const sides = (n: number) =>
  Math.max(LEAST[detail], Math.round(n * FINER[detail]));
const ball = (r: number, w = 12, h = 8) =>
  new SphereGeometry(
    r,
    Math.max(detail === "far" ? 5 : 3, sides(w)),
    Math.max(detail === "far" ? 3 : 4, sides(h) - (detail === "far" ? 1 : 0))
  );

/** A soft arm or blade through `points`, `from` thick tapering to `to`. */
function limb(
  points: readonly (readonly [number, number, number])[],
  from: number,
  to: number,
  rings = 8,
  round = 7
): BufferGeometry {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
  const g = new TubeGeometry(curve, rings, 1, round);
  const at = g.getAttribute("position");
  const v = new Vector3();
  const c = new Vector3();
  for (let j = 0; j <= rings; j += 1) {
    curve.getPointAt(j / rings, c);
    // The last ring closes to a round tip.
    const w = j === rings ? 0.02 : from + (to - from) * (j / rings);
    for (let i = 0; i <= round; i += 1) {
      const n = j * (round + 1) + i;
      v.fromBufferAttribute(at, n).sub(c).multiplyScalar(w).add(c);
      at.setXYZ(n, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

const DARK = 0x14161a;
const WHITE = 0xffffff;

/** A toy brick with `nx` × `nz` round studs, 1.3 m a stud. */
function brick(nx: number, nz: number): BufferGeometry {
  const s = 1.3;
  const parts: Part[] = [{ g: box(nx * s, 1.55, nz * s), at: [0, 0.35, 0] }];
  for (let i = 0; i < nx; i += 1)
    for (let k = 0; k < nz; k += 1)
      parts.push({
        g:
          detail === "fine"
            ? new CylinderGeometry(0.4, 0.4, 0.34, 14, 1)
            : openStud(detail === "far" ? 4 : 7),
        at: [(i - (nx - 1) / 2) * s, 1.28, (k - (nz - 1) / 2) * s],
      });
  return build(parts);
}

/** A stud with no underside: nobody sees it, and there are thousands. */
function openStud(round: number): BufferGeometry {
  const g = new CylinderGeometry(0.4, 0.4, 0.34, round, 1).toNonIndexed();
  // Side faces, then the top cap, then the bottom's (left out).
  const kept = (g.getAttribute("position").count / 4) * 3;
  for (const name of ["position", "normal", "uv"]) {
    const a = g.getAttribute(name) as BufferAttribute;
    g.setAttribute(
      name,
      new BufferAttribute(a.array.slice(0, kept * a.itemSize), a.itemSize)
    );
  }
  g.clearGroups();
  return g;
}

function octopus(): BufferGeometry {
  const parts: Part[] = [
    { g: ball(2.1, 16, 12), at: [0, 2.7, 0], scale: [1, 1.18, 1] },
    { g: ball(1.9, 14, 6), at: [0, 0.9, 0], scale: [1.1, 0.55, 1.1] },
  ];
  for (const s of [1, -1]) {
    parts.push({ g: ball(0.66, 10, 8), c: WHITE, at: [1.6, 3, 0.85 * s] });
    parts.push({ g: ball(0.32, 8, 6), c: DARK, at: [2.12, 3.05, 0.92 * s] });
  }
  // Eight arms, lying out and curling up at the tip.
  for (let i = 0; i < 8; i += 1) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    const out = (r: number, y: number, turn = 0) =>
      [Math.cos(a + turn) * r, y, Math.sin(a + turn) * r] as const;
    parts.push({
      g: limb(
        [
          out(1.2, 0.9),
          out(2.7, 0.5),
          out(4.1, 0.32, 0.06),
          out(5.2, 0.8, 0.14),
          out(5.5, 1.8, 0.2),
          out(5, 2.35, 0.25),
        ],
        0.72,
        0.3,
        sides(9),
        sides(8)
      ),
    });
  }
  return build(parts);
}

function dragon(): BufferGeometry {
  const belly = 0xf4e3a0;
  const parts: Part[] = [
    { g: ball(1.7, 14, 10), at: [0, 1.2, 0], scale: [1.75, 0.95, 1] },
    { g: ball(1.3, 10, 8), c: belly, at: [0.7, 0.9, 0], scale: [1.6, 0.8, 1] },
    // Neck, head and snout.
    {
      g: new CylinderGeometry(0.62, 0.95, 3, 9),
      at: [2.9, 2.9, 0],
      rot: [0, 0, -0.5],
    },
    { g: ball(1.05, 12, 8), at: [3.9, 4.5, 0], scale: [1.25, 0.95, 0.95] },
    { g: box(1.4, 0.75, 1.05), at: [5.05, 4.25, 0] },
    // Tail, with its spade.
    {
      g: new ConeGeometry(0.95, 4.4, 9),
      at: [-4.3, 1.75, 0],
      rot: [0, 0, 1.25],
    },
    {
      g: new ConeGeometry(0.75, 1.5, 4),
      at: [-6.4, 2.55, 0],
      rot: [0, 0, 1.2],
    },
  ];
  for (const s of [1, -1]) {
    parts.push({ g: ball(0.3, 8, 6), c: WHITE, at: [4.35, 5, 0.72 * s] });
    parts.push({ g: ball(0.15, 6, 5), c: DARK, at: [4.55, 5.05, 0.9 * s] });
    parts.push({
      g: new ConeGeometry(0.25, 1.1, 6),
      c: belly,
      at: [3.3, 5.6, 0.5 * s],
      rot: [0, 0, 0.5],
    });
    // Wings: two flat vanes, held up.
    parts.push({
      g: new ConeGeometry(1.9, 4.6, 3, 1),
      at: [-0.4, 3.9, 2.5 * s],
      rot: [0.75 * s, 0, 0],
      scale: [1, 1, 0.16],
    });
  }
  for (let i = 0; i < 5; i += 1)
    parts.push({
      g: new ConeGeometry(0.4, 0.9, 4),
      c: belly,
      at: [1.4 - i * 1.15, 2.95 - Math.abs(i - 1.5) * 0.17, 0],
    });
  return build(parts);
}

function flower(): BufferGeometry {
  const parts: Part[] = [
    { g: ball(1, 12, 8), c: 0xffc928, at: [0, 0.75, 0], scale: [1, 0.55, 1] },
  ];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    parts.push({
      g: ball(1.15, 10, 6),
      at: [Math.cos(a) * 1.75, 0.5, Math.sin(a) * 1.75],
      rot: [0, -a, 0.12],
      scale: [1, 0.3, 0.75],
    });
  }
  return build(parts);
}

function flipper(): BufferGeometry {
  return build([
    { g: box(2, 0.9, 1.5), at: [-1.9, 0.7, 0] },
    { g: box(1.5, 0.4, 0.95), c: DARK, at: [-2.1, 1, 0] },
    // The blade, wider to its end, with ribs.
    {
      g: new CylinderGeometry(2.7, 1.1, 4.2, 4, 1),
      at: [1.1, 0.45, 0],
      rot: [0, 0, -Math.PI / 2],
      scale: [0.13, 1, 0.72],
    },
    { g: box(3.9, 0.35, 0.2), at: [1.1, 0.75, 0.85] },
    { g: box(3.9, 0.35, 0.2), at: [1.1, 0.75, -0.85] },
  ]);
}

function raft(): BufferGeometry {
  return build([
    {
      g: new TorusGeometry(2.5, 0.85, sides(8), sides(20)),
      at: [0, 0.5, 0],
      rot: [Math.PI / 2, 0, 0],
      scale: [1.25, 1, 1],
    },
    {
      g: new CylinderGeometry(2.3, 2.3, 0.3, sides(16)),
      c: 0x8f959c,
      at: [0, 0.2, 0],
      scale: [1.25, 1, 1],
    },
  ]);
}

/** A bath duck (the other spill's: `DUCKS_SPILLED`). */
export function duckGeometry(as: ToyDetail = "near"): BufferGeometry {
  detail = as;
  const beak = 0xff7a1a;
  const parts: Part[] = [
    { g: ball(2.2, 16, 10), at: [0, 1, 0], scale: [1.35, 0.85, 1.05] },
    {
      g: new ConeGeometry(1.25, 2.2, 9),
      at: [-2.8, 1.9, 0],
      rot: [0, 0, 0.95],
      scale: [1, 1, 0.9],
    },
    { g: ball(1.6, 16, 12), at: [1.5, 3.4, 0] },
    { g: box(1.3, 0.36, 1.25), c: beak, at: [3.2, 3.25, 0] },
    { g: box(1, 0.26, 1), c: beak, at: [3.05, 2.92, 0] },
  ];
  for (const s of [1, -1]) {
    parts.push({ g: ball(0.3, 8, 6), c: DARK, at: [2.6, 3.95, 0.8 * s] });
    parts.push({
      g: ball(1.2, 10, 6),
      at: [-0.4, 1.4, 2 * s],
      scale: [1.3, 0.75, 0.4],
    });
  }
  detail = "fine";
  return build(parts);
}

/** The beach's other finds and its litter, about the same size. */
export type BeachShape =
  | "tank"
  | "speargun"
  | "vest"
  | "grass"
  | "shark"
  | "bottle"
  | "cup"
  | "rope"
  | "top"
  | "can"
  | "net"
  | "cutlass";

export function beachGeometry(shape: BeachShape): BufferGeometry {
  switch (shape) {
    case "tank":
      return build([
        ...[1, -1].flatMap((s): Part[] => [
          {
            g: new CylinderGeometry(0.8, 0.8, 3.4, 14),
            at: [0, 1, 0.85 * s],
            rot: [0, 0, Math.PI / 2],
          },
          { g: ball(0.8, 14, 8), at: [1.7, 1, 0.85 * s] },
          {
            g: new CylinderGeometry(0.28, 0.28, 0.6, 9),
            c: 0x3a3f47,
            at: [2.65, 1, 0.85 * s],
            rot: [0, 0, Math.PI / 2],
          },
        ]),
        { g: box(0.5, 0.5, 2.6), c: 0x3a3f47, at: [0.3, 1.75, 0] },
        { g: box(0.5, 0.5, 2.6), c: 0x3a3f47, at: [-1, 1.75, 0] },
      ]);
    case "speargun":
      return build([
        {
          g: new CylinderGeometry(0.24, 0.24, 6, 9),
          at: [0, 0.9, 0],
          rot: [0, 0, Math.PI / 2],
        },
        {
          g: new ConeGeometry(0.42, 1.1, 9),
          c: 0xf4f6f8,
          at: [3.5, 0.9, 0],
          rot: [0, 0, -Math.PI / 2],
        },
        { g: box(1.6, 0.7, 0.6), at: [-1.8, 0.8, 0] },
        { g: box(0.5, 1.5, 0.45), at: [-2.2, 0.1, 0], rot: [0, 0, -0.25] },
      ]);
    case "vest":
      return build([
        { g: box(1.35, 3, 0.95), at: [-0.95, 1.5, 0] },
        { g: box(1.35, 3, 0.95), at: [0.95, 1.5, 0] },
        {
          g: new TorusGeometry(1.05, 0.42, 8, 14, Math.PI),
          at: [0, 3, -0.1],
        },
        { g: box(3.5, 0.4, 1.05), c: DARK, at: [0, 1.1, 0] },
        { g: box(0.6, 0.55, 1.2), c: 0xf4f6f8, at: [0, 1.1, 0.02] },
      ]);
    case "grass":
      return build([
        ...[-1.6, -0.8, 0, 0.8, 1.6].map((x, i): Part => {
          const z = (i % 2) * 0.5 - 0.25;
          const tall = [3.6, 4.6, 5.2, 4.3, 3.4][i];
          return {
            g: limb(
              [
                [x * 0.45, 0.1, z],
                [x * 0.62, tall * 0.4, z * 1.4],
                [x * 0.95, tall * 0.75, z],
                [x * 1.6, tall, z * 0.4],
              ],
              0.42,
              0.16
            ),
          };
        }),
        {
          g: new CylinderGeometry(1.05, 1.15, 0.4, 14),
          at: [0, 0.2, 0],
        },
      ]);
    case "shark":
      return build([
        { g: ball(1.15, 16, 10), at: [0, 1.2, 0], scale: [2.5, 0.95, 0.9] },
        {
          g: ball(1, 12, 8),
          c: 0xf4f6f8,
          at: [0.4, 0.82, 0],
          scale: [2.3, 0.7, 0.82],
        },
        // Fin, tail and side fins.
        {
          g: new ConeGeometry(0.85, 1.7, 4),
          at: [-0.1, 2.75, 0],
          rot: [0, 0, 0.35],
          scale: [1, 1, 0.22],
        },
        {
          g: new ConeGeometry(0.8, 2.1, 4),
          at: [-3.3, 2.1, 0],
          rot: [0, 0, 0.7],
          scale: [1, 1, 0.22],
        },
        {
          g: new ConeGeometry(0.6, 1.4, 4),
          at: [-3.1, 0.7, 0],
          rot: [0, 0, 2.3],
          scale: [1, 1, 0.22],
        },
        ...[1, -1].flatMap((s): Part[] => [
          {
            g: new ConeGeometry(0.6, 1.8, 4),
            at: [0.6, 0.75, 1.35 * s],
            rot: [1.9 * s, 0, 0],
            scale: [1, 1, 0.25],
          },
          { g: ball(0.17, 8, 6), c: DARK, at: [2.05, 1.55, 0.72 * s] },
        ]),
        { g: box(0.7, 0.12, 1.1), c: DARK, at: [2.2, 0.85, 0] },
      ]);
    case "bottle":
      return build([
        {
          g: new CylinderGeometry(0.85, 0.85, 3.6, 14),
          at: [-0.4, 0.85, 0],
          rot: [0, 0, Math.PI / 2],
        },
        {
          g: new CylinderGeometry(0.32, 0.85, 1.1, 14),
          at: [1.9, 0.85, 0],
          rot: [0, 0, -Math.PI / 2],
        },
        {
          g: new CylinderGeometry(0.42, 0.42, 0.5, 12),
          c: 0x2a62b8,
          at: [2.65, 0.85, 0],
          rot: [0, 0, Math.PI / 2],
        },
      ]);
    case "cup":
      return build([
        {
          g: new CylinderGeometry(1.15, 0.8, 2.6, 16, 1, true),
          at: [0, 1.1, 0],
          rot: [0, 0, 1.25],
        },
        {
          g: new CylinderGeometry(0.8, 0.8, 0.12, 16),
          at: [1.25, 0.72, 0],
          rot: [0, 0, 1.25],
        },
      ]);
    case "rope":
      return build(
        [0, 1, 2].map((i) => ({
          g: new TorusGeometry(1.7 - i * 0.35, 0.26, 7, 18),
          at: [i * 0.3, 0.3 + i * 0.3, i * 0.2] as const,
          rot: [Math.PI / 2 + 0.12 * i, 0, 0] as const,
        }))
      );
    case "top":
      return build([
        { g: new CylinderGeometry(1.1, 1.15, 0.8, 18), at: [0, 0.4, 0] },
      ]);
    case "net":
      // A square of rigging: ropes both ways, a little slack in them.
      return build(
        [0, 1].flatMap((way) =>
          [-2, -1, 0, 1, 2].map((i): Part => {
            const at = (u: number): [number, number, number] => {
              const y = 0.35 + 0.5 * (1 - (u / 2.6) ** 2) + 0.1 * way;
              return way ? [u, y, i * 1.1] : [i * 1.1, y, u];
            };
            return {
              g: limb([at(-2.6), at(-1), at(1), at(2.6)], 0.17, 0.17, 6, 6),
            };
          })
        )
      );
    case "cutlass":
      return build([
        {
          g: limb(
            [
              [-0.6, 0.7, 0],
              [1.2, 0.7, 0.1],
              [2.8, 0.7, 0.5],
              [4.1, 0.7, 1.3],
            ],
            0.52,
            0.2,
            10,
            8
          ),
          scale: [1, 1, 1],
        },
        { g: box(0.4, 0.5, 2), at: [-0.7, 0.7, 0] },
        {
          g: new CylinderGeometry(0.3, 0.3, 1.7, 10),
          c: 0x5a4030,
          at: [-1.6, 0.7, 0],
          rot: [0, 0, Math.PI / 2],
        },
        { g: ball(0.42, 10, 8), at: [-2.5, 0.7, 0] },
      ]);
    case "can":
      return build([
        {
          g: new CylinderGeometry(1, 1, 3, 18),
          at: [0, 1, 0],
          rot: [0, 0, Math.PI / 2],
        },
        {
          g: new CylinderGeometry(0.8, 0.8, 3.1, 18),
          c: 0xaab0b8,
          at: [0, 1, 0],
          rot: [0, 0, Math.PI / 2],
        },
      ]);
  }
}

/** A toy, as plain as where it is seen from allows. */
export function toyGeometry(
  kind: ToyKind,
  as: ToyDetail = "near"
): BufferGeometry {
  detail = as;
  const g = shapeOf(kind);
  detail = "fine";
  return g;
}

function shapeOf(kind: ToyKind): BufferGeometry {
  switch (kind) {
    case "brick":
      return brick(4, 2);
    case "square":
      return brick(2, 2);
    case "octopus":
      return octopus();
    case "dragon":
      return dragon();
    case "flower":
      return flower();
    case "flipper":
      return flipper();
    case "raft":
      return raft();
  }
}

const BRICKS = [
  0xe3231b, 0x1467d8, 0xffce12, 0x1ea04a, 0xff7c1a, 0xf4f6f8, 0x7ed03a,
  0x18b5cf,
];
/** Each kind's colours (sRGB). */
export const TOY_COLOURS: Record<ToyKind, readonly number[]> = {
  brick: BRICKS,
  square: BRICKS,
  octopus: [0xe0338f, 0x8a3fd1, 0x2b2f38, 0xff5a2c, 0x18b5cf, 0x2fa84f],
  dragon: [0x27b34f, 0xd8232a, 0x1467d8],
  flower: [0xffffff, 0xff6fae, 0xe3231b, 0xffe45c],
  flipper: [0x1b8df0, 0x7ed03a, 0xe3231b],
  raft: [0xff6a13, 0xffce12],
};
/** How big each is drawn against the brick's scale. */
export const TOY_SIZE: Record<ToyKind, number> = {
  brick: 1.05,
  square: 1,
  octopus: 1.25,
  dragon: 1.2,
  flower: 1.05,
  flipper: 1,
  raft: 1.15,
};
