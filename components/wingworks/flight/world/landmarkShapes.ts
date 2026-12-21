// The new islands' landmarks, low-poly and vertex-coloured like the rest of
// the world's buildings: the wreck on Palm Key's reef, the windmill on
// Orchard Isle's hill and the waterfall down Ridge Island's slope. Each is
// built to its height in LANDMARK_TOP (lib/wingworks/world/landmarkSizes),
// which discovery measures from. The windmill's sails and the waterfall's
// water move, so they are their own geometries (World draws each in one
// more call, only where its island is drawn).
import {
  BoxGeometry,
  type BufferGeometry,
  BufferGeometry as Geometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";
import { LANDMARK_TOP } from "@/lib/wingworks/world/landmarkSizes";
import type { Landmark, World } from "@/lib/wingworks/world/world";
import { hash } from "../../look/hash";
import { lumpy, merged, piece, type Pieces, type Place } from "./shapes";

const col = new Color();

/** The highest y of a set of pieces. */
function topOf(pieces: readonly BufferGeometry[]): number {
  let top = -Infinity;
  for (const g of pieces) {
    g.computeBoundingBox();
    top = Math.max(top, g.boundingBox!.max.y);
  }
  return top;
}

/** Adds a primitive to `out`, painted and placed, then moved by `m`. */
function adder(out: Pieces, m: Matrix4) {
  return (g: BufferGeometry, c: string, p: Place = {}) => {
    const one = piece(g, c, p).applyMatrix4(m);
    out.push(one);
    return one;
  };
}

// ------------------------------------------------------------------ Wreck

/** A hull station: along the keel, half its beam, keel and deck heights. */
type Station = [x: number, beam: number, keel: number, deck: number];

/**
 * The wreck's hull from the break at its stern to the bow (bow along +x),
 * planked both sides (it is open at the break), with its deck.
 */
const HULL: Station[] = [
  [-8, 4.0, 0.3, 5.0],
  [-3, 4.3, 0, 4.8],
  [4, 4.1, 0, 4.9],
  [10, 3.0, 0.3, 5.4],
  [14, 1.6, 1.2, 6.0],
  [16.5, 0.15, 2.8, 6.6],
];

/** Her topsides: old red paint, faded and patchy. */
const PAINT = ["#b4513d", "#a94a39", "#bd5c45"];
/** Below the paint, bare wet planks. */
const PLANK = ["#6e4f37", "#77573c"];
const RAIL = "#efe2c4";
const DECK = "#c19a68";
const RIB = "#6b4c34";

/** The hull's section at a station: deck, bilge, keel, bilge, deck. */
function section([x, b, k, d]: Station): Vector3[] {
  const bilge = k + (d - k) * 0.45;
  return [
    new Vector3(x, d, -b),
    new Vector3(x, bilge, -b * 0.92),
    new Vector3(x, k, 0),
    new Vector3(x, bilge, b * 0.92),
    new Vector3(x, d, b),
  ];
}

/** Triangles with flat colours, as a geometry `merged` takes. */
function triangles(tris: { p: Vector3[]; c: string }[]): BufferGeometry {
  const pos: number[] = [];
  const cs: number[] = [];
  for (const t of tris) {
    col.set(t.c);
    for (const p of t.p) {
      pos.push(p.x, p.y, p.z);
      cs.push(col.r, col.g, col.b);
    }
  }
  const g = new Geometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new Float32BufferAttribute(cs, 3));
  g.computeVertexNormals();
  return g;
}

function hullGeometry(): BufferGeometry {
  const tris: { p: Vector3[]; c: string }[] = [];
  const quad = (a: Vector3, b: Vector3, c: Vector3, d: Vector3, cl: string) => {
    // Both windings: the hull is open at the break, so its inside shows.
    tris.push({ p: [a, b, c], c: cl }, { p: [a, c, d], c: cl });
    tris.push({ p: [a, c, b], c: cl }, { p: [a, d, c], c: cl });
  };
  for (let i = 0; i < HULL.length - 1; i++) {
    const s0 = section(HULL[i]);
    const s1 = section(HULL[i + 1]);
    for (let k = 0; k < 4; k++) {
      // Painted topsides, bare planks below the bilge.
      const c =
        k === 0 || k === 3
          ? PAINT[Math.floor(hash(i * 3.1, k) * PAINT.length)]
          : PLANK[Math.floor(hash(i * 1.7, k) * PLANK.length)];
      quad(s0[k], s1[k], s1[k + 1], s0[k + 1], c);
    }
    // A cream rail along each side.
    for (const side of [-1, 1]) {
      const a = s0[side < 0 ? 0 : 4];
      const b = s1[side < 0 ? 0 : 4];
      const up = new Vector3(0, 0.55, 0);
      quad(a, b, b.clone().add(up), a.clone().add(up), RAIL);
    }
    // The deck, a little below the rail.
    const d0 = HULL[i];
    const d1 = HULL[i + 1];
    const y0 = d0[3] - 0.45;
    const y1 = d1[3] - 0.45;
    quad(
      new Vector3(d0[0], y0, -d0[1] * 0.96),
      new Vector3(d0[0], y0, d0[1] * 0.96),
      new Vector3(d1[0], y1, d1[1] * 0.96),
      new Vector3(d1[0], y1, -d1[1] * 0.96),
      DECK
    );
  }
  return triangles(tris);
}

