import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import {
  BOATS_NEAR,
  CAMP,
  CAMP_TIMES,
  LOOKOUT,
  PEOPLE,
  SLEDGE_H,
  TENTS,
  iceBoatPlace,
} from "./enduranceIce";
import { ENDURANCE_TIMES as T } from "@/lib/shipwreck/ships/endurance";
import { win } from "./timedLambert";

/**
 * The Endurance's camp on the floe and the small things in her story, as
 * plain geometry (three axes: x along her heading at the start, y up, z
 * to starboard; the floe's top at y 0): flat-shaded triangles with a
 * colour each and, for the camp, each vertex's time window (`aWin`, shown
 * s) so one mesh shows each piece from its time (`timedLambert`). Sizes
 * are ours from Hurley's photographs unless they say otherwise.
 */

type P = readonly [number, number, number];

/** Flat-shaded, coloured, timed triangles. */
export class Tris {
  readonly pos: number[] = [];
  readonly col: number[] = [];
  readonly win: number[] = [];
  private readonly c = new Color();
  private from = -Infinity;
  private to = Infinity;
  private colour = 0xffffff;

  /** What comes next is shown over `[from, to)` (shown s). */
  when(from: number, to = Infinity): this {
    this.from = from;
    this.to = to;
    return this;
  }

  paint(hex: number): this {
    this.colour = hex;
    return this;
  }

  tri(a: P, b: P, d: P): this {
    this.c.setHex(this.colour);
    for (const p of [a, b, d]) {
      this.pos.push(p[0], p[1], p[2]);
      this.col.push(this.c.r, this.c.g, this.c.b);
      this.win.push(win(this.from), win(this.to));
    }
    return this;
  }

  quad(a: P, b: P, d: P, e: P): this {
    return this.tri(a, b, d).tri(a, d, e);
  }

  /** A box centred at (x, y0 + h/2, z): length l along `yaw`, width w. */
  box(
    x: number,
    y0: number,
    z: number,
    l: number,
    h: number,
    w: number,
    yaw = 0
  ): this {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    // Along: (c, -s) in x, z (a turn about y); across: (s, c).
    const at = (u: number, y: number, v: number): P => [
      x + u * c + v * s,
      y,
      z - u * s + v * c,
    ];
    const u = l / 2;
    const v = w / 2;
    const y1 = y0 + h;
    const p = [
      at(-u, y0, -v),
      at(u, y0, -v),
      at(u, y0, v),
      at(-u, y0, v),
      at(-u, y1, -v),
      at(u, y1, -v),
      at(u, y1, v),
      at(-u, y1, v),
    ];
    return this.quad(p[4], p[7], p[6], p[5])
      .quad(p[0], p[1], p[5], p[4])
      .quad(p[1], p[2], p[6], p[5])
      .quad(p[2], p[3], p[7], p[6])
      .quad(p[3], p[0], p[4], p[7]);
  }

  /** A cone (`sides` faces) from a ring of radius r at y0 to a point. */
  cone(x: number, y0: number, z: number, r: number, h: number, sides = 8) {
    for (let k = 0; k < sides; k += 1) {
      const a0 = (k / sides) * Math.PI * 2;
      const a1 = ((k + 1) / sides) * Math.PI * 2;
      this.tri(
        [x + Math.cos(a0) * r, y0, z + Math.sin(a0) * r],
        [x, y0 + h, z],
        [x + Math.cos(a1) * r, y0, z + Math.sin(a1) * r]
      );
    }
    return this;
  }

  geometry(timed: boolean): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new Float32BufferAttribute(this.col, 3));
    if (timed) g.setAttribute("aWin", new Float32BufferAttribute(this.win, 2));
    g.computeVertexNormals();
    return g;
  }
}

const CANVAS = 0xebe2cc;
const CANVAS_DARK = 0xcfc3a6;
const WOOD = 0x7a5a3a;
const CRATE = 0x6e4f33;
const SACK = 0xa89a7c;
const COAT = [0x3b3833, 0x4a4136, 0x2f3a46, 0x463c34, 0x383a3d, 0x52463a];
const FACE = 0xc99b7a;
const DARK = 0x262626;

/** A pole tent [S]: a bell tent on its pole, about 2.4 m high (ours). */
function poleTent(L: Tris, x: number, z: number, size: number): void {
  L.paint(CANVAS).cone(x, 0, z, 1.5 * size, 2.4 * size, 8);
  L.paint(WOOD).box(x, 2.4 * size - 0.05, z, 0.06, 0.35, 0.06);
}

