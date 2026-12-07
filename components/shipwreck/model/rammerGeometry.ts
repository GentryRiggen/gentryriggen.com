import { BufferAttribute, BufferGeometry } from "three";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  LEVELS,
  buildHull,
  hullHalfBreadth,
  sectionAt,
} from "@/lib/shipwreck/sim/geometry";
import { COLORS } from "./buildShip";
import type { FunnelRecipe, MastRecipe, ShipRecipe } from "./titanicRecipe";

/**
 * Ram mode's stand-in rammer (spec R15): any ship of the game drawn as one
 * low-detail shape built from her own `ShipSpec` (and her recipe's funnels
 * and masts), a few thousand triangles, one draw call. HMS Hawke keeps her
 * own model (`hawkeGeometry.ts`).
 *
 * Frame: the sim's ship frame in three.js axes, as the full models
 * (`three.x = x` forward, `three.y = z` up from her keel at midships,
 * `three.z = -y`, to starboard), so `applyBodyPose` puts her where her
 * own sim's pose says (her keel's height, pitch and roll; ruling R14).
 * Her bow is at +x: her foremost point is `stemXOf(spec)` (`bowOf`'s
 * `stemX`, the `bowXM` the run-in places her by). Her waterline is her
 * draught over the keel (the paint's load line is the recipe's).
 *
 * What is drawn (rulings, ours):
 * - Her hull: her stations resampled coarsely (`HULL_LEVELS` of the sim's
 *   offsets; stations about 1.2% of her length apart over each end's 12%,
 *   4% amidships, plus her stem and both ends), closed by her deck and
 *   bottom and her transom.
 * - Her superstructure boxes (`spec.superstructure`): each lofted over
 *   the hull's plan from its floor (`baseZ`, else the deck edge) to its
 *   top, as wide as the deck there (or its own `halfBreadthM`).
 * - Her funnels: her recipe's (place, height, oval, rake, black top), 10
 *   sides each; without a recipe, round ones from the spec.
 * - Her masts: her recipe's, four-sided, raked (thicker than true so they
 *   hold a pixel off).
 * - Nothing else (no boats, rails or windows): she is seen at 100 m and
 *   more, and she is not the story's ship.
 *
 * `aPart` per vertex (`STAND_IN_PARTS`) and the height (`three.y`) carry
 * the paint (`standInPaint`), so the lines stay crisp and a repaint is
 * uniforms only.
 */

/** The parts, for the paint (the `aPart` attribute). */
export const STAND_IN_PARTS = {
  hull: 0,
  deck: 1,
  upper: 2,
  funnel: 3,
  funnelTop: 4,
  mast: 5,
} as const;

/** Which of the sim's `LEVELS` her hull keeps (bottom to top). */
export const HULL_LEVELS = [0, 2, 4, 6, 8, 10, 12, 13] as const;
/** Each end's share of her length drawn with close stations, and their
 *  spacing; amidships' spacing (shares of her length). */
const END_SHARE = 0.12;
const END_STEP = 0.012;
const MID_STEP = 0.04;
/** A funnel's sides. */
const FUNNEL_SIDES = 10;
/** A mast's least half-width (m): a pixel off at her distances. */
const MAST_MIN_R = 0.45;

/** The recipe pieces the stand-in reads (her funnels and masts). */
export type StandInRecipe = Pick<ShipRecipe, "funnels" | "masts">;

type V3 = [number, number, number];

/** Her hull's station x's: close at the ends, wider amidships, her stem. */
export function standInStations(
  spec: Pick<ShipSpec, "stations">,
  stemX: number
): number[] {
  const x0 = spec.stations[0].x;
  const x1 = spec.stations[spec.stations.length - 1].x;
  const L = x1 - x0;
  const xs: number[] = [];
  let x = x0;
  while (x < x1) {
    xs.push(x);
    const u = (x - x0) / L;
    x += L * (u < END_SHARE || u > 1 - END_SHARE ? END_STEP : MID_STEP);
  }
  xs.push(x1);
  if (stemX > x0 && stemX < x1 && !xs.includes(stemX)) xs.push(stemX);
  return xs.sort((a, b) => a - b);
}

/**
 * The stand-in's shape (non-indexed, flat normals): her hull, decks,
 * superstructure, funnels and masts, the bow at +x, her keel at y 0.
 */
