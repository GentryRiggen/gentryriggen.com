import { SHIP_IDS, WRECK_IDS, specFor } from "../../ships";
import { storyClockS } from "../../ships/clockLapse";
import {
  CASING_DOOR_M2,
  FELICITY_CALM_SHELTER,
  FELICITY_CALM_TOW_PATH,
  FELICITY_CAR_DECKS,
  FELICITY_CLOCK_LAPSE,
  FELICITY_DAY14,
  FELICITY_DISPLACEMENT_T,
  FELICITY_FREEBOARD_Z,
  FELICITY_KG,
  FELICITY_PATH,
  FELICITY_SHELTER,
  FELICITY_TIMES as T,
  FELICITY_TOP_Z,
  felicity,
  felicityClock,
} from "../../ships/felicity";
import { fireNeverStartsSpec } from "../../ships/fireNeverStarts";
import type { ShipSpec } from "../../ships/types";
import { buildHull, hullSlice } from "../geometry";
import { R_CHT, R_MZ, R_SIZE, R_VOL, integrateSlice } from "../hydrostatics";
import { type SimOptions, simulate, whatIfOpenings } from "../run";
import type { SimTrack } from "../track";

/**
 * The Felicity Ace's two weeks, 16 February to 1 March 2022 (a sims-lane
 * test; her spec docs/superpowers/specs/2026-12-14-shipwreck-felicity-
 * design.md, R1-R6 and R10; the sim README, "The Felicity Ace's
 * calibration"): her data, her real days by honest physics (the cooling
 * water lists her a little; her openings on the last morning let the sea
 * in until she lies right over and goes down by the stern), her What ifs, and her guessed
 * inputs at their ranges' ends.
 */

/** Her clock at shown second t (s after 06:00 on Day 1). */
const clockOf = (t: number) => storyClockS(felicity, t);
/** A moment of Day 14, 1 March (s after 06:00 on Day 1). */
const day14 = (h: number, m = 0) => felicityClock(14, h, m);

const play = (spec: ShipSpec = felicity, o: SimOptions = {}) =>
  simulate(spec, whatIfOpenings(spec, []), o);

const listAt = (tr: SimTrack, t: number) =>
  tr.frames.find((f) => f.t >= t)!.listDeg;
/** When she first lists `deg` to starboard (shown s), or null. */
const whenListed = (tr: SimTrack, deg: number) =>
  tr.frames.find((f) => f.listDeg >= deg)?.t ?? null;

describe("the Felicity Ace's data", () => {
  it("is a ship of the game with her own wreck, the car fire's story", () => {
    expect(SHIP_IDS[SHIP_IDS.indexOf("lexington") + 1]).toBe("felicity");
    expect(WRECK_IDS).toContain("felicity");
    expect(felicity.cause).toBe("carfire");
    expect(felicity.seaDepthM).toBe(3000);
    expect(felicity.clockDate).toEqual({ year: 2022, month: 2, day: 16 });
    // 199.99 m overall, 32.26 m beam, 9.7 m draught, 22.3 knots [WP].
    expect(felicity.loa).toBe(199.99);
    expect(felicity.beam).toBe(32.26);
    expect(felicity.draught).toBe(9.7);
    expect(felicity.serviceSpeedKn).toBe(22.3);
  });

  it("floats her displacement at her draught, with a car carrier's GM", () => {
    const hull = buildHull(felicity);
    const slice = hullSlice(hull, hull.xMin, hull.xMax);
    const out = new Float64Array(R_SIZE);
    integrateSlice(slice, 0, 0, 1, -felicity.draught, out);
    const v = out[R_VOL];
    expect(Math.abs(v * 1.025 - FELICITY_DISPLACEMENT_T)).toBeLessThan(50);
    const km = (out[R_MZ] + out[R_CHT]) / v;
    expect(km - FELICITY_KG).toBeGreaterThan(1.5);
    expect(km - FELICITY_KG).toBeLessThan(3);
  });

  it("is a tall box of open car decks over a low freeboard deck", () => {
    const box = felicity.superstructure.find(
      (b) => b.id === FELICITY_CAR_DECKS
    )!;
    expect(box.topZ).toBe(FELICITY_TOP_Z);
    expect(box.rooms).toEqual({ wallsY: [0], doorM2: CASING_DOOR_M2 });
    expect(FELICITY_FREEBOARD_Z - felicity.draught).toBeCloseTo(3.2, 6);
    for (const c of felicity.compartments)
      expect(c.fwdBulkheadTopZ).toBe(FELICITY_FREEBOARD_Z);
  });

  it("gives way only on her last morning, to starboard, over her waterline", () => {
    expect(felicity.realNight).toBe(FELICITY_DAY14);
    expect(FELICITY_DAY14).toHaveLength(4);
    for (const o of FELICITY_DAY14) {
      expect(o.side).toBe("starboard");
      expect(o.from).toBe("sea");
      // Over her waterline upright: they take no water until she leans.
      expect(o.zLow).toBeGreaterThan(felicity.draught);
      expect(clockOf(o.t!)).toBeGreaterThanOrEqual(day14(8, 40) - 1);
      expect(clockOf(o.t!)).toBeLessThan(day14(9));
    }
    // No rule tips her: nothing scripted, no weight moved across her.
    expect(felicity.scripted).toEqual([]);
    expect(felicity.heel).toBeUndefined();
    expect(felicity.shelter).toBeUndefined();
  });
});

