import type { BufferGeometry } from "three";
import { enduranceHullSurface } from "@/components/shipwreck/model/enduranceRecipe";
import {
  ENDURANCE_TIMES as T,
  enduranceSheerZ,
} from "@/lib/shipwreck/ships/endurance";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { hash01 } from "./enduranceIce";
import { Tris } from "./enduranceModels";

/**
 * The ice cracking the Endurance (1.66; README "The Endurance's month in
 * the ice"): black splits with pale, freshly broken timber at their edges
 * running up her sides and through her rail, planks sprung out of her,
 * and her deck heaved up and broken. South has her "butts of planking
 * opened four and five inches", a sound "like heavy gun-shots" and her
 * "decks breaking upward"; where each crack runs and how wide it gapes is
 * ours, drawn bigger than life so a child sees it from the camera.
 *
 * One mesh on her own model (it heels and sinks with her), each triangle
 * shown over its own time (`timedLambert`): a crack runs along its length
 * over a few shown seconds, and gapes wider at the next squeeze. Looks
 * only: the sea comes in by her openings (`ENDURANCE_TIMES`).
 *
 * Ship frame in, three axes out (x, z, −y).
 */

type P = readonly [number, number, number];
type Side = 1 | -1;

/** Fresh broken oak and fir, and the dark inside her. */
const WOOD_PALE = 0xe6c48c;
const WOOD_MID = 0xc2935a;
const WOOD_DEEP = 0x8a5f38;
const INSIDE = 0x070504;

/** Her bulwark over her deck's edge (m: her model's). */
const BULWARK_M = 1.0;

/** A crack up her side. */
export interface Crack {
  /** It starts (shown s), and gapes wide from `wideAt`. */
  t: number;
  wideAt: number;
  side: "port" | "starboard";
  /** Its foot and head: x, and height from 0 (her waterline) to 1 (the top
   *  of her bulwark); over 1 is the rail's. */
  from: readonly [x: number, u: number];
  to: readonly [x: number, u: number];
  /** Its widest gape (m). */
  width: number;
  /** Planks sprung out along it. */
  planks: number;
}

/**
 * Her cracks (ours), worst last: her quarters when her sternpost twists
 * (24 October), her sides amidships when her planking opens (26 October),
 * right through her at the climax (27 October), and more as her masts go
 * and the ice drives over her bows.
 */
export const ENDURANCE_CRACKS: readonly Crack[] = [
  // 24 October: her quarters.
  c(T.squeeze, T.planks, "starboard", [-17.4, 0.1], [-15.6, 1], 0.4, 2),
  c(T.squeeze + 3, T.climax, "starboard", [-12.4, 0.95], [-14, 0.05], 0.36, 1),
  c(T.squeeze + 1, T.planks, "port", [-16.2, 0.05], [-14.8, 1], 0.38, 2),
  // 26 October: the butts of her planking.
  c(T.planks, T.climax, "starboard", [-9.4, 0], [-8, 1], 0.6, 4),
  c(T.planks + 2, T.climax, "starboard", [0.4, 1], [1.8, 0], 0.55, 4),
  c(T.planks + 4, T.climax, "starboard", [9.2, 0], [8.2, 1], 0.5, 3),
  // (Clear of her boats, still hanging to port.)
  c(T.planks + 0.5, T.climax, "port", [0.8, 0], [-0.4, 1], 0.62, 4),
  c(T.planks + 2.5, T.climax, "port", [8.6, 1], [9.8, 0], 0.55, 3),
  c(T.planks + 4, T.climax, "port", [-10.4, 1], [-11.2, 0], 0.55, 3),
  // 27 October: the climax, her back and her stern.
  c(T.climax, T.climax + 5, "starboard", [-3.6, 0], [-2.2, 1], 0.95, 6),
  c(T.climax + 0.5, T.climax + 5, "port", [-3.2, 0], [-4.8, 1], 0.95, 6),
  c(T.climax + 2, T.lightCut, "starboard", [-19.6, 0.35], [-18.6, 1], 0.5, 3),
  c(T.climax + 2, T.lightCut, "port", [-19, 0.3], [-18, 1], 0.5, 3),
  c(T.climax + 3, T.lightCut, "port", [-8.2, 1], [-7.4, 0], 0.6, 3),
  c(T.climax + 4, T.lightCut, "port", [4.2, 0], [5, 1], 0.7, 4),
  // 28 October and on: her bows.
  c(T.lightCut, T.mastsFall, "starboard", [13.6, 0], [14.8, 1], 0.6, 3),
  c(T.lightCut + 2, T.mastsFall, "port", [12.2, 0], [13.2, 1], 0.6, 3),
  c(T.mastsFall, T.oceanCamp, "starboard", [4.6, 1], [5.4, 0], 0.6, 3),
  c(T.mastsFall + 5, T.oceanCamp, "port", [2.2, 1], [2.9, 0], 0.6, 3),
];

