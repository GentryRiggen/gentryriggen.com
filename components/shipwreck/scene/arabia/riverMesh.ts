import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";
import { Painter } from "@/components/shipwreck/bath/paint";
import { TREE_KINDS, woodWall } from "./foliage";
import { hash, noise, smooth } from "./noise";

/**
 * The Missouri near Parkville on a September evening in 1856, built in code
 * (README, "The Arabia's evening"): brown water between two wooded banks,
 * bending out of sight both ways, low bluffs behind. The real river's woods
 * were cottonwoods and willows; this bend's shape is ours. Lengths grow with
 * the ship in the story (`k`), heights do not.
 * Scene axes: x up the river, y up, z to starboard.
 */

/** The banks, as the sim's `snagRiver` has the near one (m). */
export const NEAR_Y = 62;
export const FAR_Y = -215;

/** How far the whole river has bent to starboard by x (m, minus). */
export function bend(x: number): number {
  const ahead = Math.max(0, x - 190);
  const astern = Math.max(0, -x - 230);
  return -(ahead * ahead) / 900 - (astern * astern) / 1500;
}

/** A bank's edge at x (m to port of her way): a little ragged. */
export function bankY(side: 1 | -1, x: number): number {
  const wob = 9 * (noise(x * 0.011 + (side > 0 ? 3 : 40), 1) - 0.5);
  return (side > 0 ? NEAR_Y : FAR_Y) + bend(x) + wob * side;
}

/** The land's height, `d` m in from the water's edge. */
export function landHeight(x: number, d: number, side: 1 | -1): number {
  if (d < 0) return Math.max(-2.5, d * 0.16);
  const lump = noise(x * 0.05 + side * 9, d * 0.06);
  return 2.4 * smooth(d / 11) + 0.9 * lump * smooth(d / 14);
}

const MUD = new Color(0x5e4930);
const BANK = new Color(0x8c7348);
const GRASS = new Color(0x77803c);
const LEAF = new Color(0x4a5e28);
const LEAF_LIT = new Color(0x7f8a3a);
const BLUFF = new Color(0x55683e);

