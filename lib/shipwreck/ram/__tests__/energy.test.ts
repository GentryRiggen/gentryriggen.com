import { SHIPS, SHIP_IDS } from "../../ships";
import { OLYMPIC_HIT_X, olympic } from "../../ships/olympic";
import { HAWKE_BOW, wedgeBow } from "../bow";
import {
  APPROACH_MAX_M,
  EFFECTIVE_PLATE_M,
  MINORSKY_MJ0,
  type RamTarget,
  SURGE_ADDED,
  SWAY_ADDED,
  YAW_GYRATION,
  collisionEnergyMJ,
  damagedSteelM3,
  innerHole,
  knots,
  ramDamage,
  rammerAfterMs,
} from "../energy";
import { ramOpenings, ramTargetAt } from "../openings";
import { ramRun } from "../ramSpec";

/**
 * The calibration (spec R11): the three real pairs, as stand-in
 * particulars (the game has none of these ships' hulls but the Olympic's).
 *
 * Sources: [WP-St] Wikipedia, "MS Stockholm (1946)"; [WP-AD] Wikipedia,
 * "SS Andrea Doria"; [WP-Ss] Wikipedia, "SS Storstad"; [WP-EI] Wikipedia,
 * "RMS Empress of Ireland"; [EOI] the Wreck Commissioner's inquiry, Empress
 * of Ireland (titanicinquiry.org, eoirep-part4); [WB] Wootton Bridge
 * Historical, "Olympic" (the Hawke's hole: about 15 ft by 10 ft, plating
 * forced in 5–6 ft); the spec's "Real collisions" table. "Ours" marks
 * a figure no source gives (each from her particulars, as stated).
 */

/**
 * The Stockholm: 160.08 m overall, 21.04 m beam, 7.90 m draught, 12,165
 * GRT [WP-St]; about 18 knots at the blow [WP-AD]. Her displacement is
 * ours: Cb 0.6 × 152 m (her length less 5%) × 21.04 × 7.90 × 1.025 ≈
 * 15,000 t. Her raked, ice-strengthened bow: stem top 9 m over the water,
 * 6 m of rake, a 19-knot ship's fine entrance (18°), four decks in the
 * bow: ours.
 */
const STOCKHOLM = wedgeBow({
  massT: 15000,
  beamM: 21.04,
  draughtM: 7.9,
  stemTopM: 9,
  entranceHalfDeg: 18,
  rakeM: 6,
  deckHs: [9, 6.4, 3.8, 1.2],
});

/**
 * The Andrea Doria: 213.8 m overall, 27.5 m beam, 9.1 m draught, 10 decks,
 * 21.8 knots, struck nearly square on amidships to starboard [WP-AD]. Her
 * displacement is ours (Cb 0.58 × 202 × 27.5 × 9.1 × 1.025 ≈ 30,000 t), as
 * are her decks 2.6 m apart from her tank top to 18.3 m (her side's top).
 */
const DORIA: RamTarget = {
  massT: 30000,
  draughtM: 9.1,
  sheerZ: 18.3,
  halfBreadthM: 27.5 / 2,
  deckZs: [1.5, 4.1, 6.7, 9.3, 11.9, 14.5, 17.1],
  speedMs: knots(21.8),
};

/**
 * The Storstad: 134.1 m, 17.7 m beam, 7.47 m mean draught, about 10,650
 * dwt, with about 10,400 t of coal [WP-Ss]; about 10 knots, nearly square
 * on (spec). Her displacement is ours: her deadweight and a light ship of
 * about 3,850 t (Cb 0.78 × 134.1 × 17.7 × 7.47 × 1.025 ≈ 14,200 t) ≈
 * 14,500 t. Her stem top: the hole's 46 ft less its 26 ft under water,
 * 20 ft (6.1 m) [EOI]. A collier's full entrance (25°), 1 m of rake and
 * two decks in her bow: ours.
 */
const STORSTAD = wedgeBow({
  massT: 14500,
  beamM: 17.7,
  draughtM: 7.47,
  stemTopM: 6.1,
  entranceHalfDeg: 25,
  rakeM: 1,
  deckHs: [6.1, 3.2],
});