function c(
  t: number,
  wideAt: number,
  side: Crack["side"],
  from: Crack["from"],
  to: Crack["to"],
  width: number,
  planks: number
): Crack {
  return { t, wideAt, side, from, to, width, planks };
}

/** Where her deck heaves up and breaks [S] (ours: clear of her houses):
 *  x from and to, its height at the ridge (m) and when. */
export const DECK_HEAVES: readonly {
  t: number;
  x0: number;
  x1: number;
  high: number;
}[] = [
  { t: T.climax + 1, x0: -2.4, x1: 2.7, high: 1.7 },
  { t: T.climax + 4, x0: -11.8, x1: -7.2, high: 1.4 },
  { t: T.lightCut, x0: 8.3, x1: 13.6, high: 1.5 },
];

/** A crack runs its length over this long (shown s). */
export const CRACK_RUN_S = 2.5;
/** How wide it is until it gapes (share of `width`). */
const THIN = 0.55;

/** Her drawn skin: a point on her side or her bulwark, `out` m off it. */
export interface Skin {
  on(x: number, z: number, side: Side, out?: number): P;
  /** Height at `u` (0 her waterline, 1 the top of her bulwark). */
  z(x: number, u: number): number;
  /** Half-breadth of her deck at x. */
  edge(x: number): number;
}

export function enduranceSkin(spec: ShipSpec): Skin {
  const hull = enduranceHullSurface(spec);
  const hb = (x: number, z: number) =>
    z >= hull.zTop(x) ? hull.topHalfBreadth(x) : hull.halfBreadth(x, z);
  return {
    on(x, z, side, out = 0) {
      // Her side's turn along her and its flare: the outward normal.
      const dx = (hb(x + 0.2, z) - hb(x - 0.2, z)) / 0.4;
      const dz = (hb(x, z + 0.1) - hb(x, z - 0.1)) / 0.2;
      const n = Math.hypot(dx, 1, dz);
      return [
        x - (dx / n) * out,
        side * (hb(x, z) + out / n),
        z - (dz / n) * out,
      ];
    },
    z: (x, u) =>
      spec.draught + 0.1 + (hull.zTop(x) + BULWARK_M - spec.draught - 0.1) * u,
    edge: (x) => hull.topHalfBreadth(x),
  };
}

/** Ship frame to three axes. */
const three = (p: P): P => [p[0], p[2], -p[1]];

/** A four-sided face seen from both sides (ship frame). */
function face(L: Tris, a: P, b: P, d: P, e: P): void {
  const [p, q, r, s] = [three(a), three(b), three(d), three(e)];
  L.quad(p, q, r, s).quad(s, r, q, p);
}

/** A plank from a to b (ship frame), `w` across along `up`, `th` thick,
 *  its far end broken to splinters. */
