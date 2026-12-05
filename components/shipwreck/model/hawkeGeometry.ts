import { BufferAttribute, BufferGeometry } from "three";
import { HAWKE } from "@/lib/shipwreck/ram/hawke";
import { RAM_DEPTH_M } from "@/lib/shipwreck/ram/motion";

/**
 * HMS Hawke (spec R10): an Edgar-class protected cruiser of 1891, as one
 * low-detail shape in the style of the Carpathia's convoy steamers
 * (`buildSteamerGeometry`): non-indexed, flat normals, an `aPart`
 * attribute for the paint, the bow at +x and the waterline at y 0, three's
 * +z to her starboard.
 *
 * Her particulars are `HAWKE`'s (118.1 m overall, 18.29 m beam, 7.24 m
 * draught). The shape, from the class's photographs and drawings
 * (Wikipedia, "Edgar-class cruiser"): a low hull with a raised forecastle
 * and quarterdeck and a low waist between; the ram bow, its forefoot
 * reaching forward under the water ("inverted": the stem slopes back from
 * the ram up to the forecastle); a 9.2-inch gun in a shield on the
 * forecastle and another on the quarterdeck; the bridge and conning tower
 * forward; a midships house with the boats on it; two tall funnels; two
 * masts with fighting tops. Heights, the house's length, the funnels' and
 * masts' places are ours, read off the class's profile.
 */

/** The parts, for the paint (the `aPart` attribute). */
export const HAWKE_PARTS = {
  hull: 0,
  deck: 1,
  house: 2,
  funnel: 3,
  mast: 4,
  gun: 5,
  barrel: 6,
  boat: 7,
} as const;

/** Her ram's tip (the model's forward-most point), ahead of midships (m). */
export const HAWKE_BOW_X = HAWKE.loaM / 2;
/** Her bow crushes from here forward (`smashed`, the scene's shader). */
export const HAWKE_SMASH_FROM_X = HAWKE_BOW_X - 9;
/** How far her ram's tip is pushed back when smashed (m), and sideways. */
export const HAWKE_SMASH_BACK_M = 5;
export const HAWKE_SMASH_SIDE_M = 2.4;
/** ...and how far her forecastle's edge at the stem sags (m). */
export const HAWKE_SMASH_SAG_M = 1.6;
/** Her funnels' tops (m over the waterline): the soot band under them. */
export const HAWKE_FUNNEL_TOP_M = 22;

const L2 = HAWKE.loaM / 2;
const HB = HAWKE.beamM / 2;
const KEEL = -HAWKE.draughtM;
const RAM_Y = -RAM_DEPTH_M;

/** Her deck heights over the waterline (m): quarterdeck, waist, forecastle. */
const QUARTERDECK = 7;
const WAIST = 5.6;
const FORECASTLE = 8.4;

/** Heights of a section's levels, bottom to top (the deck's is the station's). */
const LEVEL_Y = [KEEL, -5.6, RAM_Y, 0, 3] as const;
/** A section's half-breadth at each level, as shares of its waterline's. */
const LEVEL_HB = [0.3, 0.86, 0.97, 1, 1, 0.93] as const;

interface Station {
  /** Each level's x (keel, bilge, ram, waterline, upper, deck). */
  x: readonly number[];
  /** Each level's half-breadth. */
  hb: readonly number[];
  deck: number;
}

/** An ordinary section: one x, the levels' shares of its waterline breadth. */
function section(x: number, wl: number, deck: number): Station {
  return {
    x: [x, x, x, x, x, x],
    hb: LEVEL_HB.map((k) => k * wl),
    deck,
  };
}

/**
 * Her hull, stern to stem. At the stern the levels step aft up her
 * counter (the propellers' cut-up under it); toward the bow they step
 * forward to the ram and back up the stem.
 */