/**
 * The Empress of Ireland: 167.3 m, 20.0 m beam, 11.2 m depth, four steel
 * decks [WP-EI]; 27 ft (8.23 m) mean draught, almost stopped [EOI]. Her
 * displacement is ours (Cb 0.65 × 167.3 × 20 × 8.23 × 1.025 ≈ 18,300 t),
 * as is her side's top, her shelter deck at about 14 m.
 */
const EMPRESS: RamTarget = {
  massT: 18300,
  draughtM: 8.23,
  sheerZ: 14,
  halfBreadthM: 10,
  deckZs: [1.5, 5.4, 8.3, 11.2, 13.9],
  speedMs: 0,
};

const SQUARE = 90;

describe("Minorsky's energy (R7)", () => {
  it("adds 5% surge to the rammer and 40% sway to the struck ship", () => {
    const v = 5;
    const mr = 10000 * 1.05;
    const mt = 20000 * 1.4;
    const mu = ((mr * mt) / (mr + mt)) * 1000;
    expect(
      collisionEnergyMJ(10000, 20000, { speedMs: v, angleDeg: SQUARE })
    ).toBeCloseTo((0.5 * mu * v * v) / 1e6, 6);
  });

  it("gives way with her yaw when struck away from her centre of mass", () => {
    const blow = { speedMs: 5, angleDeg: SQUARE };
    // r = k: her effective mass halves.
    const mr = 10000 * (1 + SURGE_ADDED);
    const mt = (20000 * (1 + SWAY_ADDED)) / 2;
    const mu = ((mr * mt) / (mr + mt)) * 1000;
    expect(
      collisionEnergyMJ(10000, 20000, blow, {
        yawArmM: 50,
        yawGyrationM: 50,
      })
    ).toBeCloseTo((0.5 * mu * 25) / 1e6, 6);
    // Her yaw from her own hull: the hit's arm from her lcg, k = 0.25 L.
    const tg = ramTargetAt(olympic, OLYMPIC_HIT_X, 0);
    expect(tg.yawArmM).toBeCloseTo(OLYMPIC_HIT_X - olympic.lcg, 9);
    expect(tg.yawGyrationM).toBeCloseTo(YAW_GYRATION * olympic.lbp, 9);
    const mid = ramTargetAt(olympic, olympic.lcg, 0);
    const end = collisionEnergyMJ(7000, olympic.displacementT, blow, tg);
    const amid = collisionEnergyMJ(7000, olympic.displacementT, blow, mid);
    expect(end).toBeLessThan(amid);
  });

  it("leaves the rammer her share of the normal way, and her way along the side", () => {
    const tg = { massT: 20000 };
    const mr = 10000 * (1 + SURGE_ADDED);
    const mt = 20000 * (1 + SWAY_ADDED);
    // Square on: the two share the blow's way (a plastic blow).
    expect(rammerAfterMs(10000, tg, { speedMs: 8, angleDeg: 90 })).toBeCloseTo(
      (mr * 8) / (mr + mt),
      9
    );
    // At 30°: that share of her normal way along her line, plus her way
    // along the side.
    const s = Math.sin(Math.PI / 6);
    const c = Math.cos(Math.PI / 6);
    expect(rammerAfterMs(10000, tg, { speedMs: 8, angleDeg: 30 })).toBeCloseTo(
      ((mr * 8 * s) / (mr + mt)) * s + 8 * c * c,
      9
    );
  });

  it("puts all the rammer's normal way into steel against a pinned ship", () => {
    const blow = { speedMs: 5, angleDeg: 75 };
    const mr = 10000 * (1 + SURGE_ADDED);
    const vn = 5 * Math.sin((75 * Math.PI) / 180);
    // A wharf behind her: μ is the rammer's own effective mass, whatever
    // the struck ship weighs or where she is struck.
    for (const yaw of [{}, { yawArmM: 50, yawGyrationM: 50 }]) {
      const pinned = collisionEnergyMJ(10000, 3000, blow, {
        ...yaw,
        pinned: true,
      });
      expect(pinned).toBeCloseTo((0.5 * mr * 1000 * vn * vn) / 1e6, 6);
      expect(pinned).toBeGreaterThan(collisionEnergyMJ(10000, 3000, blow, yaw));
    }
    // She keeps only her way along the side.
    const c = Math.cos((75 * Math.PI) / 180);
    expect(
      rammerAfterMs(10000, { massT: 3000, pinned: true }, blow)
    ).toBeCloseTo(5 * c * c, 9);
  });

  it("stops a pinned blow where her damage stops, the surplus to the wharf", () => {
    // The Storstad into a small ship pinned at a wharf: far more energy
    // than her side can take before the bow's front is at her centreline.
    const small: RamTarget = { ...EMPRESS, massT: 3000, halfBreadthM: 6 };
    const blow = { speedMs: knots(10), angleDeg: SQUARE };
    const free = ramDamage(STORSTAD, small, blow);
    const pinned = ramDamage(STORSTAD, { ...small, pinned: true }, blow);
    expect(free.pinnedMJ).toBe(0);
    expect(pinned.energyMJ).toBeGreaterThan(free.energyMJ);
    // Square on: her bow goes in no farther than her centreline.
    expect(pinned.penetrationM).toBeLessThanOrEqual(6 + 1e-6);
    expect(pinned.approachM).toBeLessThanOrEqual(6 + 1e-6);
    expect(pinned.absorbedFraction).toBeLessThan(1);
    const used = MINORSKY_MJ0 + 47.2 * pinned.absorbedFraction * pinned.steelM3;
    expect(used + pinned.pinnedMJ).toBeCloseTo(pinned.energyMJ, 3);
    // A pinned blow too weak to reach her centreline stops on its energy.
    const soft = ramDamage(
      STORSTAD,
      { ...EMPRESS, pinned: true },
      { speedMs: knots(3), angleDeg: SQUARE }
    );
    expect(soft.pinnedMJ).toBeCloseTo(0, 1);
  });

  it("loses only the way normal to her side", () => {
    const square = collisionEnergyMJ(7000, 40000, {
      speedMs: 8,
      angleDeg: SQUARE,
    });
    const at30 = collisionEnergyMJ(7000, 40000, { speedMs: 8, angleDeg: 30 });
    expect(at30).toBeCloseTo(square / 4, 6);
  });

  it("breaks nothing below 32.7 MJ: a dent, no hole", () => {
    expect(damagedSteelM3(MINORSKY_MJ0)).toBe(0);
    expect(damagedSteelM3(MINORSKY_MJ0 + 47.2)).toBeCloseTo(1, 9);
    // The Storstad at 2 knots: about 5 MJ.
    const d = ramDamage(STORSTAD, EMPRESS, {
      speedMs: knots(2),
      angleDeg: SQUARE,
    });
    expect(d.energyMJ).toBeLessThan(MINORSKY_MJ0);
    expect(d.holed).toBe(false);
    expect(d.hole.areaM2).toBe(0);
  });

  it("uses the whole of Minorsky's steel", () => {
    for (const [bow, tg, kn] of [
      [STOCKHOLM, DORIA, 18],
      [STORSTAD, EMPRESS, 10],
      [STOCKHOLM, EMPRESS, 18],
    ] as const) {
      const d = ramDamage(bow, tg, { speedMs: knots(kn), angleDeg: SQUARE });
      expect(d.steelM3).toBeGreaterThan(0);
      expect(d.absorbedFraction).toBeCloseTo(1, 3);
      expect(d.approachM).toBeLessThan(APPROACH_MAX_M);
    }
  });

  it("never goes through and out the other side: the rammer's bow takes the rest", () => {
    const narrow = { ...DORIA, halfBreadthM: 4 };
    const blow = { speedMs: knots(18), angleDeg: SQUARE };
    const d = ramDamage(STOCKHOLM, narrow, blow);
    expect(d.penetrationM).toBeLessThanOrEqual(4 + 1e-9);
    // The energy is not thrown away: the approach goes on, crushing her
    // bow, until the steel damaged is R_T.
    expect(d.absorbedFraction).toBeCloseTo(1, 3);
    expect(d.approachM).toBeGreaterThan(4);
    expect(d.reachM).toBeGreaterThan(ramDamage(STOCKHOLM, DORIA, blow).reachM);
  });

  it("goes on past a high stem's cap to hole her under the water", () => {
    // The Poseidon's flared stem top touches the Titanic first, her
    // waterline about 15 m back: the approach goes on until it reaches
    // her side under the water too.
    const d = ramRun("titanic", "poseidon").damage!;
    expect(d.absorbedFraction).toBeCloseTo(1, 3);
    expect(d.hole.underwaterM2).toBeGreaterThan(5);
  });

  it("cuts an angled blow obliquely: depth × sin θ, width / sin θ", () => {
    // A plumb stem (no rake) into a wall; she steams at the rammer's way
    // along her side, so nothing slides.
    const plumb = wedgeBow({
      massT: 15000,
      beamM: 20,
      draughtM: 8,
      stemTopM: 9,
      entranceHalfDeg: 20,
      rakeM: 0,
      deckHs: [9, 6, 3],
    });
    const v = knots(18);
    const deg = 30;
    const th = (deg * Math.PI) / 180;
    const d = ramDamage(
      plumb,
      { ...DORIA, speedMs: v * Math.cos(th) },
      { speedMs: v, angleDeg: deg }
    );
    expect(d.tearM).toBeCloseTo(0, 6);
    expect(d.penetrationM).toBeCloseTo(d.approachM * Math.sin(th), 1);
    // Her section at her side: as wide as the bow there over sin θ.
    const w = 2 * plumb.halfBreadth(d.approachM, 0);
    expect(d.hole.lengthM).toBeGreaterThanOrEqual((w / Math.sin(th)) * 0.98);
  });

  it("cuts a wing's inner wall upright, whatever her outer hull's flare", () => {
    // Her side stands in 2 m under her waterline; the wall 3 m in is
    // upright either way: its hole is the same as for a plain wall.
    const flared: RamTarget = {
      ...EMPRESS,
      sideHalfBreadth: (z) => (z < EMPRESS.draughtM ? 8 : 10),
    };
    const blow = { speedMs: knots(10), angleDeg: SQUARE };
    const d = ramDamage(STORSTAD, flared, blow);
    const plain = { ...EMPRESS };
    const a = innerHole(STORSTAD, flared, blow, d, 3);
    const b = innerHole(STORSTAD, plain, blow, d, 3);
    expect(a.areaM2).toBeGreaterThan(0);
    expect(a.areaM2).toBeCloseTo(b.areaM2, 6);
    expect(a.zLow).toBeCloseTo(b.zLow, 6);
  });
});