function plank(
  L: Tris,
  a: P,
  b: P,
  up: P,
  w: number,
  th: number,
  colour: number,
  seed: number
): void {
  const d: P = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(...d) || 1;
  // Across its faces: up × along.
  let n: P = [
    up[1] * d[2] - up[2] * d[1],
    up[2] * d[0] - up[0] * d[2],
    up[0] * d[1] - up[1] * d[0],
  ];
  const nl = Math.hypot(...n) || 1;
  n = [n[0] / nl, n[1] / nl, n[2] / nl];
  const at = (u: number, v: number, o: number): P => [
    a[0] + d[0] * u + up[0] * v * w + n[0] * o * th,
    a[1] + d[1] * u + up[1] * v * w + n[1] * o * th,
    a[2] + d[2] * u + up[2] * v * w + n[2] * o * th,
  ];
  L.paint(colour);
  face(L, at(0, -0.5, 0.5), at(1, -0.5, 0.5), at(1, 0.5, 0.5), at(0, 0.5, 0.5));
  face(
    L,
    at(0, -0.5, -0.5),
    at(1, -0.5, -0.5),
    at(1, 0.5, -0.5),
    at(0, 0.5, -0.5)
  );
  L.paint(WOOD_DEEP);
  for (const v of [-0.5, 0.5])
    face(L, at(0, v, -0.5), at(1, v, -0.5), at(1, v, 0.5), at(0, v, 0.5));
  // Splinters: three long teeth.
  L.paint(WOOD_PALE);
  for (let k = 0; k < 3; k += 1) {
    const v0 = -0.5 + k / 3;
    const tip = 1 + (0.18 + 0.4 * hash01(seed, k + 40)) / len;
    const p = three(at(1, v0, 0));
    const q = three(at(1, v0 + 1 / 3, 0));
    const r = three(at(tip, v0 + hash01(seed, k + 50) / 3, 0));
    L.tri(p, q, r).tri(r, q, p);
  }
}

/** One crack up her side: its pale broken edges, the dark split in them,
 *  its notch through her rail, small side splits and its sprung planks. */
function sideCrack(L: Tris, skin: Skin, k: Crack, i: number): void {
  const side: Side = k.side === "port" ? 1 : -1;
  const [x0, u0] = k.from;
  const [x1, u1] = k.to;
  const h = (a: number, b = 0) => hash01(3000 + i * 61 + a, b);
  const N = 11;
  // Zigzag: it runs along a seam, then jumps across a plank.
  const px: number[] = [];
  const pz: number[] = [];
  const pw: number[] = [];
  for (let j = 0; j <= N; j += 1) {
    const s = j / N;
    const u = u0 + (u1 - u0) * s;
    const x = x0 + (x1 - x0) * s + (j % 2 ? 1 : -1) * (0.04 + 0.42 * h(j, 1));
    px.push(x);
    pz.push(skin.z(x, u));
    // Widest at her rail, down to a split at her waterline.
    pw.push((0.6 + 0.85 * u) * (0.75 + 0.5 * h(j, 2)));
  }
  /** A strip of it between points j and j + 1, `w` times its gape. */
  const strip = (j: number, w: number, add: number, out: number, jag = 0) => {
    const half = (m: number, e: number) =>
      (pw[m] * w) / 2 + add + jag * h(m * 2 + e, 3);
    const p = (m: number, e: -1 | 1) =>
      skin.on(px[m] + e * half(m, e), pz[m], side, out);
    face(L, p(j, -1), p(j, 1), p(j + 1, 1), p(j + 1, -1));
    // A splinter off each edge, along the planks (her length).
    if (jag > 0)
      for (const e of [-1, 1] as const) {
        const zm = pz[j] + (pz[j + 1] - pz[j]) * (0.2 + 0.6 * h(j, 5 + e));
        const xm = (px[j] + px[j + 1]) / 2;
        const tip = xm + e * (half(j, e) + 0.12 + 0.42 * h(j, 8 + e));
        const a = three(skin.on(xm, zm - 0.11, side, out));
        const b = three(skin.on(xm, zm + 0.11, side, out));
        const d = three(skin.on(tip, zm, side, out));
        L.tri(a, b, d).tri(d, b, a);
      }
  };
  for (let j = 0; j < N; j += 1) {
    const t = k.t + (j / N) * CRACK_RUN_S;
    const wide = Math.max(t, k.wideAt + (j / N) * CRACK_RUN_S);
    for (const [from, to, w] of [
      [t, wide, k.width * THIN],
      [wide, Infinity, k.width],
    ] as const) {
      if (to <= from) continue;
      L.when(from, to).paint(j % 3 ? WOOD_PALE : WOOD_MID);
      strip(j, w, 0.07, 0.035, 0.14);
      L.paint(INSIDE);
      strip(j, w, 0, 0.07);
    }
  }
  // Through her bulwark: the same split on its inner face, and over it.
  const top = u1 > u0 ? N : 0;
  if (Math.max(u0, u1) >= 1) {
    const x = px[top];
    const z = pz[top];
    const t = k.t + (top / N) * CRACK_RUN_S;
    const half = k.width * 0.75;
    const e = skin.edge(x);
    L.when(t).paint(INSIDE);
    const cap = (dx: number, y: number): P => [x + dx, side * y, z + 0.03];
    face(
      L,
      cap(-half, e + 0.06),
      cap(half, e + 0.06),
      cap(half, e - 0.22),
      cap(-half, e - 0.22)
    );
    const inner = (dx: number, dz: number): P => [
      x + dx,
      side * (skin.edge(x + dx) - 0.22),
      z + dz,
    ];
    face(
      L,
      inner(-half, 0),
      inner(half, 0),
      inner(half * 0.5, -0.95),
      inner(-half * 0.5, -0.95)
    );
  }
  // Planks sprung out of her side, their broken ends at the crack.
  for (let n = 0; n < k.planks; n += 1) {
    const u = 0.12 + (0.8 * (n + 0.5)) / k.planks;
    const s = Math.min(1, Math.max(0, (u - u0) / (u1 - u0)));
    const dir = n % 2 ? 1 : -1;
    const len = 1.3 + 1.4 * h(n, 20);
    const xc = x0 + (x1 - x0) * s + dir * 0.05;
    const z = skin.z(xc, u);
    const out = 0.3 + 0.55 * h(n, 21);
    const a = skin.on(xc + dir * len, z, side, 0.03);
    const tipAt = (o: number): P => {
      const b = skin.on(xc, z, side, o);
      return [b[0], b[1], b[2] + 0.25 * (h(n, 22) - 0.4) * o];
    };
    const t = k.t + s * CRACK_RUN_S + 0.4;
    const wide = Math.max(t + 0.5, k.wideAt + s * CRACK_RUN_S);
    const paint = n % 3 ? WOOD_MID : WOOD_PALE;
    L.when(t, wide);
    plank(L, a, tipAt(out * 0.5), [0, 0, 1], 0.24, 0.08, paint, i * 10 + n);
    L.when(wide);
    plank(L, a, tipAt(out), [0, 0, 1], 0.24, 0.08, paint, i * 10 + n);
  }
}