/** A hoop tent [S]: a low tunnel over hoops, about 1.5 m high (ours). */
function hoopTent(
  L: Tris,
  x: number,
  z: number,
  yaw: number,
  size: number
): void {
  const len = 3.4 * size;
  const r = 1.0 * size;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const at = (u: number, y: number, v: number): P => [
    x + u * c + v * s,
    y,
    z - u * s + v * c,
  ];
  const n = 6;
  for (let k = 0; k < n; k += 1) {
    const a0 = (k / n) * Math.PI;
    const a1 = ((k + 1) / n) * Math.PI;
    const v0 = Math.cos(a0) * r;
    const v1 = Math.cos(a1) * r;
    const y0 = Math.sin(a0) * r * 1.4;
    const y1 = Math.sin(a1) * r * 1.4;
    L.paint(k % 2 ? CANVAS : CANVAS_DARK).quad(
      at(-len / 2, y0, v0),
      at(len / 2, y0, v0),
      at(len / 2, y1, v1),
      at(-len / 2, y1, v1)
    );
    // Its ends.
    L.paint(CANVAS_DARK)
      .tri(at(len / 2, 0, 0), at(len / 2, y1, v1), at(len / 2, y0, v0))
      .tri(at(-len / 2, 0, 0), at(-len / 2, y0, v0), at(-len / 2, y1, v1));
  }
}

/** A man standing on the floe (1.75 m), in a dark coat. */
function man(L: Tris, x: number, z: number, yaw: number, k: number): void {
  L.paint(DARK).box(x, 0, z, 0.26, 0.85, 0.4, yaw);
  L.paint(COAT[k % COAT.length]).box(x, 0.8, z, 0.34, 0.68, 0.52, yaw);
  L.paint(FACE).box(x, 1.48, z, 0.24, 0.24, 0.24, yaw);
  L.paint(DARK).box(x, 1.7, z, 0.28, 0.1, 0.28, yaw);
}

/** A sledge under a boat: two runners and its cross-bars. */
function sledge(L: Tris, x: number, z: number, yaw: number): void {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  L.paint(WOOD);
  for (const v of [-0.75, 0.75])
    L.box(x + v * s, 0, z + v * c, 6.4, 0.22, 0.14, yaw);
  for (const u of [-2.4, -0.8, 0.8, 2.4])
    L.box(x + u * c, 0.22, z - u * s, 0.16, SLEDGE_H - 0.22, 1.66, yaw);
}

/** A heap of stores: crates and sacks round a point. */
function stores(L: Tris, x: number, z: number, seed: number): void {
  for (let k = 0; k < 9; k += 1) {
    const a = k * 2.4 + seed;
    const d = 0.6 + (k % 3) * 0.7;
    const crate = k % 3 !== 1;
    L.paint(crate ? CRATE : SACK).box(
      x + Math.cos(a) * d,
      k > 6 ? 0.55 : 0,
      z + Math.sin(a) * d,
      crate ? 0.8 : 0.7,
      crate ? 0.55 : 0.4,
      crate ? 0.5 : 0.45,
      a
    );
  }
}

/**
 * The camp, one mesh: the sledges and stores by her boats from 21:00 on
 * 26 October; from 17:00 on 27 October at the camp the five tents, the
 * sledges under the boats, the stores and a few men standing; from Ocean
 * Camp the look-out (planking on spars, a mast with a flag [S]).
 */
export function campGeometry(): BufferGeometry {
  const L = new Tris();
  // By her: each boat's sledge once it is down, the stores.
  for (let i = 0; i < 3; i += 1) {
    const at = iceBoatPlace(i, T.boatsDown + i * 10 + 1);
    if (!at) continue;
    L.when(T.boatsDown + i * 10 + 140, CAMP_TIMES.camp);
    sledge(L, at.x, at.z, at.yaw);
  }
  L.when(CAMP_TIMES.stores + 60, CAMP_TIMES.camp);
  stores(L, BOATS_NEAR.x + 2, BOATS_NEAR.z + 7, 0);
  // The camp.
  L.when(CAMP_TIMES.camp);
  for (let i = 0; i < 3; i += 1) {
    const at = iceBoatPlace(i, CAMP_TIMES.camp + 1);
    if (at) sledge(L, at.x, at.z, at.yaw);
  }
  for (const t of TENTS)
    if (t.kind === "pole") poleTent(L, t.x, t.z, t.size);
    else hoopTent(L, t.x, t.z, t.yaw, t.size);
  stores(L, CAMP.x + 14, CAMP.z + 4, 1);
  stores(L, CAMP.x - 2, CAMP.z - 6, 2);
  PEOPLE.forEach((p, k) => {
    // Facing her.
    const yaw = Math.atan2(p.z, -p.x);
    man(L, p.x, p.z, yaw, k);
  });
  // The look-out.
  L.when(CAMP_TIMES.lookout);
  const { x, z, deck, mast } = LOOKOUT;
  L.paint(WOOD);
  for (const [u, v] of [
    [-0.9, -0.9],
    [0.9, -0.9],
    [0.9, 0.9],
    [-0.9, 0.9],
  ])
    L.box(x + u, 0, z + v, 0.12, deck, 0.12);
  L.box(x, deck, z, 2.2, 0.1, 2.2);
  L.box(x, deck + 0.1, z, 0.1, mast, 0.1);
  // The flag at its head [S]: red, white and blue, on the wind.
  L.paint(0x23397a).box(x - 0.6, deck + mast - 0.8, z, 1.1, 0.7, 0.02);
  L.paint(0xf2f2f2).box(x - 0.6, deck + mast - 0.5, z, 1.1, 0.14, 0.03);
  L.paint(0xb32630).box(x - 0.6, deck + mast - 0.48, z, 1.1, 0.08, 0.04);
  return L.geometry(true);
}