describe("the calibration (R11)", () => {
  it("fits EFFECTIVE_PLATE_M to the Stockholm's 9 m into the Doria", () => {
    expect(EFFECTIVE_PLATE_M).toBe(0.0103);
    const d = ramDamage(STOCKHOLM, DORIA, {
      speedMs: knots(18),
      angleDeg: SQUARE,
    });
    expect(d.penetrationM).toBeGreaterThan(8.75);
    expect(d.penetrationM).toBeLessThan(9.25);
    // The band: 6 to 12 m (30 ft [spec], "nearly 40 ft" [WP-AD]).
    expect(d.penetrationM).toBeGreaterThanOrEqual(6);
    expect(d.penetrationM).toBeLessThanOrEqual(12);
    // She steamed on past the bow: the tear runs aft.
    expect(d.tearDir).toBe(-1);
  });

  it("tears the Doria 8–25 m along her side, wider at the top, into her water (checked, not fitted)", () => {
    // The Stockholm's "sharply raked" prow went in "nearly 40 feet" and
    // tore open five fuel tanks below the waterline [WP-AD]: her raked
    // stem's top is in her longest, so the hole is widest at the top and
    // reaches under the water. The band (8–25 m along her side) is ours,
    // around the roughly 12 m wide top some accounts give (not in
    // [WP-AD]), with room for the tear while she steamed on at 21.8 knots.
    const d = ramDamage(STOCKHOLM, DORIA, {
      speedMs: knots(18),
      angleDeg: SQUARE,
    });
    expect(d.hole.lengthM).toBeGreaterThanOrEqual(8);
    expect(d.hole.lengthM).toBeLessThanOrEqual(25);
    const rows = d.hole.rows;
    const len = (r: { fromM: number; toM: number }) => r.toM - r.fromM;
    expect(len(rows[rows.length - 1])).toBeGreaterThan(len(rows[0]) + 3);
    expect(d.hole.underwaterM2).toBeGreaterThan(0);
  });

  it("gives the Empress 20–50 m² under water (the inquiry: 32.5 m² or more; checked, not fitted)", () => {
    const d = ramDamage(STORSTAD, EMPRESS, {
      speedMs: knots(10),
      angleDeg: SQUARE,
    });
    expect(d.hole.underwaterM2).toBeGreaterThanOrEqual(20);
    expect(d.hole.underwaterM2).toBeLessThanOrEqual(50);
    // From the Storstad's forefoot (her 7.47 m draught; the inquiry's
    // 26 ft, 7.9 m) to her stem top: 13.6 m (the inquiry's 46 ft, 14 m).
    expect(d.hole.zHigh - d.hole.zLow).toBeGreaterThan(12);
    expect(d.hole.zHigh - d.hole.zLow).toBeLessThan(14.5);
  });

  const hawke = () =>
    ramOpenings(olympic, HAWKE_BOW, {
      hitX: OLYMPIC_HIT_X,
      side: "starboard",
      blow: { speedMs: knots(17), angleDeg: 30 },
      targetSpeedMs: knots(16),
    });

  // The real hole [WB]: about 15 ft by 10 ft (4.6 × 3.0 m, 13.9 m²),
  // the plating forced in 5–6 ft. The band: 0.5–3× its area, 1.5–8 m
  // tall, only her back peak and back shaft tunnel. Her real afternoon
  // keeps its calibrated holes (her trim does not depend on their area)
  // and never uses this model: this checks the model at a ship's end.
  it("holes the Olympic 7–42 m², 1.5–8 m tall, only in her back peak and back shaft tunnel (the Hawke)", () => {
    const { damage, openings } = hawke();
    expect(damage.holed).toBe(true);
    expect(damage.absorbedFraction).toBeCloseTo(1, 3);
    expect(openings.length).toBeGreaterThan(0);
    for (const o of openings) {
      expect(["aft-peak", "tunnel-2"]).toContain(o.compartmentId);
      expect(o.side).toBe("starboard");
    }
    const total = openings.reduce((a, o) => a + o.areaM2, 0);
    expect(total).toBeGreaterThanOrEqual(7);
    expect(total).toBeLessThanOrEqual(42);
    const tall = damage.hole.zHigh - damage.hole.zLow;
    expect(tall).toBeGreaterThanOrEqual(1.5);
    expect(tall).toBeLessThanOrEqual(8);
  });

  it("reads her side from her own hull (amidships, a wall at half her beam)", () => {
    const tg = ramTargetAt(olympic, 0, knots(16));
    // Amidships her side is a wall: her outermost half-breadth at her
    // waterline too.
    expect(tg.sideHalfBreadth!(olympic.draught)).toBeCloseTo(
      tg.halfBreadthM,
      1
    );
    expect(tg.halfBreadthM).toBeCloseTo(olympic.beam / 2, 0);
  });
});

