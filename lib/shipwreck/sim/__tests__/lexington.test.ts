import { SHIP_IDS, WRECK_IDS } from "../../ships";
import { storyClockS } from "../../ships/clockLapse";
import {
  LEXINGTON_TIMES as T,
  LEX_DISPLACEMENT_T,
  LEX_EXPLOSION,
  LEX_GM,
  LEX_KG,
  LEX_KG_ESTIMATE,
  LEX_KM,
  LEX_OIL_MOVED_T,
  LEX_TORPEDO_X,
  LEX_WING_PERMEABILITY,
  lexington,
} from "../../ships/lexington";
import { LEX_DRAUGHT, frameX } from "../../ships/lexingtonHull";
import type { ShipSpec } from "../../ships/types";
import { buildHull, hullSlice } from "../geometry";
import { R_CHT, R_MZ, R_SIZE, R_VOL, integrateSlice } from "../hydrostatics";
import { type SimOptions, simulate, whatIfOpenings } from "../run";
import type { SimTrack } from "../track";

/**
 * The USS Lexington's day in the Coral Sea, 8 May 1942 (a sims-lane test;
 * her spec docs/superpowers/specs/2026-12-13-shipwreck-lexington-
 * design.md, R1–R8; the sim README, "The Lexington's calibration"): her
 * data, her real day by honest physics (two aerial torpedoes list her
 * 6–7° to port; the oil her crew moved stands her up; the blasts open no
 * hull under her waterline; her escort's torpedoes sink her), her What
 * ifs, and her uncertain inputs at their ranges' ends.
 */

/** Her clock's time of day (s after midnight) at shown second t. */
const clockOf = (t: number) =>
  storyClockS(lexington, t) + lexington.clockStartS;
const hm = (h: number, m = 0) => h * 3600 + m * 60;

/** Her deepest list to port (deg, positive) between two shown seconds. */
function portPeak(tr: SimTrack, from: number, to: number): number {
  let most = 0;
  for (const f of tr.frames)
    if (f.t >= from && f.t <= to) most = Math.max(most, -f.listDeg);
  return most;
}

const play = (spec: ShipSpec = lexington, o: SimOptions = {}) =>
  simulate(spec, whatIfOpenings(spec, []), o);

/** Her day up to just after the first blast, the escort's torpedoes off. */
const morning = (spec: ShipSpec) =>
  play(spec, { scuttle: false, endT: T.blast1 + 30 });

