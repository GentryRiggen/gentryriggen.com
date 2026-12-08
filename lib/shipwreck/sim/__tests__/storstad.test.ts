import { bowOf } from "../../ram/bow";
import { crushOpenings, ramOpenings } from "../../ram/openings";
import {
  EMPRESS_BH,
  NO_WRECK_IDS,
  SHIP_IDS,
  SHIPS,
  STORSTAD_BH,
  WRECK_IDS,
  defaultWreckOf,
  empress,
  getShip,
  storstad,
} from "../../ships";
import { KNOT_MS } from "../constants";
import { buildHull, hullSlice } from "../geometry";
import {
  R_CHT,
  R_MX,
  R_MZ,
  R_SIZE,
  R_VOL,
  integrateSlice,
} from "../hydrostatics";
import { simulate } from "../run";
import type { ShipSpec } from "../../ships/types";

/**
 * The Storstad's data, her blow into the Empress of Ireland and her own
 * crushed bow (the Empress spec's R6–R8): a sims-lane test (jest.sims.js).
 *
 * The blow (R7), the ram model on the two real specs: her bow at bulkhead
 * 5, starboard, 79°, 10 knots, the Empress stopped. It crushes her own
 * bow 6.2 m (the inquiry's "at least 25 ft", 7.6 m, is not reached: her
 * shelter-decked bow is stiffer than the old well-decked one); the hole
 * is 67.8 m², 31.8 m² of it under the water (the inquiry's "at least 350
 * sq ft", 32.5 m², and the Empress's real hole's 33.8 m²), 6.8 m long and
 * 0.5–14.4 m over the Empress's keel: her stem's top is her shelter
 * deck's sheer, 6.2 m over her waterline, and the inquiry's hole was
 * 46 ft tall, to 14.3 m.
 *
 * Her crushed bow (R8) in the Empress's water: only her fore peak floods
 * (the crush stops short of her collision bulkhead), about 130 t, and she
 * floats steady, 0.2° by the head, upright.
 */

const FT = 0.3048;

function upright() {
  const hull = buildHull(storstad);
  const slice = hullSlice(hull, hull.xMin, hull.xMax);
  const out = new Float64Array(R_SIZE);
  integrateSlice(slice, 0, 0, 1, -storstad.draught, out);
  const v = out[R_VOL];
  return {
    tonnes: (v * 1025) / 1000,
    cb: v / (storstad.lbp * storstad.beam * storstad.draught),
    km: (out[R_MZ] + out[R_CHT]) / v,
    lcb: out[R_MX] / v,
  };
}

/** The real blow on the two real specs (R7). */
function realBlow() {
  return ramOpenings(empress, bowOf(storstad), {
    hitX: EMPRESS_BH[5],
    side: "starboard",
    blow: { speedMs: 10 * KNOT_MS, angleDeg: 79 },
    targetSpeedMs: 0,
  });
}