describe("her clock (R3)", () => {
  it("plays 13 days 3 hours in about an hour and a quarter, ever forward", () => {
    for (let i = 1; i < FELICITY_CLOCK_LAPSE.length; i += 1) {
      const [t0, c0] = FELICITY_CLOCK_LAPSE[i - 1];
      const [t1, c1] = FELICITY_CLOCK_LAPSE[i];
      expect(t1).toBeGreaterThan(t0);
      // Never slower than real time.
      expect((c1 - c0) / (t1 - t0)).toBeGreaterThanOrEqual(1);
    }
    expect(T.listed).toBeGreaterThan(3600);
    expect(T.listed).toBeLessThan(4500);
  });

  it("runs at about real time from her first opening on", () => {
    const rate = (a: number, b: number) => (clockOf(b) - clockOf(a)) / (b - a);
    expect(rate(T.openings, T.listed)).toBeLessThan(1.15);
    expect(rate(T.listed, T.listed + 1200)).toBeCloseTo(1, 6);
  });

  it("puts every moment at its time on her clock", () => {
    const at: [number, number][] = [
      [T.fire, 0],
      [T.crewAway, felicityClock(1, 8)],
      [T.tugsArrive, felicityClock(7, 6)],
      [T.coolingFrom, felicityClock(7, 8)],
      [T.boarded, felicityClock(9, 12)],
      [T.towStarts, felicityClock(10, 6)],
      [T.openings, day14(8, 40)],
      [T.listed, day14(9)],
    ];
    // Within a tenth of a shown second, at the burning days' rate.
    for (const [t, clock] of at)
      expect(Math.abs(clockOf(t) - clock)).toBeLessThan(60);
  });
});

describe("her way (R6)", () => {
  it("stops, drifts back east, then is towed, with no jump in it", () => {
    const xAt = (t: number) => FELICITY_PATH.find((p) => p[0] >= t)![1];
    const stopped = xAt(240);
    expect(stopped).toBeGreaterThan(0);
    expect(xAt(T.towStarts)).toBeLessThan(stopped);
    const last = FELICITY_PATH[FELICITY_PATH.length - 1];
    expect(last[0]).toBe(T.listed);
    expect(last[3]).toBeCloseTo(-135, 6);
    for (const path of [FELICITY_PATH, FELICITY_CALM_TOW_PATH])
      for (let i = 1; i < path.length; i += 1) {
        const [t0, x0, y0] = path[i - 1];
        const [t1, x1, y1] = path[i];
        expect(t1).toBeGreaterThan(t0);
        expect(Math.hypot(x1 - x0, y1 - y0) / (t1 - t0)).toBeLessThan(10);
      }
    expect(FELICITY_CALM_TOW_PATH.at(-1)![0]).toBe(FELICITY_SHELTER.t);
  });
});