/** Her deck heaved up [S]: rows of planks broken over a ridge, the dark
 *  hold under them and the ends of her beams standing up through it. */
function deckHeave(
  L: Tris,
  skin: Skin,
  hv: (typeof DECK_HEAVES)[number],
  i: number
): void {
  const h = (a: number, b = 0) => hash01(6000 + i * 97 + a, b);
  const mid = (hv.x0 + hv.x1) / 2;
  const hb = skin.edge(mid) - 0.45;
  const deck = (x: number) => enduranceSheerZ(x) + 0.05;
  // The hold showing dark through it.
  const gap = (hv.x1 - hv.x0) * 0.3;
  const M = 10;
  for (let m = 0; m < M; m += 1) {
    const y0 = -hb + (2 * hb * m) / M;
    const y1 = -hb + (2 * hb * (m + 1)) / M;
    const x0 = mid - gap * (0.5 + 0.5 * h(m, 1));
    const x1 = mid + gap * (0.5 + 0.5 * h(m, 2));
    L.when(hv.t + m * 0.15).paint(INSIDE);
    face(
      L,
      [x0, y0, deck(x0)],
      [x1, y0, deck(x1)],
      [x1, y1, deck(x1)],
      [x0, y1, deck(x0)]
    );
  }
  const lanes = 15;
  for (let n = 0; n < lanes; n += 1) {
    const y = -hb + (2 * hb * (n + 0.5)) / lanes;
    // Highest along her middle.
    const crown = 1 - 0.55 * (y / hb) ** 2;
    const high = hv.high * crown * (0.45 + 0.65 * h(n, 3));
    const xr = mid + (h(n, 4) - 0.5) * 1.1;
    const w = ((2 * hb) / lanes) * 0.9;
    const paint = n % 3 ? WOOD_MID : WOOD_PALE;
    const t = hv.t + 0.12 * Math.abs(n - lanes / 2);
    // Up in three jumps.
    const steps = [0.3, 0.65, 1];
    steps.forEach((s, j) => {
      L.when(t + j * 0.5, j < 2 ? t + (j + 1) * 0.5 : Infinity);
      for (const e of [-1, 1] as const) {
        // Some have gone altogether.
        if (h(n, 5 + e) < 0.14) continue;
        const foot = e < 0 ? hv.x0 + 0.5 * h(n, 8) : hv.x1 - 0.5 * h(n, 9);
        const up = high * s * (e < 0 ? 1 : 0.55 + 0.5 * h(n, 11));
        plank(
          L,
          [foot, y, deck(foot)],
          [
            xr - e * 0.1 * h(n, 12),
            y + (h(n, 13) - 0.5) * 0.3 * s,
            deck(xr) + up,
          ],
          [0, 1, 0],
          w,
          0.1,
          paint,
          600 + i * 40 + n * 2 + e
        );
      }
    });
  }
  // Her beams' broken ends.
  for (let n = 0; n < 4; n += 1) {
    const y = (n % 2 ? 1 : -1) * hb * (0.35 + 0.5 * h(n, 30));
    const x = mid + (h(n, 31) - 0.5) * 2.2;
    const lean = (h(n, 32) - 0.5) * 1.2;
    L.when(hv.t + 1.5 + n * 0.4);
    plank(
      L,
      [x, y, deck(x) - 0.2],
      [x + lean, y * 1.1, deck(x) + hv.high * (0.8 + 0.5 * h(n, 33))],
      [0, 1, 0],
      0.3,
      0.28,
      WOOD_DEEP,
      900 + i * 10 + n
    );
  }
}