describe("the Lexington's data", () => {
  it("is a ship of the game with her own wreck, the airstrike's story", () => {
    expect(SHIP_IDS).toContain("lexington");
    expect(WRECK_IDS).toContain("lexington");
    expect(lexington.cause).toBe("airstrike");
    expect(lexington.seaDepthM).toBe(3000);
    expect(lexington.clockDate).toEqual({ year: 1942, month: 5, day: 8 });
    expect(lexington.lapsePhysics).toBe(true);
    // 850 ft between perpendiculars, 888 ft overall, 105 ft 5 in beam.
    expect(lexington.lbp).toBeCloseTo(259.08, 2);
    expect(lexington.loa).toBeCloseTo(270.66, 2);
    expect(lexington.beam / 0.3048).toBeCloseTo(105 + 5 / 12, 1);
  });

  it("floats her displacement at her draught, with a carrier's GM", () => {
    const hull = buildHull(lexington);
    const slice = hullSlice(hull, hull.xMin, hull.xMax);
    const out = new Float64Array(R_SIZE);
    integrateSlice(slice, 0, 0, 1, -LEX_DRAUGHT, out);
    const v = out[R_VOL];
    expect(Math.abs(v * 1.025 - LEX_DISPLACEMENT_T)).toBeLessThan(50);
    expect((out[R_MZ] + out[R_CHT]) / v).toBeCloseTo(LEX_KM, 2);
    expect(LEX_KM - lexington.kg).toBeCloseTo(LEX_GM, 3);
    expect(lexington.kg).toBe(LEX_KG);
    expect(LEX_GM).toBeGreaterThanOrEqual(2);
    expect(LEX_GM).toBeLessThanOrEqual(3);
    // Her mass estimate's KG (11.40 m), 0.81 m under hers: the estimate's
    // spread (±0.5 m from the hull steel alone) and her tanks' free surface.
    expect(LEX_KG - LEX_KG_ESTIMATE).toBeGreaterThan(0);
    expect(LEX_KG - LEX_KG_ESTIMATE).toBeLessThan(0.9);
  });

  it("puts every moment at its time on her clock", () => {
    const at: [number, number][] = [
      [T.torpedo1, hm(11, 20)],
      [T.attackOver, hm(11, 32)],
      [T.landing, hm(11, 39)],
      [T.level, hm(12, 40)],
      [T.blast1, hm(12, 47)],
      [T.blast2, hm(13, 19)],
      [T.blast3, hm(14, 42)],
      [T.blast4, hm(15, 25)],
      [T.abandon, hm(17, 7)],
      [T.captainOff, hm(18, 30)],
      [T.phelps, hm(19, 15)],
      [T.sunk, hm(19, 52)],
      [T.end, hm(24)],
    ];
    for (const [t, clock] of at)
      expect(Math.abs(clockOf(t) - clock)).toBeLessThan(30);
    // About two shown hours from the planes to her sinking (R7), the
    // attack at ×1.
    expect(T.sunk - T.planes).toBeGreaterThan(90 * 60);
    expect(T.sunk - T.planes).toBeLessThan(130 * 60);
    expect(clockOf(T.attackOver) - clockOf(0)).toBeCloseTo(T.attackOver, 0);
  });

  it("has her damage: two port torpedoes, no bomb holes, three from her escort", () => {
    const torps = lexington.realNight.filter((o) => o.from === "torpedo");
    expect(torps.map((o) => o.side)).toEqual(["port", "port"]);
    expect(torps.map((o) => o.x)).toEqual([...LEX_TORPEDO_X]);
    // Frames 60–65 and about 85 [WDR].
    expect(LEX_TORPEDO_X[0]).toBeLessThan(frameX(60));
    expect(LEX_TORPEDO_X[0]).toBeGreaterThan(frameX(65));
    for (const o of torps) expect(o.zHigh).toBeLessThan(lexington.draught);
    // The two bombs opened no hull plating [WDR]; the near miss's
    // fragments are a small opening.
    for (const o of lexington.realNight.filter((x) => x.from === "bomb"))
      expect(o.areaM2).toBeLessThan(0.2);
    // The 3:25 PM blast's hole is above her waterline.
    for (const o of lexington.realNight.filter((x) => x.from === "blast"))
      expect(o.zLow).toBeGreaterThan(lexington.draught + 1);
    const scuttle = lexington.realNight.filter((o) => o.from === "scuttle");
    expect(scuttle).toHaveLength(3);
    // Two on her port side, then one on her starboard side [WDR].
    expect(scuttle.map((o) => o.side)).toEqual(["port", "port", "starboard"]);
    for (const o of scuttle) expect(o.t!).toBeGreaterThanOrEqual(T.phelps - 1);
  });

  it("has her blasts, her abandon and the end as scripted events", () => {
    const ex = lexington.scripted.filter((e) => e.kind === "explosion");
    const at = (i: number) => ex.find((e) => e.index === i)!.t;
    expect(at(LEX_EXPLOSION.firstBlast)).toBe(T.blast1);
    for (const t of [T.blast1, T.blast2, T.blast3, T.blast4])
      expect(ex.map((e) => e.t)).toContain(t);
    expect(at(LEX_EXPLOSION.sinking)).toBe(T.sunk);
    const boats = lexington.scripted.filter((e) => e.kind === "boat-lowered");
    expect(boats.length).toBeGreaterThanOrEqual(3);
    expect(boats[0].t).toBe(T.abandon);
  });

  it("moves less oil than her tanks could take", () => {
    // About 6% of her 6,688 long tons of fuel [WPc].
    expect(LEX_OIL_MOVED_T).toBeLessThan(0.1 * 6688 * 1.016);
    const muster = lexington.heel!.muster!;
    expect(muster.massT).toBe(LEX_OIL_MOVED_T);
    expect(muster.ownList).toBe(true);
    expect(muster.fromT).toBeGreaterThan(T.torpedo2);
    expect(muster.toT).toBe(T.level);
  });
});