/** One bank: the mud, the grass, then the wood's roof as one lumpy sheet. */
function bank(side: 1 | -1, k: number, isLow: boolean): BufferGeometry {
  const nx = isLow ? 110 : 190;
  const rows = isLow
    ? [-16, -3, 0, 5, 11, 22, 24, 34, 60, 110, 200, 420, 900]
    : [
        -16, -6, -2, 0, 3, 7, 12, 20, 26, 28, 34, 44, 60, 82, 110, 150, 210,
        300, 420, 620, 900,
      ];
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const c = new Color();
  for (let i = 0; i <= nx; i += 1) {
    const u = (i / nx) * 2 - 1;
    const x = 1500 * Math.sign(u) * Math.abs(u) ** 1.7;
    const edge = bankY(side, x);
    for (let j = 0; j < rows.length; j += 1) {
      const d = rows[j];
      let h = landHeight(x, d, side);
      const lump = noise(x * 0.085 + 5, d * 0.09 + side * 20);
      const wood = smooth((d - 25) / 7);
      if (wood > 0) {
        // The wood's roof: crowns shoulder to shoulder, bluffs behind.
        const crown =
          12 +
          5.5 * lump +
          4 * noise(x * 0.21, d * 0.2 + side) +
          26 * smooth((d - 190) / 420) * (0.55 + 0.7 * noise(x * 0.004, side));
        h += (crown - h) * wood;
      }
      c.copy(MUD)
        .lerp(BANK, smooth((d - 0.5) / 5))
        .lerp(GRASS, smooth((d - 8) / 7) * (0.7 + 0.3 * lump));
      if (wood > 0) {
        c.lerp(LEAF, wood)
          .lerp(LEAF_LIT, wood * smooth(lump * 1.7 - 0.55) * 0.75)
          .lerp(BLUFF, wood * smooth((d - 200) / 400));
        c.multiplyScalar(0.85 + 0.3 * hash(i * 3.1, j * 7.7));
      }
      pos.push(x * k, h, -(edge + side * d) * k);
      col.push(c.r, c.g, c.b);
    }
  }
  const n = rows.length;
  for (let i = 0; i < nx; i += 1)
    for (let j = 0; j < n - 1; j += 1) {
      const p = i * n + j;
      const q = p + n;
      if (side > 0) idx.push(p, q, p + 1, p + 1, q, q + 1);
      else idx.push(p, p + 1, q, p + 1, q + 1, q);
    }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function riverBanks(k: number, isLow: boolean): BufferGeometry[] {
  return [bank(1, k, isLow), bank(-1, k, isLow)];
}

export interface Planted {
  /** Each tree's place, its height as its size; by picture. */
  trees: Matrix4[][];
  bushes: Matrix4[];
}

/** Where each tree stands: thickest along the edges a player sees. */
export function plantTrees(k: number, isLow: boolean): Planted {
  const out: Planted = {
    trees: Array.from({ length: TREE_KINDS }, () => []),
    bushes: [],
  };
  const up = new Vector3(0, 1, 0);
  const place = (
    x: number,
    d: number,
    side: 1 | -1,
    tall: number,
    wide: number,
    i: number,
    list: Matrix4[]
  ) => {
    list.push(
      new Matrix4().compose(
        new Vector3(
          x * k,
          landHeight(x, d, side) - 0.35,
          -(bankY(side, x) + side * d) * k
        ),
        new Quaternion().setFromAxisAngle(up, hash(i, 9) * Math.PI * 2),
        new Vector3(tall * wide, tall, tall * wide)
      )
    );
  };
  const n = isLow ? 170 : 380;
  for (let i = 0; i < n; i += 1) {
    const side = i % 5 < 3 ? -1 : 1;
    const u = hash(i, 21) * 2 - 1;
    const x = Math.sign(u) * 720 * Math.abs(u) ** 1.5;
    place(
      x,
      12 + 12 * hash(i, 22),
      side,
      11 + 12 * hash(i, 23),
      0.9 + 0.35 * hash(i, 24),
      i,
      out.trees[i % TREE_KINDS]
    );
  }
  const nBush = isLow ? 90 : 240;
  for (let i = 0; i < nBush; i += 1) {
    const side = i % 5 < 3 ? -1 : 1;
    const u = hash(i, 31) * 2 - 1;
    place(
      Math.sign(u) * 420 * Math.abs(u) ** 1.3,
      4 + 9 * hash(i, 32),
      side,
      2 + 3.4 * hash(i, 33),
      1.5 + 0.8 * hash(i, 34),
      i + 900,
      out.bushes
    );
  }
  return out;
}

/** The wood's edge: standing strips along each bank. */
export function woodEdges(k: number, isLow: boolean): BufferGeometry[] {
  const out: BufferGeometry[] = [];
  for (const side of [1, -1] as const)
    for (const [d, tall, shift] of [
      [23, 17, 0],
      [31, 22, 0.37],
    ]) {
      const line: [number, number, number][] = [];
      const n = isLow ? 60 : 110;
      for (let i = 0; i <= n; i += 1) {
        const u = (i / n) * 2 - 1;
        const x = 1400 * Math.sign(u) * Math.abs(u) ** 1.5;
        line.push([
          x * k,
          -(bankY(side, x) + side * d) * k,
          landHeight(x, d, side) - 0.6,
        ]);
      }
      out.push(woodWall(line, tall, [-0.25, side], shift + side * 0.2));
    }
  return out;
}

/** How long the drawn trunk is, root to broken end (m). */
export const TRUNK_M = 18.5;

/**
 * The snag itself: a whole walnut tree the river pulled in. Along +x from
 * its broken end at the origin (pale, splintered) to its root ball.
 */
export function snagTree(): BufferGeometry {
  const p = new Painter();
  const segs = 26;
  const round = 12;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segs; i += 1) {
    const u = i / segs;
    const x = u * TRUNK_M;
    const r = 0.46 + 0.42 * u + (u > 0.9 ? (u - 0.9) * 4 : 0);
    // Straight where it goes through her, a slow bend in the river.
    const bow = 0.9 * smooth((u - 0.35) / 0.65) * Math.sin(u * 3.1);
    for (let j = 0; j < round; j += 1) {
      const a = (j / round) * Math.PI * 2;
      // Deep bark: ridges along it.
      const q =
        r *
        (0.9 + 0.2 * hash(j * 3.3, 4) + 0.12 * noise(x * 1.4, j * 1.7 + 2)) *
        (i === 0 ? 0.72 + 0.4 * hash(j, 61) : 1);
      const jag = i === 0 ? -1.1 * hash(j, 62) : 0;
      pos.push(x + jag, bow + q * Math.sin(a), q * Math.cos(a));
    }
  }
  for (let i = 0; i < segs; i += 1)
    for (let j = 0; j < round; j += 1) {
      const n = (j + 1) % round;
      const a = i * round + j;
      const b = i * round + n;
      idx.push(a, b, a + round, b, b + round, a + round);
    }
  const bark = new BufferGeometry();
  bark.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  bark.setIndex(idx);
  bark.computeVertexNormals();
  p.add(bark, 0x5a4630);
  // Its broken end: pale wood, long splinters.
  p.add(
    new CylinderGeometry(0.34, 0.36, 0.3, 10),
    0xd2ab6c,
    [-0.02, 0, 0],
    [1, 1, 1],
    [0, 0, Math.PI / 2]
  );
  for (let i = 0; i < 15; i += 1) {
    const a = (i / 15) * Math.PI * 2;
    const l = 0.7 + 1.2 * hash(i, 71);
    const r = 0.14 + 0.24 * hash(i, 72);
    p.add(
      new CylinderGeometry(0.012, 0.085, l, 4),
      i % 3 ? 0xe0bd80 : 0xb98f54,
      [-l * 0.42, r * Math.sin(a), r * Math.cos(a)],
      [1, 1, 1],
      [0, 0, Math.PI / 2 + 0.18 * Math.sin(a)]
    );
  }
  // Snapped-off limbs, below where it goes through her deck.
  for (const [x, a, l, r] of [
    [2.3, 0.7, 1.5, 0.16],
    [3.6, 2.5, 1.1, 0.14],
    [9.5, 1.2, 2.6, 0.2],
    [11.6, 3.6, 2.1, 0.18],
    [13.2, 0.1, 3, 0.2],
  ] as const)
    p.add(
      new CylinderGeometry(r * 0.6, r, l, 6),
      0x54412c,
      [x, (0.45 + l / 2) * Math.sin(a), (0.45 + l / 2) * Math.cos(a)],
      [1, 1, 1],
      [Math.PI / 2 - a, 0, 0]
    );
  // Its roots, spread in the mud.
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2 + hash(i, 81);
    p.add(
      new CylinderGeometry(0.07, 0.3, 3, 5),
      0x4a3a28,
      [TRUNK_M + 0.4, 0.4 + 1.5 * Math.sin(a), 1.5 * Math.cos(a)],
      [1, 1, 1],
      [Math.PI / 2 - a, 0, 0]
    );
  }
  return p.geometry();
}