/** The wreck's size against her hull's numbers above. */
const WRECK_SIZE = 1.3;

/**
 * The wreck: an old wooden ship run aground on the reef, listing and bow
 * up, her stern broken open to the ribs, her mainmast snapped with a rag
 * of sail on its yard and her foremast fallen over the side. Bow along
 * +x, the sea floor at y = 0 (the water about 2 m up). Her broken mast's
 * top is `LANDMARK_TOP.wreck`.
 */
export function wreck(out: Pieces, place: Matrix4) {
  // Aground: listing to port and bow up, the keel half in the sand.
  const tilt = new Matrix4().compose(
    new Vector3(0, -0.7, 0),
    new Quaternion()
      .setFromAxisAngle(new Vector3(1, 0, 0), -0.32)
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.07)),
    new Vector3(WRECK_SIZE, WRECK_SIZE, WRECK_SIZE)
  );
  const mine: Pieces = [];
  const add = adder(mine, tilt);
  mine.push(hullGeometry().applyMatrix4(tilt));
  // The broken stern: the keel and ribs, no planks.
  add(new BoxGeometry(7, 0.7, 0.8), RIB, { at: [-11.3, 0.6, 0] });
  for (const [x, s] of [
    [-9.6, 1],
    [-11.4, 0.85],
    [-13.1, 0.62],
  ] as const) {
    for (const side of [-1, 1]) {
      add(new BoxGeometry(0.45, 4.4 * s, 0.45), RIB, {
        at: [x, 0.5 + 2.2 * s, side * 3.6 * s],
        turn: [side * 0.18, 0, 0],
      });
    }
    add(new BoxGeometry(0.45, 0.45, 6.6 * s), RIB, { at: [x, 0.5, 0] });
  }
  // A deckhouse, its roof caved in at one corner.
  add(new BoxGeometry(4, 2.4, 4.4), "#9a7350", { at: [-4.5, 5.4, 0] });
  add(new BoxGeometry(4.6, 0.35, 5), "#6b4c34", {
    at: [-4.5, 6.7, 0.2],
    turn: [0.12, 0, 0.08],
  });
  // The foremast, fallen over the side into the water.
  add(new CylinderGeometry(0.28, 0.36, 13, 6), "#6e5038", {
    at: [9.5, 3.2, 5.5],
    turn: [1.15, 0.3, 0],
  });
  // The mainmast, snapped: as long as puts its top at the wreck's height.
  const top = LANDMARK_TOP.wreck;
  const mast = (len: number) =>
    piece(new CylinderGeometry(0.32, 0.4, len, 6), "#6e5038", {
      at: [3, 4.4 + len / 2, 0],
      turn: [0, 0, 0.08],
    }).applyMatrix4(tilt);
  // The mast's top rises in step with its length: two tries say how
  // much, and the third lands it exactly.
  const a = mast(8);
  const b = mast(12);
  const ta = topOf([a]);
  const len = 8 + ((top - ta) * 4) / (topOf([b]) - ta);
  a.dispose();
  b.dispose();
  mine.push(mast(len));
  // Its yard, hanging askew from under the break, and a rag of sail.
  const yardY = 4.4 + len - 3.6;
  const yardX = 3 - Math.sin(0.08) * (len - 3.6);
  add(new CylinderGeometry(0.18, 0.18, 7, 5), "#6e5038", {
    at: [yardX, yardY, 0.4],
    turn: [0.75, 0, 0.1],
  });
  add(new BoxGeometry(0.08, 3, 2.4), "#efe4c8", {
    at: [yardX + 0.1, yardY - 1.9, 1.2],
    turn: [0.4, 0, 0.05],
  });
  for (const g of mine) out.push(g.applyMatrix4(place));
}