const STATIONS: readonly Station[] = [
  {
    x: [-50, -54, -56.8, -58.3, -L2, -L2],
    hb: [0.2, 1.2, 2.2, 3, 3.4, 3.2],
    deck: QUARTERDECK,
  },
  section(-54, 6, QUARTERDECK),
  section(-46, 8.2, QUARTERDECK),
  section(-38, 8.9, QUARTERDECK),
  section(-38, 8.9, WAIST),
  section(-20, HB, WAIST),
  section(12, HB, WAIST),
  section(30, 8.95, WAIST),
  section(30, 8.95, FORECASTLE),
  section(40, 7.9, FORECASTLE),
  {
    x: [46, 47, 47.6, 47, 46.8, 46.6],
    hb: [1.2, 4.6, 5.6, 6, 6, 5.6],
    deck: FORECASTLE,
  },
  {
    x: [50, 52.5, 54.6, 52.4, 51.9, 51.4],
    hb: [0.4, 2, 2.6, 3.4, 3.3, 3],
    deck: FORECASTLE,
  },
  // The stem: the ram's tip forward under the water, the stem back above.
  {
    x: [52.6, 56.2, L2, 56.6, 55.6, 54.2],
    hb: [0, 0, 0, 0, 0, 0],
    deck: FORECASTLE,
  },
];

/** The height of a station's level `j` (the top level is its deck). */
function levelY(st: Station, j: number): number {
  return j < LEVEL_Y.length ? LEVEL_Y[j] : st.deck;
}

/**
 * The shape (non-indexed, flat normals), 118.1 m long, the bow at +x, the
 * waterline at y 0 (the keel at her draught under it).
 */