describe("her real days", () => {
  const tr = play();

  it("burns and drifts level and dry until the tugs cool her", () => {
    for (const f of tr.frames)
      if (f.t < T.coolingFrom) {
        expect(Math.abs(f.listDeg)).toBeLessThan(0.1);
        expect(f.waterAboardT).toBeLessThan(1);
      }
  });

  it("lists a few degrees to starboard from the cooling water, and holds there", () => {
    for (const t of [T.towStarts + 30, T.day14, T.openings - 5]) {
      expect(listAt(tr, t)).toBeGreaterThan(3);
      expect(listAt(tr, t)).toBeLessThan(6);
    }
    const f = tr.frames.find((x) => x.t >= T.openings - 5)!;
    expect(f.waterAboardT).toBeGreaterThan(400);
    expect(f.waterAboardT).toBeLessThan(600);
  });

  it("has aboard just the water the tugs left, whatever its rate", () => {
    const [hose] = felicity.hoses!;
    for (const m3s of [0.25, 0.5, hose.m3s, 2]) {
      const run = play({ ...felicity, hoses: [{ ...hose, m3s }] });
      const f = run.frames.find((x) => x.t >= T.openings - 5)!;
      const pouredT = m3s * (hose.toT - hose.fromT) * 1.025;
      expect(Math.abs(f.waterAboardT - pouredT)).toBeLessThan(3);
      // Poured on her starboard side, it lists her that way.
      expect(f.listDeg).toBeGreaterThan(1);
    }
  });

  it("lies about 45 degrees to starboard near 9:00 AM on 1 March [WP]", () => {
    const t = whenListed(tr, 45)!;
    expect(t).not.toBeNull();
    expect(Math.abs(clockOf(t) - day14(9))).toBeLessThan(5 * 60);
    expect(listAt(tr, T.listed)).toBeGreaterThan(40);
    expect(listAt(tr, T.listed)).toBeLessThan(50);
  });

  it("leans past 60 degrees, then sinks stern first by about 9:20 AM, in one piece", () => {
    expect(tr.outcome).toBe("sank");
    expect(tr.brokeAtT).toBeNull();
    expect(clockOf(tr.sankAtT!)).toBeGreaterThan(day14(9, 12));
    expect(clockOf(tr.sankAtT!)).toBeLessThan(day14(9, 22));
    // Over on her starboard side, never keel up and never to port, until
    // her flooded stern takes her down: from then on she stands nearly on
    // end, where a list means nothing.
    const before = tr.frames.filter(
      (f) => f.t < tr.sankAtT! && Math.abs(f.trimDeg) < 30
    );
    const most = Math.max(...before.map((f) => f.listDeg));
    expect(most).toBeGreaterThan(60);
    expect(most).toBeLessThan(75);
    for (const f of before) expect(f.listDeg).toBeGreaterThan(-0.1);
    const steepest = Math.min(
      ...tr.frames.filter((f) => f.t < tr.sankAtT!).map((f) => f.trimDeg)
    );
    expect(steepest).toBeLessThan(-60);
  });

  it("has her crew away long before, and the sea floor last", () => {
    const at = (k: string) => tr.events.find((e) => e.kind === k)!.t;
    expect(at("lights-out")).toBe(T.crewAway);
    expect(at("bow-under")).toBeGreaterThan(T.listed);
    expect(at("stern-lands")).toBeGreaterThan(at("stern-under"));
    expect(tr.events.some((e) => e.kind === "sheltered")).toBe(false);
  });
});

describe("her What ifs (R10), pinned to what the physics gives", () => {
  it("calm seas on the tow: her openings never give way, and she rides on", () => {
    const tr = play(felicity, { calmTow: true });
    expect(tr.outcome).toBe("floated");
    expect(tr.events.map((e) => e.kind)).toContain("sheltered");
    expect(tr.endT).toBeCloseTo(FELICITY_SHELTER.t, 0);
    // The cooling water is still aboard: the same small list.
    const last = tr.frames[tr.frames.length - 1];
    expect(last.listDeg).toBeGreaterThan(3);
    expect(last.listDeg).toBeLessThan(6);
  });

  it("the fire never starts: dry and level at Davisville", () => {
    const spec = fireNeverStartsSpec(felicity);
    expect(spec.realNight).toEqual([]);
    expect(spec.hoses).toBeUndefined();
    const tr = play(spec);
    expect(tr.outcome).toBe("floated");
    expect(tr.endT).toBeCloseTo(FELICITY_CALM_SHELTER.t, 0);
    const kinds = tr.events.map((e) => e.kind);
    expect(kinds).toContain("sheltered");
    expect(kinds).not.toContain("lights-out");
    for (const f of tr.frames) {
      expect(Math.abs(f.listDeg)).toBeLessThan(0.1);
      expect(f.waterAboardT).toBeLessThan(1);
    }
  });

  it("works for another ship in her story too", () => {
    const spec = specFor("stockholm", "felicity");
    expect(play(spec).outcome).toBe("sank");
    expect(play(spec, { calmTow: true }).outcome).toBe("floated");
    expect(play(fireNeverStartsSpec(spec)).outcome).toBe("floated");
  });
});