export function buildRammerGeometry(
  spec: ShipSpec,
  stemX: number,
  recipe: StandInRecipe | null = null
): BufferGeometry {
  const pos: number[] = [];
  const part: number[] = [];
  /** Ship-frame point (x, y to port, z up) to three.js axes. */
  const tri = (a: V3, b: V3, c: V3, p: number) => {
    pos.push(a[0], a[2], -a[1], b[0], b[2], -b[1], c[0], c[2], -c[1]);
    part.push(p, p, p);
  };
  const quad = (a: V3, b: V3, c: V3, d: V3, p: number) => {
    tri(a, b, c, p);
    tri(a, c, d, p);
  };
  const P = STAND_IN_PARTS;
  const hull = buildHull(spec);
  const NL = HULL_LEVELS.length;

  // --- Her hull: each station's kept levels, port (+y) and starboard.
  const xs = standInStations(spec, stemX);
  const sections = xs.map((x) => {
    const s = sectionAt(hull, x);
    return {
      x,
      z: HULL_LEVELS.map((j) => s.zb + (s.zt - s.zb) * LEVELS[j]),
      hb: HULL_LEVELS.map((j) => Math.max(0, s.hb[j])),
    };
  });
  const pt = (s: (typeof sections)[number], j: number, side: number): V3 => [
    s.x,
    side * s.hb[j],
    s.z[j],
  ];
  for (let i = 0; i < sections.length - 1; i += 1) {
    const a = sections[i];
    const b = sections[i + 1];
    for (let j = 0; j < NL - 1; j += 1) {
      // Port faces out to +y, starboard to -y (winding mirrored).
      quad(pt(a, j, 1), pt(a, j + 1, 1), pt(b, j + 1, 1), pt(b, j, 1), P.hull);
      quad(
        pt(a, j, -1),
        pt(b, j, -1),
        pt(b, j + 1, -1),
        pt(a, j + 1, -1),
        P.hull
      );
    }
    quad(pt(a, 0, -1), pt(a, 0, 1), pt(b, 0, 1), pt(b, 0, -1), P.hull);
    quad(
      pt(a, NL - 1, 1),
      pt(a, NL - 1, -1),
      pt(b, NL - 1, -1),
      pt(b, NL - 1, 1),
      P.deck
    );
  }
  // Her transom (the stern section across).
  {
    const s = sections[0];
    for (let j = 0; j < NL - 1; j += 1)
      quad(
        pt(s, j, 1),
        pt(s, j, -1),
        pt(s, j + 1, -1),
        pt(s, j + 1, 1),
        P.hull
      );
  }

  // --- Her superstructure: each box lofted over the deck's plan.
  const deckHb = (x: number, z: number) => {
    const s = sectionAt(hull, x);
    // Her deck edge's half-breadth (a tier over the deck: no wider).
    const top = Math.max(0, s.hb[s.hb.length - 1]);
    return Math.max(top, hullHalfBreadth(hull, x, Math.min(z, s.zt)));
  };
  for (const box of spec.superstructure) {
    if (box.toX <= box.fromX) continue;
    const bx = [
      box.fromX,
      ...xs.filter((x) => x > box.fromX && x < box.toX),
      box.toX,
    ];
    const ring = bx.map((x) => {
      const base = box.baseZ ?? spec.sheerZ(x);
      const hb = Math.min(box.halfBreadthM ?? Infinity, deckHb(x, base));
      return { x, base, top: Math.max(base, box.topZ), hb: Math.max(0, hb) };
    });
    for (let i = 0; i < ring.length - 1; i += 1) {
      const a = ring[i];
      const b = ring[i + 1];
      for (const side of [1, -1]) {
        const c = (r: typeof a, z: number): V3 => [r.x, side * r.hb, z];
        if (side > 0)
          quad(c(a, a.base), c(a, a.top), c(b, b.top), c(b, b.base), P.upper);
        else
          quad(c(a, a.base), c(b, b.base), c(b, b.top), c(a, a.top), P.upper);
      }
      quad(
        [a.x, a.hb, a.top],
        [a.x, -a.hb, a.top],
        [b.x, -b.hb, b.top],
        [b.x, b.hb, b.top],
        P.upper
      );
    }
    for (const [r, dir] of [
      [ring[0], -1],
      [ring[ring.length - 1], 1],
    ] as const) {
      const a: V3 = [r.x, r.hb, r.base];
      const b: V3 = [r.x, -r.hb, r.base];
      const c: V3 = [r.x, -r.hb, r.top];
      const d: V3 = [r.x, r.hb, r.top];
      if (dir > 0) quad(b, a, d, c, P.upper);
      else quad(a, b, c, d, P.upper);
    }
  }

  // --- Her funnels: an oval tube, raked aft, its top band black.
  const funnels: Pick<
    FunnelRecipe,
    "x" | "twinY" | "baseZ" | "topZ" | "semiA" | "semiB" | "rake" | "blackTop"
  >[] =
    recipe?.funnels ??
    spec.funnels.map((f) => ({
      x: f.x,
      baseZ: f.baseZ,
      topZ: f.topZ,
      semiA: spec.beam * 0.12,
      semiB: spec.beam * 0.1,
      rake: 0,
      blackTop: (f.topZ - f.baseZ) * 0.18,
    }));
  for (const f of funnels.flatMap((f) =>
    f.twinY ? [-f.twinY, f.twinY].map((y) => ({ ...f, y })) : [{ ...f, y: 0 }]
  )) {
    const H = f.topZ - f.baseZ;
    const cut = f.topZ - Math.min(Math.max(0, f.blackTop), H);
    const lean = Math.tan(f.rake);
    const ring = (z: number, k: number): V3 => {
      const a = (k / FUNNEL_SIDES) * Math.PI * 2;
      return [
        f.x - (z - f.baseZ) * lean + Math.cos(a) * f.semiA,
        f.y + Math.sin(a) * f.semiB,
        z,
      ];
    };
    for (let k = 0; k < FUNNEL_SIDES; k += 1) {
      for (const [z0, z1, p] of [
        [f.baseZ, cut, P.funnel],
        [cut, f.topZ, P.funnelTop],
      ] as const) {
        if (z1 - z0 < 0.01) continue;
        quad(ring(z0, k), ring(z0, k + 1), ring(z1, k + 1), ring(z1, k), p);
      }
    }
  }

  // --- Her masts: four-sided, raked aft.
  const masts: Pick<
    MastRecipe,
    "x" | "baseZ" | "topZ" | "r0" | "r1" | "rake"
  >[] = recipe?.masts ?? [];
  for (const m of masts) {
    const lean = Math.tan(m.rake);
    const r0 = Math.max(MAST_MIN_R, m.r0);
    const r1 = Math.max(MAST_MIN_R * 0.7, m.r1);
    const at = (z: number, r: number, k: number): V3 => {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      return [m.x - (z - m.baseZ) * lean + Math.cos(a) * r, Math.sin(a) * r, z];
    };
    for (let k = 0; k < 4; k += 1)
      quad(
        at(m.baseZ, r0, k),
        at(m.baseZ, r0, k + 1),
        at(m.topZ, r1, k + 1),
        at(m.topZ, r1, k),
        P.mast
      );
  }

  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("aPart", new BufferAttribute(new Float32Array(part), 1));
  g.computeVertexNormals();
  return g;
}