// --------------------------------------------------------------- Windmill

/** The windmill's size against the numbers below. */
const MILL = 1.25;

/** Where the windmill's sails turn, in its own frame (sails face +x). */
export const WINDMILL_HUB = new Vector3(4.6, 17, 0).multiplyScalar(MILL);

/**
 * The windmill's body: a stone plinth, a white tapered tower with a
 * wooden gallery, a door and windows, and a red cap. Its sails face +x.
 */
export function windmill(out: Pieces, place: Matrix4) {
  const add = adder(
    out,
    place.clone().multiply(new Matrix4().makeScale(MILL, MILL, MILL))
  );
  add(new CylinderGeometry(6.2, 6.6, 2, 8), "#b59c7e", { at: [0, 0.5, 0] });
  add(new CylinderGeometry(3.3, 5, 14, 8), "#f3eee4", { at: [0, 8.5, 0] });
  add(new CylinderGeometry(6, 6, 0.5, 8), "#8a6252", { at: [0, 6, 0] });
  add(new BoxGeometry(0.3, 2.8, 1.8), "#6a5446", { at: [4.75, 2.9, 0] });
  for (const [y, r] of [
    [9.5, 4.1],
    [12.8, 3.6],
  ])
    for (const a of [0, Math.PI / 2, -Math.PI / 2])
      add(new BoxGeometry(0.25, 1.4, 1), "#2f343b", {
        at: [Math.cos(a) * r, y, -Math.sin(a) * r],
        turn: [0, a, 0],
      });
  add(new CylinderGeometry(3.9, 3.9, 0.6, 8), "#8a6252", {
    at: [0, 15.8, 0],
  });
  add(new ConeGeometry(4, 4.6, 8), "#c8613f", { at: [0, 18.4, 0] });
  add(new CylinderGeometry(0.55, 0.7, 2.2, 8), "#5a4a3e", {
    at: [WINDMILL_HUB.x / MILL - 1, WINDMILL_HUB.y / MILL, 0],
    turn: [0, 0, Math.PI / 2],
  });
}

/**
 * The windmill's four sails round their hub (at the origin, turning about
 * x): a spar each and a lattice of cream cloth and wooden bars beside it.
 * Sized so a sail's tip, at the top of its turn, is at the windmill's
 * height (`LANDMARK_TOP.windmill` over its base).
 */
export function windmillSails(): BufferGeometry {
  const parts: Pieces = [];
  const R = 8;
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4;
    const m = new Matrix4().makeRotationX(a);
    const add = adder(parts, m);
    // Along +y from the hub, the cloth on the +z side.
    add(new BoxGeometry(0.3, R, 0.35), "#6a5446", { at: [0, R / 2, 0] });
    add(new BoxGeometry(0.12, R - 2.4, 2.6), "#fbf4e6", {
      at: [0.05, 2 + (R - 2.4) / 2, 1.45],
    });
    for (let b = 0; b < 4; b++)
      add(new BoxGeometry(0.2, 0.16, 2.8), "#7a5a40", {
        at: [0.14, 2.2 + b * ((R - 2.8) / 3), 1.45],
      });
  }
  // The hub's cap in the middle.
  parts.push(
    piece(new CylinderGeometry(0.9, 0.9, 0.7, 8), "#5a4a3e", {
      at: [0.3, 0, 0],
      turn: [0, 0, Math.PI / 2],
    })
  );
  const g = merged(parts);
  // Scale so the farthest corner of a sail reaches the windmill's top.
  const p = g.getAttribute("position");
  let far = 0;
  for (let i = 0; i < p.count; i++)
    far = Math.max(far, Math.hypot(p.getY(i), p.getZ(i)));
  const want = LANDMARK_TOP.windmill - WINDMILL_HUB.y;
  g.scale(1, want / far, want / far);
  return g;
}

// -------------------------------------------------------------- Waterfall

/** The way the water runs, from the lip down to the pool, and its levels. */
export interface FallPath {
  /** Points along the middle of the water, world, from the lip down. */
  centre: Vector3[];
  /** Half the water's width at each. */
  half: number[];
  /** Across the flow (unit, horizontal). */
  across: { x: number; z: number };
  /** The pool at the foot: centre (its surface's height) and radius. */
  pool: { x: number; y: number; z: number; r: number };
}

/** Metres between the water's rows down the slope. */
const FALL_STEP = 3;
/** The pool's surface, m above the sea. */
const POOL_Y = 3.2;
/** How far above the ground the water runs, m. */
const FALL_LIFT = 0.9;