/**
 * An emperor penguin, about 1.1 m (facing +x): a black back and head, a
 * white front, the yellow-orange patches at its neck and a dark beak.
 */
export function penguinGeometry(): BufferGeometry {
  const L = new Tris();
  // A lathe: rings up its height (y, radius across, depth front-back).
  const rings: [number, number][] = [
    [0, 0.1],
    [0.08, 0.19],
    [0.4, 0.22],
    [0.7, 0.17],
    [0.82, 0.12],
    [0.9, 0.11],
    [1.0, 0.1],
    [1.08, 0.04],
  ];
  const n = 8;
  for (let r = 0; r < rings.length - 1; r += 1) {
    const [y0, r0] = rings[r];
    const [y1, r1] = rings[r + 1];
    for (let k = 0; k < n; k += 1) {
      const a0 = (k / n) * Math.PI * 2;
      const a1 = ((k + 1) / n) * Math.PI * 2;
      const mid = (a0 + a1) / 2;
      const front = Math.cos(mid);
      const y = (y0 + y1) / 2;
      // Front (+x) white below the neck; the neck patch at its sides.
      const patch = y > 0.78 && y < 0.95 && Math.abs(front) < 0.75;
      const belly = front > 0.35 && y < 0.8;
      L.paint(patch ? 0xf0b030 : belly ? 0xf4f2ea : 0x16181c);
      // A little deeper front to back than across.
      const p = (a: number, rr: number, yy: number): P => [
        Math.cos(a) * rr * 1.1,
        yy,
        Math.sin(a) * rr,
      ];
      L.quad(p(a0, r0, y0), p(a0, r1, y1), p(a1, r1, y1), p(a1, r0, y0));
    }
  }
  // The beak, forward and a little down, with its orange stripe.
  L.paint(0x2a2a2a).tri([0.1, 0.99, -0.03], [0.27, 0.95, 0], [0.1, 0.99, 0.03]);
  L.paint(0xd86a20).tri([0.1, 0.95, 0.03], [0.27, 0.95, 0], [0.1, 0.95, -0.03]);
  L.paint(0x2a2a2a)
    .tri([0.1, 0.99, 0.03], [0.27, 0.95, 0], [0.1, 0.95, 0.03])
    .tri([0.1, 0.95, -0.03], [0.27, 0.95, 0], [0.1, 0.99, -0.03]);
  // Its flippers, a little out from its sides.
  L.paint(0x16181c);
  for (const s of [-1, 1])
    L.tri(
      [0.02, 0.68, s * 0.2],
      [-0.04, 0.3, s * 0.26],
      [0.06, 0.32, s * 0.24]
    );
  return L.geometry(false);
}

/**
 * A small blue ensign [S] ("the blue ensign flies still"): a blue field
 * with the Union in its upper corner by the staff, 1.2 m by 0.6 m (ours),
 * hanging aft and a little down from the staff's head. Its own axes: the
 * staff's head at the origin, x aft along the fly, y up.
 */
export function ensignGeometry(): BufferGeometry {
  const L = new Tris();
  const w = 1.2;
  const h = 0.6;
  const flag = (x0: number, x1: number, y0: number, y1: number, d = 0) =>
    L.quad([x0, y0, d], [x1, y0, d], [x1, y1, d], [x0, y1, d]).quad(
      [x0, y0, -d - 0.001],
      [x0, y1, -d - 0.001],
      [x1, y1, -d - 0.001],
      [x1, y0, -d - 0.001]
    );
  L.paint(0x1f3a86);
  flag(0, w, -h, 0);
  // The Union: white crosses then red over them.
  L.paint(0xf4f4f4);
  flag(0, w / 2, -0.17, -0.13, 0.004);
  flag(0.27, 0.33, -h / 2, 0, 0.004);
  L.paint(0xc22a34);
  flag(0, w / 2, -0.165, -0.135, 0.008);
  flag(0.285, 0.315, -h / 2, 0, 0.008);
  return L.geometry(false);
}
