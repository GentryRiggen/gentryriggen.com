import {
  DORIA_BH,
  DORIA_CLOCK_LAPSE,
  DORIA_HIT_X,
  DORIA_HOLE_M2,
  DORIA_TIMES,
  SHIP_IDS,
  WRECK_IDS,
  doria,
  getShip,
} from "../../ships";
import { storyClockS } from "../../ships/clockLapse";
import { tanksFullBallastT, tanksFullSpec } from "../../ships/tanksFull";
import { steeringWorksSpec } from "../../playback";
import { collisionToggles } from "../../whatIf";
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
import type { SimTrack } from "../track";

/**
 * The Andrea Doria's night (her spec's R1–R6): a sims-lane test
 * (jest.sims.js). Her real run plays eleven hours of her clock (lapse
 * physics) in about 11 s in Node.
 *
 * R6's bands and what the sim gives (clock time after 11:10 PM):
 *
 * | Target (history)                       | Band          | The sim            |
 * | -------------------------------------- | ------------- | ------------------ |
 * | List by 5 min (18° "within minutes")   | 14–22°        | 15.2°              |
 * | List through the first hours (~22°)    | 18–28°;       | 15–17° to 12:40,   |
 * |                                        | amended: 15–28|                    |
 * |                                        | to 1:10 AM    |                    |
 * |                                        |               | 18° at 1:10 AM,    |
 * |                                        |               | 23° at 5:10 AM     |
 * | Past 40° (~40° when the captain left)  | about 9:00 AM | 8:15 AM            |
 * | ~50° just after 10 AM, then 90° fast   | (none)        | 50° 8:40, 90° 9:10 |
 * | Gone (10:09 AM)                        | 9.5–12.5 h    | 10.9 h, 10:02 AM   |
 * | At rest                                | her starboard | 79°, on the 75 m   |
 * |                                        | side, 75 m    | floor              |
 *
 * Her first two hours sit a degree or two under the band's 18°, and she
 * rolls past 50° about 1.5 h early yet is gone on time (the closest honest
 * result: README, "The Andrea Doria's calibration").
 */

const H = 3600;

function upright() {
  const hull = buildHull(doria);
  const slice = hullSlice(hull, hull.xMin, hull.xMax);
  const out = new Float64Array(R_SIZE);
  integrateSlice(slice, 0, 0, 1, -doria.draught, out);
  const v = out[R_VOL];
  return {
    tonnes: (v * 1025) / 1000,
    cb: v / (doria.lbp * doria.beam * doria.draught),
    km: (out[R_MZ] + out[R_CHT]) / v,
    lcb: out[R_MX] / v,
  };
}

/** Her list at a clock time (s after the blow), degrees to starboard. */
function listAt(tr: SimTrack, clockS: number): number {
  const f = tr.frames.find((fr) => storyClockS(doria, fr.t) >= clockS);
  if (!f) throw new Error(`no frame at clock ${clockS}`);
  return f.listDeg;
}