/** A barrel and a crate afloat, on their sides. */
export function cargoAfloat(kind: "barrel" | "crate"): BufferGeometry {
  const p = new Painter();
  if (kind === "crate") {
    const c = new CylinderGeometry(0.72, 0.72, 0.7, 4, 1);
    c.rotateY(Math.PI / 4);
    p.add(c, 0xb58a50, [0, 0.12, 0], [1.2, 1, 0.9]);
    for (const y of [-0.16, 0.42]) {
      const b = new CylinderGeometry(0.75, 0.75, 0.09, 4, 1);
      b.rotateY(Math.PI / 4);
      p.add(b, 0x7a5830, [0, y, 0], [1.2, 1, 0.9]);
    }
    return p.geometry();
  }
  const lie: [number, number, number] = [Math.PI / 2, 0, 0];
  p.add(
    new CylinderGeometry(0.42, 0.34, 0.5, 10),
    0x9a6a38,
    [0, 0.08, 0.25],
    [1, 1, 1],
    lie
  );
  p.add(
    new CylinderGeometry(0.34, 0.42, 0.5, 10),
    0x8a5c2e,
    [0, 0.08, -0.25],
    [1, 1, 1],
    lie
  );
  for (const z of [-0.36, 0, 0.36])
    p.add(
      new CylinderGeometry(z ? 0.385 : 0.435, z ? 0.385 : 0.435, 0.07, 10),
      0x33302c,
      [0, 0.08, z],
      [1, 1, 1],
      lie
    );
  return p.geometry();
}