describe("her real day", () => {
  const tr = play();

  it("lists 5–8° to port after the torpedoes (history 6–7°)", () => {
    const peak = portPeak(tr, 0, T.attackOver + 60);
    expect(peak).toBeGreaterThan(5);
    expect(peak).toBeLessThan(8);
    // The oil the crew moved: less than the sea water her port sluice
    // tanks took in, so the starboard ones opposite had room for it.
    const f = tr.frames.find((x) => x.t >= T.level)!;
    expect(LEX_OIL_MOVED_T).toBeLessThan(f.waterAboardT);
  });

  it("is level again (under 1.5°) once the oil is moved, until her magazines flood", () => {
    for (const f of tr.frames)
      if (f.t >= T.level && f.t < T.magazines)
        expect(Math.abs(f.listDeg)).toBeLessThan(1.5);
  });

  it("has the report's attitude when her escort fires: a small list to port, a small trim by the head", () => {
    const f = tr.frames.reduce((a, b) =>
      Math.abs(b.t - T.phelps) < Math.abs(a.t - T.phelps) ? b : a
    );
    // "nearly on an even keel with a small list to port and a small trim
    // down by the head" [WDR].
    expect(f.listDeg).toBeLessThan(-0.5);
    expect(f.listDeg).toBeGreaterThan(-3);
    expect(f.trimDeg).toBeGreaterThan(0);
    expect(f.trimDeg).toBeLessThan(1);
  });

  it("stays afloat through the afternoon: her blasts open nothing under her waterline", () => {
    expect(tr.sankAtT).not.toBeNull();
    expect(tr.sankAtT!).toBeGreaterThan(T.phelps);
    const before = tr.frames.filter((f) => f.t < T.magazines);
    for (const f of before) expect(f.waterAboardT).toBeLessThan(1200);
  });

  it("sinks after her escort's torpedoes, about 7:52 PM, and lands upright", () => {
    expect(tr.outcome).toBe("sank");
    const sank = clockOf(tr.sankAtT!);
    // The physics' 7:52 PM (history 7:52 PM [WP], 7:56 in her log).
    expect(Math.abs(sank - hm(19, 52))).toBeLessThan(5 * 60);
    const last = tr.frames[tr.frames.length - 1];
    for (const b of last.bodies) {
      expect(Math.abs((b.roll * 180) / Math.PI)).toBeLessThan(10);
      expect(Math.abs((b.pitch * 180) / Math.PI)).toBeLessThan(10);
    }
    expect(tr.brokeAtT).toBeNull();
  });

  it("has her blasts, her boats and the end in the run's events", () => {
    const kinds = tr.events.map((e) => e.kind);
    expect(kinds.filter((k) => k === "explosion")).toHaveLength(9);
    expect(kinds).toContain("boat-lowered");
    expect(kinds).toContain("stern-under");
  });
});

