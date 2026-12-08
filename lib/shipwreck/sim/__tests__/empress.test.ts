import {
  EMPRESS_BH,
  EMPRESS_DECKS,
  EMPRESS_HIT_X,
  EMPRESS_HOLE_M2,
  SHIP_IDS,
  SHIPS,
  empress,
  getShip,
} from "../../ships";
import type { ShipSpec } from "../../ships";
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
 * The Empress of Ireland's data and her night (spec R1–R5): a sims-lane
 * test (jest.sims.js).
 *
 * Her night, all physics (no rule sinks or rolls her; she keeps the pose
 * she lands in): the Storstad's hole floods both boiler rooms' starboard
 * bunkers and the rooms behind them, which are over three-quarters full
 * by 2 minutes. The bunker water lists her to starboard at once (about
 * 10° at 1 minute, 14–16° from 2 to 6), which puts her open starboard
 * doors and scuttles above the main deck in the river: that water lies in
 * the starboard rooms of her main deck. The lights go out at 5.6 minutes,
 * when the water through the open No. 6 main-deck door, down the engine
 * casing, stands 4 m deep in the engine room (the sim's dynamo rule; the
 * accounts' "five or six minutes"). The forward scuttles take her down
 * by the head; her bow reaches the 40 m floor at 10.5 minutes, she rolls
 * over to starboard past 45° at 11.7 and is gone at 12.3, at rest on her
 * starboard side at about 67° (the wreck's 65°).
 *
 * | Shown minute        | 1   | 2   | 4   | 6   | 8   | 10  | 11  | 12  |
 * | ------------------- | --- | --- | --- | --- | --- | --- | --- | --- |
 * | List (° starboard)  | 10  | 14  | 16  | 15  | 13  | 10  | 16  | 71  |
 * | Trim (° by the bow) | 0.6 | 0.8 | 1.0 | 1.3 | 1.9 | 6.5 | 13  | 12  |
 *
 * Where she differs from history (reported, not tuned away: every
 * calibrated value is inside its honest range, sim README "The Empress's
 * calibration"): she is gone at 12.3 minutes, inside R5's 11–17 but
 * nearer 12 than the accounts' 14; she rolls past 45° as her bow lands
 * and lies on her side only about half a minute (the accounts: on her
 * side at about 10 minutes, for a minute or two); and she goes down by
 * the head, where the accounts have her bow rising last.
 *
 * What if: with every open door shut she lasts 13.7 minutes; with every
 * scuttle shut, 22 (never past 45°); with both shut, 50.
 */

const DEG = Math.PI / 180;
const FT = 0.3048;

function upright(spec: ShipSpec, draught: number) {
  const hull = buildHull(spec);
  const slice = hullSlice(hull, hull.xMin, hull.xMax);
  const out = new Float64Array(R_SIZE);
  integrateSlice(slice, 0, 0, 1, -draught, out);
  const v = out[R_VOL];
  return {
    tonnes: (v * (spec.waterDensity ?? 1025)) / 1000,
    cb: v / (spec.lbp * spec.beam * draught),
    km: (out[R_MZ] + out[R_CHT]) / v,
    lcb: out[R_MX] / v,
  };
}

const at = (tr: SimTrack, min: number) =>
  tr.frames.find((f) => f.t >= min * 60)!;

const realNight = simulate(empress, empress.realNight);

describe("the Empress of Ireland's data", () => {
  it("is in the registry, after the Lusitania", () => {
    expect(getShip("empress")).toBe(empress);
    expect(SHIPS.empress).toBe(empress);
    expect(SHIP_IDS.indexOf("empress")).toBe(SHIP_IDS.indexOf("lusitania") + 1);
    expect(empress.cause).toBe("collision");
    expect(empress.clockStartS).toBe(1 * 3600 + 55 * 60); // 1:55 AM
    expect(empress.seaDepthM).toBe(40);
    expect(empress.waterDensity).toBe(1020);
    expect(empress.serviceSpeedKn).toBe(18);
    expect(empress.headway).toBeUndefined(); // stopped in the fog
  });

  it("has her length and breadth, a full hull aft to forward", () => {
    expect(empress.lbp).toBeCloseTo(550 * FT, 1);
    expect(empress.loa).toBeCloseTo(570 * FT, 1);
    expect(empress.beam).toBeCloseTo(65.5 * FT, 1);
    const st = empress.stations;
    expect(st.length).toBeGreaterThanOrEqual(41);
    for (let i = 1; i < st.length; i += 1)
      expect(st[i].x).toBeGreaterThan(st[i - 1].x);
    expect(st[st.length - 1].x - st[0].x).toBeCloseTo(empress.loa, 1);
  });

  it("displaces her weight at 27 ft, with GM about 1 m", () => {
    expect(empress.draught).toBeCloseTo(27 * FT, 2);
    const now = upright(empress, empress.draught);
    expect(
      Math.abs(now.tonnes - empress.displacementT) / empress.displacementT
    ).toBeLessThan(0.01);
    // An 18-knot liner's lines.
    expect(now.cb).toBeGreaterThan(0.6);
    expect(now.cb).toBeLessThan(0.7);
    // "Just over 40 in" [Inq4].
    const gm = now.km - empress.kg;
    expect(gm).toBeGreaterThan(0.95);
    expect(gm).toBeLessThan(1.1);
    expect(Math.abs(now.lcb - empress.lcg)).toBeLessThan(0.2);
  });

  it("floats level and dry unharmed", () => {
    const tr = simulate(empress, [], { endT: 600 });
    const last = tr.frames[tr.frames.length - 1];
    expect(Math.abs(-last.bodies[0].z - empress.draught)).toBeLessThan(0.1);
    expect(Math.abs(last.trimDeg)).toBeLessThan(0.2);
    expect(Math.abs(last.listDeg)).toBeLessThan(0.2);
    expect(last.waterAboardT).toBe(0);
    expect(tr.outcome).toBe("floated");
  });

  it("has ten bulkheads at the inquiry's spacing, eleven sections", () => {
    const fromBowFt = [
      34.5, 75, 124.5, 176, 263.5, 351, 420.5, 443, 483.5, 517,
    ];
    fromBowFt.forEach((ft, i) =>
      expect(EMPRESS_BH[(i + 1) as keyof typeof EMPRESS_BH]).toBeCloseTo(
        (275 - ft) * FT,
        1
      )
    );
    const main = empress.compartments.filter(
      (c) => !c.span || c.span.side === "centre"
    );
    expect(main).toHaveLength(11);
    expect(main[0].fromX).toBeCloseTo(empress.stations[0].x, 1);
    for (let i = 1; i < main.length; i += 1)
      expect(main[i].fromX).toBeCloseTo(main[i - 1].toX, 6);
    // Every bulkhead to the upper deck, 12.19 m at its lowest.
    for (const c of main.slice(1, -1))
      expect(c.aftBulkheadTopZ).toBeGreaterThanOrEqual(12.19);
    // Both boiler rooms, either side of No. 5, each with a side bunker
    // either side.
    for (const id of ["br1", "br2"]) {
      const room = empress.compartments.find((c) => c.id === id)!;
      expect(room.span?.side).toBe("centre");
      for (const side of ["port", "stbd"])
        expect(
          empress.compartments.find((c) => c.id === `${id}-${side}`)
        ).toBeDefined();
    }
  });

  it("has the Storstad's hole at No. 5, starboard, 26 ft under to 20 ft over", () => {
    const real = empress.realNight;
    expect(EMPRESS_HIT_X).toBe(EMPRESS_BH[5]);
    let under = 0;
    let total = 0;
    for (const o of real) {
      expect(o.side).toBe("starboard");
      expect(Math.abs(o.x - EMPRESS_HIT_X)).toBeLessThan(2.2);
      expect(o.compartmentId).toMatch(/^br[12](-stbd)?$/);
      total += o.areaM2;
      if (o.zHigh <= empress.draught + 1e-6) under += o.areaM2;
    }
    expect(total).toBeCloseTo(EMPRESS_HOLE_M2, 0);
    expect(EMPRESS_HOLE_M2).toBeCloseTo(4.27 * 46 * FT, 0); // 14 × 46 ft
    // The inquiry's "at least 350 sq ft" under the water.
    expect(under).toBeGreaterThan(350 * FT * FT);
    expect(under).toBeLessThan(40);
  });

  it("has the starboard doors above the main deck open, Nos. 3 to 9", () => {
    const doors = empress.doors ?? [];
    expect(doors.map((d) => d.id)).toEqual(
      [3, 4, 5, 6, 7, 8, 9].map((n) => `bh${n}-main-stbd`)
    );
    const ids = new Set(empress.compartments.map((c) => c.id));
    const main = EMPRESS_DECKS.find((d) => d.name === "Main")!.z;
    for (const d of doors) {
      expect(d.kind).toBe("door");
      expect(ids.has(d.aftId)).toBe(true);
      expect(ids.has(d.fwdId)).toBe(true);
      expect(d.y).toBeLessThan(0); // starboard
      expect(d.zLow).toBeGreaterThanOrEqual(main);
      expect(d.areaM2).toBeGreaterThan(0.5);
      expect(d.areaM2).toBeLessThan(2);
    }
    // The engine room's door at the stokehold was shut [Inq4].
    expect(doors.some((d) => d.zLow < main)).toBe(false);
  });

  it("has her main deck's rooms over every space but the peaks and boilers", () => {
    for (const c of empress.compartments) {
      const has = c.tweenDeck !== undefined;
      expect(has).toBe(
        c.kind !== "peak" && c.kind !== "stern" && c.kind !== "boiler"
      );
    }
  });

  it("has three rows of open scuttles each side, the lowest forward", () => {
    const rows = empress.portholes ?? [];
    expect(rows).toHaveLength(6);
    for (const side of ["port", "starboard"] as const) {
      const mine = rows.filter((r) => r.side === side);
      expect(mine).toHaveLength(3);
      const low = mine[0];
      expect(low.z).toBeGreaterThan(empress.draught + 1.5);
      expect(low.fromX).toBeCloseTo(EMPRESS_BH[4], 1);
      expect(low.toX).toBeCloseTo(EMPRESS_BH[1], 1);
      for (const r of mine) {
        expect(r.z).toBeGreaterThan(empress.draught + 1.5);
        expect(r.z).toBeLessThan(empress.depth);
        expect(r.openM2PerM).toBeGreaterThan(0);
      }
    }
  });

  it("opens the hole as the Storstad backs out, about five seconds on", () => {
    const first = empress.realNight.filter((o) => (o.t ?? 0) === 0);
    const later = empress.realNight.filter((o) => (o.t ?? 0) > 0);
    expect(later.every((o) => o.t === 5)).toBe(true);
    const sum = (l: typeof first) => l.reduce((a, o) => a + o.areaM2, 0);
    expect(sum(first) / EMPRESS_HOLE_M2).toBeCloseTo(0.15, 2);
  });

  it("keeps the pose she lands in (no rule rolls her)", () => {
    expect(empress.wreck?.minListDeg).toBeGreaterThan(180);
  });
});

describe("the Empress of Ireland's night (R5)", () => {
  it("floods both boiler rooms within about two minutes", () => {
    const i1 = empress.compartments.findIndex((c) => c.id === "br1");
    const i2 = empress.compartments.findIndex((c) => c.id === "br2");
    const f = at(realNight, 2);
    // The sim gives about 0.84 and 0.82 at two minutes.
    expect(f.water[i1]).toBeGreaterThan(0.8);
    expect(f.water[i2]).toBeGreaterThan(0.8);
  });

  it("lists to starboard at once, and never to port", () => {
    for (const min of [2, 4, 6]) {
      expect(at(realNight, min).listDeg).toBeGreaterThan(10);
      expect(at(realNight, min).listDeg).toBeLessThan(20);
    }
    for (const f of realNight.frames)
      if (f.t > 20) expect(f.listDeg).toBeGreaterThan(0);
  });

  it("puts the lights out at 4.5–7 minutes (the accounts' five or six)", () => {
    const out = realNight.events.find((e) => e.kind === "lights-out");
    expect(out).toBeDefined();
    expect(out!.t / 60).toBeGreaterThan(4.5);
    expect(out!.t / 60).toBeLessThan(7);
  });

  it("goes down by the head", () => {
    expect(at(realNight, 8).trimDeg).toBeGreaterThan(1);
  });

  it("passes 45° at 8–12 minutes", () => {
    const past = realNight.frames.find((f) => f.listDeg >= 45);
    expect(past).toBeDefined();
    expect(past!.t / 60).toBeGreaterThan(8);
    expect(past!.t / 60).toBeLessThan(12);
  });

  it("sinks at 11–17 minutes (about 12; history 14: see the header)", () => {
    expect(realNight.outcome).toBe("sank");
    const min = realNight.sankAtT! / 60;
    expect(min).toBeGreaterThan(11);
    expect(min).toBeLessThan(17);
  });

  it("rests on the 40 m floor on her starboard side", () => {
    const last = realNight.frames[realNight.frames.length - 1];
    expect(last.groundedParts).toContain("whole");
    const roll = last.bodies[0].roll / DEG;
    expect(roll).toBeGreaterThan(45);
    expect(roll).toBeLessThan(110);
    // Her keel's middle a few metres over the floor, as she lies over.
    expect(-last.bodies[0].z).toBeGreaterThan(empress.seaDepthM! - 10);
    expect(-last.bodies[0].z).toBeLessThan(empress.seaDepthM!);
  });

  it("lasts longer with her doors shut, far longer with her scuttles too", () => {
    const doors = simulate(empress, empress.realNight, { doorsClosed: true });
    expect(doors.sankAtT! - realNight.sankAtT!).toBeGreaterThan(0.5 * 60);
    const ports = simulate(empress, empress.realNight, {
      portholesOpen: false,
    });
    expect(ports.sankAtT! - realNight.sankAtT!).toBeGreaterThan(5 * 60);
    const both = simulate(empress, empress.realNight, {
      doorsClosed: true,
      portholesOpen: false,
    });
    expect(both.sankAtT! - realNight.sankAtT!).toBeGreaterThan(25 * 60);
  });
});