/** Every crack, sprung plank and broken deck, one timed mesh in her
 *  model's axes. */
export function enduranceCracksGeometry(spec: ShipSpec): BufferGeometry {
  const skin = enduranceSkin(spec);
  const L = new Tris();
  ENDURANCE_CRACKS.forEach((k, i) => sideCrack(L, skin, k, i));
  DECK_HEAVES.forEach((hv, i) => deckHeave(L, skin, hv, i));
  return L.geometry(true);
}

// ---------------------------------------------------------------------------
// Splinters thrown out as she cracks, lying on the ice after.

/** One splinter: where it flies from and to on the ice (three axes). */
export interface Chip {
  t: number;
  from: P;
  to: P;
  /** How high it goes over a straight line (m) and how long it flies (s). */
  up: number;
  forS: number;
  spin: number;
  size: P;
}

export const CHIPS_PER_PLANK = 2;

/** The splinters of every crack up to the climax's end (ours). */
export function enduranceChips(spec: ShipSpec): Chip[] {
  const skin = enduranceSkin(spec);
  const out: Chip[] = [];
  ENDURANCE_CRACKS.forEach((k, i) => {
    const side: Side = k.side === "port" ? 1 : -1;
    for (let n = 0; n < k.planks * CHIPS_PER_PLANK; n += 1) {
      const h = (b: number) => hash01(7000 + i * 31 + n, b);
      const u = 0.3 + 0.7 * h(1);
      const x = k.from[0] + (k.to[0] - k.from[0]) * h(2);
      const [a, b, z] = skin.on(x, skin.z(x, u), side, 0.2);
      const far = 4 + 7 * h(3);
      out.push({
        t: k.t + CRACK_RUN_S * h(4),
        // (Her keel is her draught under the ice.)
        from: [a, z - spec.draught, -b],
        to: [a + (h(5) - 0.5) * 6, 0.05, -(b + side * far)],
        up: 1.5 + 2.5 * h(6),
        forS: 1.1 + 0.7 * h(7),
        spin: 4 + 9 * h(8),
        size: [0.5 + 0.9 * h(9), 0.06, 0.12 + 0.12 * h(10)],
      });
    }
  });
  return out;
}

/** A chip's place at `t` (into `p`): false before it flies. */
export function chipAt(k: Chip, t: number, p: [number, number, number]) {
  if (t < k.t) return false;
  const u = Math.min(1, (t - k.t) / k.forS);
  for (let j = 0; j < 3; j += 1) p[j] = k.from[j] + (k.to[j] - k.from[j]) * u;
  p[1] += k.up * 4 * u * (1 - u);
  return true;
}