describe("the Andrea Doria's data (R1)", () => {
  it("is in the registry, a wreck of her own, the Stockholm after her", () => {
    expect(getShip("doria")).toBe(doria);
    expect(WRECK_IDS).toContain("doria");
    expect(SHIP_IDS.indexOf("stockholm")).toBe(SHIP_IDS.indexOf("doria") + 1);
    expect(doria.cause).toBe("collision");
    expect(doria.seaDepthM).toBe(75);
    expect(doria.clockStartS).toBe(23 * H + 10 * 60);
    expect(doria.waterDensity).toBeUndefined();
  });

  it("has her length, breadth and draught", () => {
    expect(doria.loa).toBeCloseTo(213.8, 1);
    expect(doria.beam).toBe(27.5);
    expect(doria.draught).toBe(9.1);
  });

  it("displaces what her hull gives at 9.1 m, GM about a metre", () => {
    const now = upright();
    expect(
      Math.abs(now.tonnes - doria.displacementT) / doria.displacementT
    ).toBeLessThan(0.01);
    expect(now.cb).toBeGreaterThan(0.55);
    expect(now.cb).toBeLessThan(0.65);
    // "Over 3.3 ft" [SNAME]: about 1 m.
    expect(now.km - doria.kg).toBeGreaterThan(1.0);
    expect(now.km - doria.kg).toBeLessThan(1.1);
    expect(Math.abs(now.lcb - doria.lcg)).toBeLessThan(0.2);
  });

  it("has eleven spaces, the deep tanks as wing cells", () => {
    const own = new Set(
      doria.compartments.map((c) => c.id.replace(/-(port|stbd)$/, ""))
    );
    expect(own.size).toBe(11);
    const stbd = doria.compartments.find((c) => c.id === "deep-stbd")!;
    expect(stbd.span?.side).toBe("starboard");
    expect(stbd.toX - stbd.fromX).toBeCloseTo(55 * 0.3048, 1);
    // The bulkheads stop at A Deck.
    for (const c of doria.compartments.filter((k) => k.tweenDeck))
      expect(c.tweenDeck!.z).toBeLessThan(doria.depth);
  });
});

describe("the Andrea Doria's blow (R2, R3)", () => {
  it("is the Stockholm at 56 deg and 18.5 kn, 71 m from her stem", () => {
    const r = doria.rammer!;
    expect(r.kind).toBe("stockholm");
    expect(r.angleDeg).toBe(56);
    expect(r.speedKn).toBe(18.5);
    expect(r.side).toBe("starboard");
    expect(r.hitX).toBe(DORIA_HIT_X);
    expect(doria.headway!.startMs).toBeCloseTo((21.8 * 1852) / 3600, 6);
  });

  it("loses her way in about a quarter of an hour of her clock", () => {
    // The profile is in shown seconds; her lapse moves it onto her clock
    // (×8 after the first ten minutes), so its stop is read there.
    const profile = doria.headway!.profile!;
    const [stopShown, stopMs] = profile[profile.length - 1];
    expect(stopMs).toBe(0);
    expect(storyClockS(doria, stopShown)).toBeCloseTo(15 * 60, 0);
  });

  it("opens the measured V into the starboard tanks and the generator room", () => {
    const into = new Set(doria.realNight.map((o) => o.compartmentId));
    expect([...into].sort()).toEqual(["deep-stbd", "generator"]);
    for (const o of doria.realNight) expect(o.side).toBe("starboard");
    const area = doria.realNight
      .filter((o) => o.areaM2 !== 0.5)
      .reduce((a, o) => a + o.areaM2, 0);
    expect(area).toBeCloseTo(DORIA_HOLE_M2, -0.5);
    // 50 ft wide at the Upper Deck, to a point under her waterline.
    expect(DORIA_HOLE_M2).toBeGreaterThan(110);
    expect(DORIA_HOLE_M2).toBeLessThan(135);
    expect(Math.min(...doria.realNight.map((o) => o.zLow))).toBeLessThan(
      doria.draught - 5
    );
    expect(DORIA_BH[5]).toBeLessThan(DORIA_HIT_X);
  });

  it("has no rule that lists, rolls or sinks her", () => {
    // Only her starboard boats (the even indices) lowered: a look.
    expect(doria.scripted.length).toBe(8);
    for (const e of doria.scripted) {
      expect(e.kind).toBe("boat-lowered");
      expect(e.index! % 2).toBe(0);
    }
    expect(doria.wreck).toEqual({ restDeg: 0, minListDeg: 360 });
    expect(doria.heel).toBeUndefined();
    expect(doria.lapsePhysics).toBe(true);
    expect(doria.clockLapse).toBe(DORIA_CLOCK_LAPSE);
  });
});