/**
 * The waterfall's course down the slope from its lip (the landmark, facing
 * the way it falls), on the world's ground: the water stands a little off
 * it, never under it anywhere across its width, down to a pool where the
 * slope meets the beach.
 */
export function fallPath(world: World, l: Landmark): FallPath {
  const dir = { x: Math.cos(l.rot), z: Math.sin(l.rot) };
  const across = { x: -dir.z, z: dir.x };
  const centre: Vector3[] = [];
  const half: number[] = [];
  let d = 0;
  for (;;) {
    const x = l.pos.x + dir.x * d;
    const z = l.pos.z + dir.z * d;
    const h = world.heightAt(x, z);
    const w = 3.2 + Math.min(1, d / 120) * 3.4;
    let ground = h;
    for (const k of [-1, -0.5, 0.5, 1])
      ground = Math.max(
        ground,
        world.heightAt(x + across.x * w * k, z + across.z * w * k)
      );
    centre.push(new Vector3(x, ground + FALL_LIFT, z));
    half.push(w);
    if (h < POOL_Y + 4 || d > 400) break;
    d += FALL_STEP;
  }
  const end = centre[centre.length - 1];
  const r = 11;
  return {
    centre,
    half,
    across,
    pool: { x: end.x + dir.x * 6, y: POOL_Y, z: end.z + dir.z * 6, r },
  };
}

/**
 * The rocks the waterfall springs from at its lip (the tallest's top at
 * `LANDMARK_TOP.waterfall` over the lip), boulders along its banks, and a
 * rim of rocks round the pool on its seaward side. World coordinates.
 */
export function fallRocks(world: World, l: Landmark, out: Pieces) {
  const path = fallPath(world, l);
  const dir = { x: Math.cos(l.rot), z: Math.sin(l.rot) };
  const { across } = path;
  const rock = (
    x: number,
    z: number,
    y: number,
    s: number,
    seed: number,
    c = "#8c7b6a"
  ) =>
    piece(lumpy(new IcosahedronGeometry(1.8, 0), 0.45), c, {
      at: [x, y, z],
      size: [s * 1.15, s * (0.8 + hash(seed, 2) * 0.3), s],
      turn: [0, hash(seed, 5) * 6.28, 0],
    });
  const at = (back: number, side: number) => ({
    x: l.pos.x - dir.x * back + across.x * side,
    z: l.pos.z - dir.z * back + across.z * side,
  });
  // The spring: three crags round the lip, the middle one tallest.
  const crags: Pieces = [];
  for (const [back, side, s, seed] of [
    [5, 0, 2.6, 1],
    [2, -6.5, 2.1, 2],
    [2, 6.5, 2.2, 3],
  ] as const) {
    const p = at(back, side);
    crags.push(
      rock(p.x, p.z, world.heightAt(p.x, p.z) + 1, s, seed, "#9a8670")
    );
  }
  // The tallest crag's top at the waterfall's height.
  const lift = l.pos.y + LANDMARK_TOP.waterfall - topOf(crags);
  for (const g of crags) out.push(g.translate(0, lift, 0));
  // Boulders down the banks, here and there.
  path.centre.forEach((c, i) => {
    if (i % 5 !== 2) return;
    const side = (hash(i, 9) < 0.5 ? -1 : 1) * (path.half[i] + 2.5);
    const x = c.x + across.x * side;
    const z = c.z + across.z * side;
    out.push(rock(x, z, world.heightAt(x, z) + 0.3, 1 + hash(i, 3), i + 10));
  });
  // Spray where the fall lands: white puffs, lit by the sun.
  const { pool } = path;
  const foot = path.centre[path.centre.length - 1];
  for (let k = 0; k < 6; k++) {
    const a = hash(k, 21) * Math.PI * 2;
    const r = 1 + hash(k, 22) * 4;
    out.push(
      piece(lumpy(new IcosahedronGeometry(1.8, 0), 0.4), "#fbf6ec", {
        at: [
          (foot.x + pool.x) / 2 + Math.cos(a) * r,
          pool.y + 0.6 + hash(k, 23) * 1.2,
          (foot.z + pool.z) / 2 + Math.sin(a) * r,
        ],
        size: [1.1 - k * 0.1, 0.8 - k * 0.06, 1.1 - k * 0.1],
      })
    );
  }
  // The pool's rim, on the side the ground falls away (toward the sea).
  for (let k = 0; k < 9; k++) {
    const a = -Math.PI / 2 + (k / 8) * Math.PI;
    const ox = dir.x * Math.cos(a) + across.x * Math.sin(a);
    const oz = dir.z * Math.cos(a) + across.z * Math.sin(a);
    const x = pool.x + ox * (pool.r + 0.6);
    const z = pool.z + oz * (pool.r + 0.6);
    const y = Math.max(world.heightAt(x, z), 0);
    out.push(rock(x, z, y + 0.6, 1.5 + hash(k, 11) * 0.8, k + 40));
  }
}