export function buildHawkeGeometry(): BufferGeometry {
  const pos: number[] = [];
  const part: number[] = [];
  const tri = (
    a: readonly number[],
    b: readonly number[],
    c: readonly number[],
    p: number
  ) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    part.push(p, p, p);
  };
  const quad = (
    a: readonly number[],
    b: readonly number[],
    c: readonly number[],
    d: readonly number[],
    p: number
  ) => {
    tri(a, b, c, p);
    tri(a, c, d, p);
  };
  const P = HAWKE_PARTS;
  const NL = LEVEL_HB.length;
  /** A station's level-`j` point on a side (+1 starboard, -1 port). */
  const pt = (st: Station, j: number, side: number) => [
    st.x[j],
    levelY(st, j),
    side * st.hb[j],
  ];

  for (let i = 0; i < STATIONS.length - 1; i += 1) {
    const a = STATIONS[i];
    const b = STATIONS[i + 1];
    if (a.x[0] === b.x[0] && a.x[NL - 1] === b.x[NL - 1]) {
      // A break in the deck: the bulkhead across her between the decks.
      const lo = Math.min(a.deck, b.deck);
      const hi = Math.max(a.deck, b.deck);
      const x = a.x[NL - 1];
      const h = a.hb[NL - 1];
      quad([x, lo, -h], [x, lo, h], [x, hi, h], [x, hi, -h], P.hull);
      continue;
    }
    for (const side of [1, -1]) {
      for (let j = 0; j < NL - 1; j += 1)
        quad(
          pt(a, j, side),
          pt(b, j, side),
          pt(b, j + 1, side),
          pt(a, j + 1, side),
          P.hull
        );
    }
    // The bottom and the deck.
    quad(pt(a, 0, -1), pt(b, 0, -1), pt(b, 0, 1), pt(a, 0, 1), P.hull);
    quad(
      pt(a, NL - 1, 1),
      pt(b, NL - 1, 1),
      pt(b, NL - 1, -1),
      pt(a, NL - 1, -1),
      P.deck
    );
  }
  // Her stern across, level by level.
  {
    const st = STATIONS[0];
    for (let j = 0; j < NL - 1; j += 1)
      quad(
        pt(st, j, -1),
        pt(st, j, 1),
        pt(st, j + 1, 1),
        pt(st, j + 1, -1),
        P.hull
      );
  }

  const box = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    hz: number,
    p: number,
    zc = 0,
    bottom = false
  ) => {
    const v = (x: number, y: number, z: number) => [x, y, zc + z];
    quad(v(x0, y0, hz), v(x1, y0, hz), v(x1, y1, hz), v(x0, y1, hz), p);
    quad(v(x1, y0, -hz), v(x0, y0, -hz), v(x0, y1, -hz), v(x1, y1, -hz), p);
    quad(v(x1, y0, hz), v(x1, y0, -hz), v(x1, y1, -hz), v(x1, y1, hz), p);
    quad(v(x0, y0, -hz), v(x0, y0, hz), v(x0, y1, hz), v(x0, y1, -hz), p);
    quad(v(x0, y1, hz), v(x1, y1, hz), v(x1, y1, -hz), v(x0, y1, -hz), p);
    if (bottom)
      quad(v(x0, y0, -hz), v(x1, y0, -hz), v(x1, y0, hz), v(x0, y0, hz), p);
  };
  /**
   * A gun shield: a low house, its face toward `dir` (+1 forward) sloped
   * back, with its 9.2-inch gun out through it.
   */
  const gun = (x: number, deck: number, dir: number) => {
    const h = 3;
    const back = x - dir * 2.8;
    const face = x + dir * 2.2;
    const top = x + dir * 0.8;
    const w = 2.6;
    const v = (px: number, py: number, pz: number) => [px, deck + py, pz];
    // Sides, the sloped face, the back and the roof.
    for (const s of [1, -1]) {
      tri(v(back, 0, s * w), v(face, 0, s * w), v(top, h, s * w), P.gun);
      tri(v(back, 0, s * w), v(top, h, s * w), v(back, h, s * w), P.gun);
    }
    quad(v(face, 0, w), v(face, 0, -w), v(top, h, -w), v(top, h, w), P.gun);
    quad(v(back, 0, -w), v(back, 0, w), v(back, h, w), v(back, h, -w), P.gun);
    quad(v(back, h, w), v(top, h, w), v(top, h, -w), v(back, h, -w), P.gun);
    // The barrel, 8 m out from the face.
    const b0 = Math.min(face, face + dir * 8);
    const b1 = Math.max(face, face + dir * 8);
    box(b0, b1, deck + 1.3, deck + 1.9, 0.3, P.barrel, 0, true);
  };
  gun(37.5, FORECASTLE, 1);
  gun(-44, QUARTERDECK, -1);

  // The midships house (the boats on it), the bridge forward with the
  // conning tower under it, a small house aft.
  box(-26, 22, WAIST, 8.6, 6.4, P.house);
  box(30.6, 34, FORECASTLE, 11.6, 2.4, P.house);
  box(30.2, 34.4, 11.6, 12.3, 7.8, P.house);
  box(-36.5, -31, WAIST, 8, 3.2, P.house);

  // Two tall funnels: ten sides, a little oval, raked aft.
  for (const fx of [7, -11]) {
    const n = 10;
    const y0 = 8.6;
    const y1 = HAWKE_FUNNEL_TOP_M;
    const rake = -1.2;
    for (let k = 0; k < n; k += 1) {
      const a0 = (k / n) * Math.PI * 2;
      const a1 = ((k + 1) / n) * Math.PI * 2;
      const c0 = Math.cos(a0) * 2.7;
      const s0 = Math.sin(a0) * 2;
      const c1 = Math.cos(a1) * 2.7;
      const s1 = Math.sin(a1) * 2;
      quad(
        [fx + c0, y0, s0],
        [fx + c1, y0, s1],
        [fx + rake + c1, y1, s1],
        [fx + rake + c0, y1, s0],
        P.funnel
      );
    }
  }

  // Two masts with fighting tops and a yard each (a little thicker than
  // true so they hold a pixel off).
  for (const [mx, deck, top] of [
    [28.4, WAIST, 34],
    [-30, WAIST, 30],
  ] as const) {
    box(mx - 0.4, mx + 0.4, deck, top, 0.4, P.mast);
    box(mx - 1.6, mx + 1.6, top - 12, top - 10.6, 1.6, P.mast, 0, true);
    box(mx - 0.2, mx + 0.2, top - 4, top - 3.6, 5, P.mast, 0, true);
  }

  // Her boats on the midships house, three each side.
  for (const bx of [-20, -2, 15])
    for (const s of [1, -1]) box(bx - 4, bx + 4, 8.6, 9.6, 0.9, P.boat, s * 5);

  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("aPart", new BufferAttribute(new Float32Array(part), 1));
  g.computeVertexNormals();
  return g;
}