/** The stand-in's paint (sRGB hex) and its lines (m over her keel). */
export interface StandInPaint {
  bottom: number;
  boot: number;
  topsides: number;
  deck: number;
  upper: number;
  funnel: number;
  funnelTop: number;
  mast: number;
  /** The paint line (top of her bottom paint), and the boot-top over it. */
  loadWaterline: number;
  bootTop: number;
}

/** Her deck seen from afar (planks and painted steel alike, ours). */
const DECK = 0x8c8270;
/** A laker's spar deck between her hatches: red oxide (`fitzgeraldRecipe`). */
const LAKER_DECK = 0x6b3326;
/** More hatches than this: a laker's long cargo deck (ours). */
const LAKER_HATCHES = 8;

/**
 * Her paint in a livery, from her recipe in it (`recipeFor(spec, livery)`:
 * a fun paint's colours included), as her full model paints her (the
 * hull's defaults are `materials.ts`'s: black topsides over red, a white
 * boot-top; buff funnels with black tops; white houses; her deck planks
 * from afar, a laker's red oxide). A dazzle livery shows its plain colour
 * (`dazzle` is not drawn on the stand-in), a hospital ship no band.
 */
export function standInPaint(
  recipe: Pick<ShipRecipe, "paint" | "layout" | "hatches">
): StandInPaint {
  const p = recipe.paint;
  const topsides = p?.hull?.topsides ?? 0x121315;
  const bootTop = recipe.layout.bootTop;
  return {
    bottom: p?.hull?.bottom ?? 0x6a2419,
    boot: bootTop > 0 ? (p?.hull?.boot ?? 0xd8d4c8) : topsides,
    topsides,
    deck: recipe.hatches.length > LAKER_HATCHES ? LAKER_DECK : DECK,
    upper: p?.walls ?? COLORS.white,
    funnel: p?.funnel ?? COLORS.buff,
    funnelTop: p?.funnelTop ?? COLORS.black,
    mast: p?.mast ?? COLORS.mast,
    loadWaterline: recipe.layout.loadWaterline,
    bootTop,
  };
}