describe("the Storstad's data", () => {
  it("is in the registry after the Empress, with no wreck of her own", () => {
    expect(getShip("storstad")).toBe(storstad);
    expect(SHIPS.storstad).toBe(storstad);
    expect(SHIP_IDS.indexOf("storstad")).toBe(SHIP_IDS.indexOf("empress") + 1);
    expect(storstad.noWreck).toEqual({ story: "empress" });
    expect(NO_WRECK_IDS).toContain("storstad");
    expect(WRECK_IDS).not.toContain("storstad");
    expect(defaultWreckOf("storstad")).toBe("empress");
    expect(storstad.serviceSpeedKn).toBe(10);
  });

  it("has her length, breadth, depth and laden draught", () => {
    expect(storstad.lbp).toBeCloseTo(440 * FT, 1);
    expect(storstad.beam).toBeCloseTo(17.71, 2);
    // Moulded depth to the upper deck [Inq1]; her hull's top is the
    // shelter deck [Inq4], one 8 ft tween over it.
    const deck = (name: string) => storstad.decks.find((d) => d.name === name);
    expect(deck("Upper")?.z).toBeCloseTo(8.74, 2);
    expect(deck("Shelter")?.z).toBeCloseTo(8.74 + 8 * FT, 2);
    expect(storstad.depth).toBe(deck("Shelter")?.z);
    expect(storstad.draught).toBeCloseTo(25.5 * FT, 2);
    // Her shelter deck stands about 3.4 m over her laden waterline.
    expect(storstad.depth - storstad.draught).toBeGreaterThan(3);
  });

  it("displaces about 14,500 t at 7.77 m, a collier's full lines, GM 0.9 m", () => {
    const now = upright();
    expect(
      Math.abs(now.tonnes - storstad.displacementT) / storstad.displacementT
    ).toBeLessThan(0.01);
    expect(storstad.displacementT).toBeGreaterThan(14000);
    expect(storstad.displacementT).toBeLessThan(15000);
    expect(now.cb).toBeGreaterThan(0.74);
    expect(now.cb).toBeLessThan(0.8);
    expect(now.km - storstad.kg).toBeCloseTo(0.9, 1);
    expect(Math.abs(now.lcb - storstad.lcg)).toBeLessThan(0.2);
  });

  it("floats level and dry unharmed", () => {
    const tr = simulate(storstad, [], { endT: 600 });
    const last = tr.frames[tr.frames.length - 1];
    expect(Math.abs(-last.bodies[0].z - storstad.draught)).toBeLessThan(0.1);
    expect(Math.abs(last.trimDeg)).toBeLessThan(0.2);
    expect(Math.abs(last.listDeg)).toBeLessThan(0.2);
    expect(last.waterAboardT).toBe(0);
    expect(tr.outcome).toBe("floated");
  });

  it("has eight compartments, the collision bulkhead 24 ft behind the stem", () => {
    const comps = storstad.compartments;
    expect(comps).toHaveLength(8);
    expect(comps[0].fromX).toBeCloseTo(storstad.stations[0].x, 1);
    for (let i = 1; i < comps.length; i += 1)
      expect(comps[i].fromX).toBeCloseTo(comps[i - 1].toX, 6);
    // At her waterline the stem is on the forward perpendicular.
    expect(storstad.lbp / 2 - STORSTAD_BH[1]).toBeCloseTo(7.3, 1);
    expect(comps[comps.length - 1].kind).toBe("peak");
  });

  it("has her houses on the shelter deck and one funnel", () => {
    expect(storstad.superstructure).toHaveLength(3);
    for (const b of storstad.superstructure)
      expect(b.topZ).toBeGreaterThan(storstad.depth);
    expect(storstad.funnels).toHaveLength(1);
  });
});

describe("the Storstad's blow into the Empress (R7)", () => {
  it("is the Empress's rammer as the inquiry found her", () => {
    const r = empress.rammer!;
    expect(r.kind).toBe("storstad");
    expect(r.hitX).toBe(EMPRESS_BH[5]);
    expect(r.side).toBe("starboard");
    expect(r.angleDeg).toBe(79);
    expect(r.speedKn).toBe(10);
    expect(r.approachS).toBe(30);
    expect(r.path).toBe("straight");
  });

  it("pins her bow's tip, crush and approach to the ram model's (±1%)", () => {
    const { damage } = realBlow();
    const r = empress.rammer!;
    expect(damage.holed).toBe(true);
    expect(r.bowXM).toBeCloseTo(bowOf(storstad).stemX, 1);
    expect(Math.abs(r.crushM! / damage.reachM - 1)).toBeLessThan(0.01);
    expect(Math.abs(r.approachM! / damage.approachM - 1)).toBeLessThan(0.01);
  });

  it("holes her 20–50 m² under the water (checked, not fitted)", () => {
    const { damage } = realBlow();
    expect(damage.hole.underwaterM2).toBeGreaterThanOrEqual(20);
    expect(damage.hole.underwaterM2).toBeLessThanOrEqual(50);
  });
});

describe("the Storstad's crushed bow (R8)", () => {
  it("floats in the Empress's water, down by the head a little", () => {
    // Her own data in the Empress's river (not `specFor("storstad",
    // "empress")`, whose rammer is the swapped Empress), crushed as far as
    // her bow went into the Empress's side. `story` as in the game, where
    // she always plays in the Empress's story (it lets her settle).
    const base: ShipSpec = {
      ...storstad,
      story: "empress",
      waterDensity: empress.waterDensity,
      seaDepthM: empress.seaDepthM,
      seabed: empress.seabed,
    };
    const crushM = empress.rammer!.crushM!;
    expect(crushM).toBeGreaterThan(0);
    const openings = crushOpenings(base, crushM);
    expect(openings.length).toBeGreaterThan(0);
    for (const o of openings) expect(o.compartmentId).toBe("fore-peak");
    const spec = { ...base, realNight: openings, rammer: undefined };
    const tr = simulate(spec, spec.realNight);
    expect(tr.outcome).toBe("floated");
    const last = tr.frames[tr.frames.length - 1];
    expect(last.trimDeg).toBeGreaterThan(0.05);
    expect(last.trimDeg).toBeLessThan(1);
    expect(Math.abs(last.listDeg)).toBeLessThan(1);
    expect(last.waterAboardT).toBeLessThan(500);
    expect(tr.events.some((e) => e.kind === "floating-steady")).toBe(true);
  });
});