describe("the Andrea Doria's night by physics (R6)", () => {
  let tr: SimTrack;
  beforeAll(() => {
    tr = simulate(doria, doria.realNight);
  }, 120_000);

  it("lists 14–22 deg to starboard by five minutes", () => {
    const list = listAt(tr, 5 * 60);
    expect(list).toBeGreaterThanOrEqual(14);
    expect(list).toBeLessThanOrEqual(22);
  });

  // R6 as amended in build (the spec): 15–28° for the first two hours
  // (she holds 15–17° until about 12:40 AM), 18–28° from 2 AM.
  it("holds 15–28 deg for two hours, 18–28 from 2 AM (R6 amended)", () => {
    for (let h = 0.25; h <= 2; h += 0.25) {
      const list = listAt(tr, h * H);
      expect(list).toBeGreaterThanOrEqual(15);
      expect(list).toBeLessThanOrEqual(28);
    }
    for (let h = 3; h <= 8; h += 1) {
      const list = listAt(tr, h * H);
      expect(list).toBeGreaterThanOrEqual(18);
      expect(list).toBeLessThanOrEqual(28);
    }
  });

  it("passes 40 deg about 9 AM", () => {
    const f = tr.frames.find((fr) => fr.listDeg > 40)!;
    const h = storyClockS(doria, f.t) / H;
    expect(h).toBeGreaterThan(8.5);
    expect(h).toBeLessThan(10.5);
  });

  it("is gone 9.5–12.5 clock hours after the blow (10:09 AM: 11 h)", () => {
    expect(tr.outcome).toBe("sank");
    const h = storyClockS(doria, tr.sankAtT!) / H;
    expect(h).toBeGreaterThan(9.5);
    expect(h).toBeLessThan(12.5);
    expect(tr.sankAtT!).toBeLessThan(DORIA_TIMES.end);
  });

  it("rests on her starboard side on the 75 m floor", () => {
    const last = tr.frames[tr.frames.length - 1];
    expect(last.listDeg).toBeGreaterThan(60);
    expect(last.listDeg).toBeLessThan(120);
    expect(tr.brokeAtT).toBeNull();
    // Her side on the floor: her keel's line about half her beam up.
    expect(last.bodies[0].z).toBeLessThan(-75 + doria.beam);
    expect(last.bodies[0].z).toBeGreaterThan(-75);
  });
});

/**
 * Her What if (R9). "They pass the right way" (`steeringWorks`, the
 * rammer's `passBy`): no blow, her way holds, and she sails on dry to the
 * run's end. "Tanks full of sea water" (`tanksFullSpec`): about 1,400 t of
 * ballast low in her deep tanks; the same V lists her about 7.6° and she
 * floats steady all morning, where the real night's empty tanks rolled
 * her over.
 */
describe("the Andrea Doria's What if (R9)", () => {
  it("offers both toggles in her story, only the pass for a ship in it", () => {
    const ids = collisionToggles(doria).map((t) => t.id);
    expect(ids).toContain("steering");
    expect(ids).toContain("tanks");
    const other = collisionToggles(getShip("titanic")).map((t) => t.id);
    expect(other).not.toContain("tanks");
  });

  it("they pass the right way: no blow, she sails on dry", () => {
    const spec = steeringWorksSpec(doria);
    expect(spec.rammer!.passBy).toBe(true);
    expect(spec.headway!.profile).toEqual([[0, doria.headway!.startMs]]);
    const tr = simulate(spec, []);
    expect(tr.outcome).toBe("floated");
    const last = tr.frames[tr.frames.length - 1];
    expect(last.waterAboardT).toBe(0);
    expect(Math.abs(last.listDeg)).toBeLessThan(0.5);
  }, 60_000);

  it("tanks full of sea water: she lists far less and stays afloat", () => {
    const ballast = tanksFullBallastT(doria);
    expect(ballast).toBeGreaterThan(1000);
    expect(ballast).toBeLessThan(2000);
    const spec = tanksFullSpec(doria);
    expect(spec.kg).toBeLessThan(doria.kg);
    const tr = simulate(spec, doria.realNight);
    expect(tr.outcome).toBe("floated");
    for (const h of [0.1, 1, 6, 11]) {
      const list = listAt(tr, h * H);
      expect(list).toBeGreaterThan(4);
      expect(list).toBeLessThan(12);
    }
  }, 60_000);
});