/**
 * The waterfall's water, world coordinates: a ribbon down the slope (uv:
 * u across, v metres down it / 10) and the pool at its foot (v from the
 * fall outward). `aFoam` is how white each part is: the fall all over,
 * the pool where the water lands.
 */
export function fallWater(world: World, l: Landmark): BufferGeometry {
  const path = fallPath(world, l);
  const pos: number[] = [];
  const uv: number[] = [];
  const foam: number[] = [];
  const { across } = path;
  const vert = (
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    f: number
  ) => {
    pos.push(x, y, z);
    uv.push(u, v);
    foam.push(f);
  };
  let run = 0;
  for (let i = 0; i < path.centre.length - 1; i++) {
    const a = path.centre[i];
    const b = path.centre[i + 1];
    const ha = path.half[i];
    const hb = path.half[i + 1];
    const va = run / 10;
    run += a.distanceTo(b);
    const vb = run / 10;
    const al = [a.x - across.x * ha, a.y, a.z - across.z * ha];
    const ar = [a.x + across.x * ha, a.y, a.z + across.z * ha];
    const bl = [b.x - across.x * hb, b.y, b.z - across.z * hb];
    const br = [b.x + across.x * hb, b.y, b.z + across.z * hb];
    // Facing up (counter-clockwise from above).
    vert(al[0], al[1], al[2], 0, va, 1);
    vert(bl[0], bl[1], bl[2], 0, vb, 1);
    vert(br[0], br[1], br[2], 1, vb, 1);
    vert(al[0], al[1], al[2], 0, va, 1);
    vert(br[0], br[1], br[2], 1, vb, 1);
    vert(ar[0], ar[1], ar[2], 1, va, 1);
  }
  // The ribbon's last row runs down into the pool.
  const last = path.centre[path.centre.length - 1];
  const hl = path.half[path.half.length - 1];
  const { pool } = path;
  const into = { x: pool.x, y: pool.y + 0.05, z: pool.z };
  const vl = run / 10;
  const ve = (run + 6) / 10;
  vert(last.x - across.x * hl, last.y, last.z - across.z * hl, 0, vl, 1);
  vert(into.x - across.x * hl, into.y, into.z - across.z * hl, 0, ve, 1);
  vert(into.x + across.x * hl, into.y, into.z + across.z * hl, 1, ve, 1);
  vert(last.x - across.x * hl, last.y, last.z - across.z * hl, 0, vl, 1);
  vert(into.x + across.x * hl, into.y, into.z + across.z * hl, 1, ve, 1);
  vert(last.x + across.x * hl, last.y, last.z + across.z * hl, 1, vl, 1);
  // The pool: a flat disc, white where the fall lands, clear at its edge.
  const n = 18;
  const fx = last.x - pool.x;
  const fz = last.z - pool.z;
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * Math.PI * 2;
    const a1 = ((k + 1) / n) * Math.PI * 2;
    const p0 = [pool.x + Math.cos(a0) * pool.r, pool.z + Math.sin(a0) * pool.r];
    const p1 = [pool.x + Math.cos(a1) * pool.r, pool.z + Math.sin(a1) * pool.r];
    // Foam is thickest on the fall's side of the pool.
    const near = (a: number) =>
      0.35 +
      0.45 *
        Math.max(0, (Math.cos(a) * fx + Math.sin(a) * fz) / Math.hypot(fx, fz));
    vert(pool.x, pool.y, pool.z, 0.5, 0, 0.9);
    vert(p1[0], pool.y, p1[1], 0.5, 1.2, near(a1));
    vert(p0[0], pool.y, p0[1], 0.5, 1.2, near(a0));
  }
  const g = new Geometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setAttribute("aFoam", new Float32BufferAttribute(foam, 1));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/** For the tests: the merged pieces of a model in its own frame. */
export function modelGeometry(
  make: (out: Pieces, place: Matrix4) => void
): BufferGeometry {
  const out: Pieces = [];
  make(out, new Matrix4());
  return merged(out);
}