describe("her What ifs (R8), pinned to what the physics gives", () => {
  it("fuel lines emptied: no blasts, she keeps her way and reaches the fleet", () => {
    const tr = play(lexington, { fuelPurged: true });
    expect(tr.outcome).toBe("floated");
    const kinds = tr.events.map((e) => e.kind);
    expect(kinds).toContain("sheltered");
    expect(kinds).not.toContain("explosion");
    expect(kinds).not.toContain("boat-lowered");
    // The torpedoes still list her, and the oil still stands her up.
    expect(portPeak(tr, 0, T.attackOver + 60)).toBeGreaterThan(5);
    expect(Math.abs(tr.frames[tr.frames.length - 1].listDeg)).toBeLessThan(1.5);
  });

  it("only the bombs: no torpedo holes, no oil moved, she floats on", () => {
    const tr = play(lexington, { aerialTorpedoes: false });
    expect(tr.outcome).toBe("floated");
    const kinds = tr.events.map((e) => e.kind);
    expect(kinds).toContain("sheltered");
    expect(kinds).not.toContain("explosion");
    for (const f of tr.frames) expect(Math.abs(f.listDeg)).toBeLessThan(0.5);
    expect(tr.frames[tr.frames.length - 1].waterAboardT).toBeLessThan(50);
  });

  it("not sunk that evening: her blasts, then afloat and level at midnight", () => {
    const tr = play(lexington, { scuttle: false });
    expect(tr.outcome).toBe("floated");
    const ex = tr.events.filter((e) => e.kind === "explosion");
    expect(ex.map((e) => e.index)).toEqual([0, 1, 2, 3, 4]);
    expect(Math.abs(clockOf(tr.endT) - hm(24))).toBeLessThan(60);
    // Her flooded magazines still fill slowly at midnight (no steady
    // freeze): a little to port and by the head, nowhere near going.
    expect(tr.events.some((e) => e.kind === "floating-steady")).toBe(false);
    const last = tr.frames[tr.frames.length - 1];
    expect(Math.abs(last.listDeg)).toBeLessThan(3);
    expect(Math.abs(last.trimDeg)).toBeLessThan(1);
  });
});

describe("her inputs at their ranges' ends (README)", () => {
  const withWings = (gm: number, perm: number): ShipSpec => ({
    ...lexington,
    kg: LEX_KM - gm,
    compartments: lexington.compartments.map((c) =>
      c.permeability === LEX_WING_PERMEABILITY
        ? { ...c, permeability: perm }
        : c
    ),
  });

  it("lists her 3–8° to port over GM 2.2–2.9 m and wing permeability 0.4–0.6", () => {
    const lo = portPeak(morning(withWings(2.9, 0.4)), 0, T.attackOver + 60);
    const hi = portPeak(morning(withWings(2.2, 0.6)), 0, T.attackOver + 60);
    expect(lo).toBeGreaterThan(3);
    expect(lo).toBeLessThan(4);
    expect(hi).toBeGreaterThan(6.5);
    expect(hi).toBeLessThan(7.5);
  });

  it("lists her about 7° whatever the torpedo holes' size (6–15 m²)", () => {
    for (const a of [6, 15]) {
      const spec: ShipSpec = {
        ...lexington,
        realNight: lexington.realNight.map((o) =>
          o.from === "torpedo" ? { ...o, areaM2: a } : o
        ),
      };
      const peak = portPeak(morning(spec), 0, T.attackOver + 60);
      expect(peak).toBeGreaterThan(6.4);
      expect(peak).toBeLessThan(7.6);
    }
  });

  it("sinks her within a few minutes of 7:52 PM whatever her escort's holes (10–20 m²)", () => {
    for (const a of [10, 20]) {
      const spec: ShipSpec = {
        ...lexington,
        realNight: lexington.realNight.map((o) =>
          o.from === "scuttle" ? { ...o, areaM2: a } : o
        ),
      };
      const tr = play(spec);
      expect(tr.outcome).toBe("sank");
      expect(Math.abs(clockOf(tr.sankAtT!) - hm(19, 52))).toBeLessThan(3 * 60);
    }
  });

  it("sinks after only two of her escort's torpedoes too, within a minute of the three", () => {
    let n = 0;
    const spec: ShipSpec = {
      ...lexington,
      realNight: lexington.realNight.filter(
        (o) => o.from !== "scuttle" || n++ < 2
      ),
    };
    // Her flooded magazines and the blasts' torn bulkheads have left her
    // so little to spare that the two port hits are enough (the report:
    // "little visible effect" at first); the third only hastens it.
    const two = play(spec);
    const tr3 = play(lexington);
    expect(two.outcome).toBe("sank");
    expect(Math.abs(two.sankAtT! - tr3.sankAtT!)).toBeLessThan(120);
  });
});