describe("a weak hull (the $1 Yacht's and the Ice Cream Ship's, `ShipSpec.ramHull`)", () => {
  it("is theirs alone: every other ship keeps Minorsky's line", () => {
    for (const id of SHIP_IDS)
      expect([id, SHIPS[id].ramHull !== undefined]).toEqual([
        id,
        id === "winterhaven" || id === "icecream",
      ]);
    expect(ramTargetAt(olympic, 0, 0).weakHull).toBeUndefined();
    expect(damagedSteelM3(MINORSKY_MJ0)).toBe(0);
    expect(damagedSteelM3(MINORSKY_MJ0 + 47.2)).toBeCloseTo(1, 9);
  });

  it("breaks by its own line, and none of the damage is the rammer's", () => {
    const hull = { holeMJ: 0.25, mjPerM3: 6 };
    expect(damagedSteelM3(0.25, hull)).toBe(0);
    expect(damagedSteelM3(6.25, hull)).toBeCloseTo(1, 9);
    const big = ramRun("winterhaven", "titanic");
    expect(big.damage!.energyMJ).toBeLessThan(MINORSKY_MJ0);
    expect(big.damage!.holed).toBe(true);
    expect(big.damage!.hole.underwaterM2).toBeGreaterThan(1);
    expect(big.damage!.crushM).toBe(0);
    expect(big.target.rammer!.crushM).toBe(0);
    // A steel ship's rammer is crushed as far as she went in, as ever.
    const steel = ramRun("olympic", "titanic").damage!;
    expect(steel.crushM).toBe(steel.reachM);
    // The yacht's own bow breaks nothing but the peace.
    expect(ramRun("titanic", "winterhaven").damage!.holed).toBe(false);
  });
});
