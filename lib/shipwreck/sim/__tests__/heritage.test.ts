import {
  HERITAGE_BH,
  HERITAGE_DECKS,
  HERITAGE_HIT_X,
  HERITAGE_HOLE_M2,
  SHIP_IDS,
  SHIPS,
  getShip,
  heritage,
} from "../../ships";
import {
  AGROUND_ROLL_S,
  DOOR_AJAR_M2,
  HERITAGE_AGROUND_MIN_DEG,
  HERITAGE_REST_DEG,
  HERITAGE_SIDE_TOP_Z,
  HOLD_S,
  HOUSE_FWD_X,
} from "../../ships/heritage";
import { specFor, type ShipSpec } from "../../ships";
import { buildHull, hullSlice } from "../geometry";
import {
  R_CHT,
  R_MX,
  R_MZ,
  R_SIZE,
  R_VOL,
  integrateSlice,
} from "../hydrostatics";
import { simulate, whatIfOpenings, whatIfRealIds } from "../run";
import type { SimFrame, SimTrack } from "../track";

/**
 * The American Heritage's data and her afternoon (spec R1–R5): a sims-lane
 * test (jest.sims.js).
 *
 * Her afternoon: the Atlantic Asphalt's hole (pinned by the wharf, her
 * bow stopped at the riverboat's centreline) opens crew rooms 3 under her
 * main deck, her port main-deck room over it and deck 2's house over
 * that. Crew rooms 3 fill at once and sink her 0.5 m; through the passage
 * doors under her main deck, ajar, the engine room aft and crew rooms 2
 * forward fill slowly (with the doors shut she floats, upright, her main
 * deck clear). At about 10 minutes her main deck's edge is in the river,
 * and the river pours into her port main-deck room through the hole. She
 * lists to port from about 15 minutes (physics), her port bilge meets the
 * 7.6 m floor at 17.8 minutes at about 21°, physics still rolling her on,
 * and the rest aground (a rule for the rest only) takes her on to her side
 * at the pace physics rolls her with the floor lowered: past 60° at 21.0
 * minutes (the record: on her side by 12:50, 22 minutes), at rest at 85°
 * on her port side, her starboard side out of the river.
 *
 * | Shown minute       | 5   | 10  | 15  | 16  | 17  | 18  | 20  | 22  | 23  |
 * | ------------------ | --- | --- | --- | --- | --- | --- | --- | --- | --- |
 * | List (° port)      | 0   | 0   | 1   | 4   | 11  | 24  | 48  | 73  | 85  |
 * | Draught (m)        | 3.1 | 3.6 | 3.9 | 4.1 | 4.1 | –   | –   | –   | –   |
 */

const DEG = Math.PI / 180;

function upright(spec: ShipSpec, draught: number) {
  const hull = buildHull(spec);
  const slice = hullSlice(hull, hull.xMin, hull.xMax);
  const out = new Float64Array(R_SIZE);
  integrateSlice(slice, 0, 0, 1, -draught, out);
  const v = out[R_VOL];
  return {
    tonnes: (v * (spec.waterDensity ?? 1025)) / 1000,
    km: (out[R_MZ] + out[R_CHT]) / v,
    lcb: out[R_MX] / v,
  };
}

const at = (tr: SimTrack, min: number) =>
  tr.frames.find((f) => f.t >= min * 60)!;
const lastOf = (tr: SimTrack) => tr.frames[tr.frames.length - 1];
/** The first shown minute she is listed past `deg` to port, or null. */
function pastPort(tr: SimTrack, deg: number): number | null {
  const f = tr.frames.find((g) => g.listDeg <= -deg);
  return f ? f.t / 60 : null;
}
/** How high her starboard main-deck edge stands over the river (m). */
function starboardEdgeOverWater(f: SimFrame): number {
  const b = f.bodies[0];
  return (
    b.z +
    (heritage.beam / 2) * Math.sin(-b.roll) +
    heritage.depth * Math.cos(b.roll)
  );
}

const realAfternoon = simulate(heritage, heritage.realNight);

/** Her afternoon with the floor lowered to 40 m: physics alone. */
const deepFloor: ShipSpec = {
  ...heritage,
  seaDepthM: 40,
  seabed: { ...heritage.seabed!, profile: [[0, 40]] },
};
const deepAfternoon = simulate(deepFloor, deepFloor.realNight, {
  endT: 1800,
});

describe("the American Heritage's data", () => {
  it("is in the registry, right after the giant cruise ships", () => {
    expect(getShip("heritage")).toBe(heritage);
    expect(SHIPS.heritage).toBe(heritage);
    // The three giant cruise ships sit together, and the riverboat (with
    // the tanker that hit her) follows them.
    const giants = SHIP_IDS.indexOf("icon");
    expect(SHIP_IDS.slice(giants, giants + 5)).toEqual([
      "icon",
      "legend",
      "wonder",
      "heritage",
      "asphalt",
    ]);
    expect(heritage.cause).toBe("collision");
    expect(heritage.clockStartS).toBe(12 * 3600 + 28 * 60); // 12:28 PM
    expect(heritage.seaDepthM).toBe(7.6);
    expect(heritage.waterDensity).toBe(1000);
    expect(heritage.serviceSpeedKn).toBe(12);
    expect(heritage.moored).toEqual({ side: "starboard", wharf: "thalia" });
  });

  it("has her length and breadth, a hull from her transom to her stem", () => {
    expect(heritage.lbp).toBe(86);
    expect(heritage.loa).toBe(90);
    expect(heritage.beam).toBe(16);
    expect(heritage.depth).toBe(3.6);
    expect(heritage.draught).toBe(2.3);
    const st = heritage.stations;
    for (let i = 1; i < st.length; i += 1)
      expect(st[i].x).toBeGreaterThan(st[i - 1].x);
    expect(st[0].x).toBeCloseTo(-43, 6);
    // The spoon bow's head 1.5 m forward of the forward perpendicular.
    expect(st[st.length - 1].x).toBeCloseTo(44.5, 6);
  });

  it("stands to deck 2 over her main deck's house, to the main deck forward", () => {
    expect(HERITAGE_SIDE_TOP_Z(0)).toBe(6.5);
    expect(HERITAGE_SIDE_TOP_Z(HOUSE_FWD_X + 1)).toBe(3.6);
    [15.2, 12.3, 9.4, 6.5, 3.6].forEach((z, k) =>
      expect(HERITAGE_DECKS[k].z).toBeCloseTo(z, 6)
    );
  });

  it("displaces her weight at 2.3 m in fresh water, stiff (GM over 4 m)", () => {
    const now = upright(heritage, heritage.draught);
    expect(
      Math.abs(now.tonnes - heritage.displacementT) / heritage.displacementT
    ).toBeLessThan(0.01);
    const gm = now.km - heritage.kg;
    expect(gm).toBeGreaterThan(4);
    expect(gm).toBeLessThan(5.5);
    expect(Math.abs(now.lcb - heritage.lcg)).toBeLessThan(0.2);
    // KG inside her weight estimate's range (header).
    expect(heritage.kg).toBeGreaterThanOrEqual(5.4);
    expect(heritage.kg).toBeLessThanOrEqual(6.4);
  });

  it("floats level and dry unharmed", () => {
    const tr = simulate(heritage, [], { endT: 600 });
    const last = lastOf(tr);
    expect(Math.abs(-last.bodies[0].z - heritage.draught)).toBeLessThan(0.1);
    expect(Math.abs(last.trimDeg)).toBeLessThan(0.2);
    expect(Math.abs(last.listDeg)).toBeLessThan(0.2);
    expect(last.waterAboardT).toBe(0);
    expect(tr.outcome).toBe("floated");
  });

  it("has seven bulkheads to her main deck, eight spaces", () => {
    expect(Object.keys(HERITAGE_BH)).toHaveLength(7);
    const cs = heritage.compartments;
    expect(cs).toHaveLength(8);
    expect(cs[0].fromX).toBeCloseTo(heritage.stations[0].x, 6);
    for (let i = 1; i < cs.length; i += 1)
      expect(cs[i].fromX).toBeCloseTo(cs[i - 1].toX, 6);
    for (const c of cs) {
      expect(c.aftBulkheadTopZ).toBe(3.6);
      // Her main deck's rooms over every space but the fore peak.
      expect(c.tweenDeck !== undefined).toBe(c.kind !== "peak");
    }
    // The collision bulkhead 6 m aft of the forward perpendicular.
    expect(HERITAGE_BH[1]).toBe(37);
  });

  it("has the tanker's hole on her port side at 55% from her bow", () => {
    expect(HERITAGE_HIT_X).toBeCloseTo(43 - 0.55 * 86, 1);
    let total = 0;
    let overMain = 0;
    for (const o of heritage.realNight) {
      expect(o.side).toBe("port");
      expect(Math.abs(o.x - HERITAGE_HIT_X)).toBeLessThan(12);
      // Crew rooms 3 under her main deck and the room over them; deck 2's
      // house over that (the tanker's stem stands 8.6 m over her keel).
      expect(["crew3", "deck2"]).toContain(o.compartmentId);
      if (o.compartmentId === "deck2") expect(o.zLow).toBeCloseTo(6.5, 6);
      total += o.areaM2;
      if (o.zLow >= heritage.depth - 1e-9) overMain += o.areaM2;
    }
    expect(total).toBeCloseTo(HERITAGE_HOLE_M2, 0);
    // The stem's crush over her low freeboard opens her main deck's rooms.
    expect(overMain).toBeGreaterThan(0.3 * total);
  });

  it("opens the hole as the tanker falls off, her bow in for 40 s first", () => {
    const first = heritage.realNight.filter((o) => (o.t ?? 0) === 0);
    const later = heritage.realNight.filter((o) => (o.t ?? 0) > 0);
    expect(later.every((o) => o.t === HOLD_S)).toBe(true);
    expect(HOLD_S).toBe(40);
    const sum = (l: typeof first) => l.reduce((a, o) => a + o.areaM2, 0);
    expect(sum(first) / HERITAGE_HOLE_M2).toBeCloseTo(0.15, 2);
    expect(heritage.rammer?.holdS).toBe(HOLD_S);
  });

  it("gives her whole real hole as the What if of crew rooms 3", () => {
    // Deck 2's tear is in a house over her hull, not a What-if spot: it
    // comes with the compartment under it.
    expect(whatIfRealIds(heritage)).toEqual(["crew3"]);
    expect(whatIfOpenings(heritage, ["crew3"])).toEqual(heritage.realNight);
  });

  it("has her passage doors ajar, from crew rooms 3 aft and forward", () => {
    const doors = heritage.doors ?? [];
    expect(doors.map((d) => [d.aftId, d.fwdId, d.x])).toEqual([
      ["engine", "crew3", HERITAGE_BH[5]],
      ["crew3", "crew2", HERITAGE_BH[4]],
    ]);
    for (const d of doors) {
      expect(d.kind).toBe("door");
      expect(d.areaM2).toBe(DOOR_AJAR_M2);
      // Ajar: well under a door's full opening.
      expect(d.areaM2).toBeLessThan(0.5);
    }
  });

  it("is held at the wharf by her lines (a one-point drift path)", () => {
    expect(heritage.headway?.path).toEqual([[0, 0, 0, 0]]);
  });

  it("rests on her port side only once she is on the floor and listed", () => {
    const a = heritage.aground!;
    expect(a.restDeg).toBe(HERITAGE_REST_DEG);
    expect(a.restDeg).toBeLessThan(-70);
    expect(a.minListDeg).toBe(HERITAGE_AGROUND_MIN_DEG);
    expect(a.paceFromStart).toBe(true);
    // Only while physics is still rolling her on (C1: no scripted capsize).
    expect(a.onlyWhileHeeling).toBe(true);
    // Sunk (a What-if), she keeps the pose she lands in.
    expect(heritage.wreck?.minListDeg).toBeGreaterThan(180);
  });
});

describe("the American Heritage's afternoon (R5)", () => {
  it("settles level first, and her main deck goes under before she lists", () => {
    for (const min of [2, 5, 10]) {
      expect(Math.abs(at(realAfternoon, min).listDeg)).toBeLessThan(1);
    }
    // The holed space sinks her about 0.5 m at once.
    expect(-at(realAfternoon, 2).bodies[0].z).toBeGreaterThan(2.6);
    expect(-at(realAfternoon, 2).bodies[0].z).toBeLessThan(heritage.depth);
    const firstList = realAfternoon.frames.find((f) => f.listDeg < -2)!;
    expect(-firstList.bodies[0].z).toBeGreaterThan(heritage.depth);
  });

  it("lists to port, never to starboard", () => {
    for (const f of realAfternoon.frames) expect(f.listDeg).toBeLessThan(1);
    expect(at(realAfternoon, 18).listDeg).toBeLessThan(-15);
  });

  it("is past 60° at 17–28 shown minutes (22, the record)", () => {
    const t = pastPort(realAfternoon, 60);
    expect(t).not.toBeNull();
    expect(t!).toBeGreaterThanOrEqual(17);
    expect(t!).toBeLessThanOrEqual(28);
  });

  it("touches the floor before the rest aground takes her, listed by physics", () => {
    const kinds = realAfternoon.events.map((e) => e.kind);
    expect(kinds).toContain("aground");
    const lands = realAfternoon.events.find((e) =>
      ["stern-lands", "bow-lands"].includes(e.kind)
    )!;
    const aground = realAfternoon.events.find((e) => e.kind === "aground")!;
    expect(aground.t).toBeGreaterThanOrEqual(lands.t);
    const atLanding = realAfternoon.frames.find((f) => f.t >= lands.t)!;
    expect(atLanding.listDeg).toBeLessThan(-HERITAGE_AGROUND_MIN_DEG);
  });

  it("comes to rest on her port side, 70–100°, part of her out of the river", () => {
    expect(realAfternoon.outcome).toBe("aground");
    const last = lastOf(realAfternoon);
    expect(last.listDeg).toBeLessThanOrEqual(-70);
    expect(last.listDeg).toBeGreaterThanOrEqual(-100);
    expect(starboardEdgeOverWater(last)).toBeGreaterThan(3);
    for (const f of realAfternoon.frames)
      expect(Number.isFinite(f.bodies[0].z)).toBe(true);
  });

  it("floats, low but upright, with her doors shut: the rule leaves her be", () => {
    const tr = simulate(heritage, heritage.realNight, {
      doorsClosed: true,
      endT: 2400,
    });
    expect(tr.outcome).toBe("floated");
    const last = lastOf(tr);
    expect(Math.abs(last.listDeg)).toBeLessThan(1);
    expect(-last.bodies[0].z).toBeLessThan(heritage.depth);
    expect(tr.events.some((e) => e.kind === "aground")).toBe(false);
  });

  it("is not rolled over by the rule unharmed (the tanker misses her)", () => {
    const tr = simulate(heritage, [], { endT: 1200 });
    expect(tr.outcome).toBe("floated");
    expect(tr.events.some((e) => e.kind === "aground")).toBe(false);
    expect(Math.abs(lastOf(tr).listDeg)).toBeLessThan(0.2);
  });

  it("leaves a ship physics holds where the floor leaves her (the gate)", () => {
    // The Icon of the Seas at the wharf sits on the floor listed about 11°
    // to port. With the rule's least list lowered under that, the gate
    // alone keeps her there (her own weight, water and buoyancy bring her
    // back); without the gate the rule would roll her on to her side.
    const base = specFor("icon", "heritage");
    const { onlyWhileHeeling, ...ungated } = base.aground!;
    expect(onlyWhileHeeling).toBe(true);
    const low = { ...ungated, minListDeg: 5 };
    const gated: ShipSpec = { ...base, aground: { ...low, onlyWhileHeeling } };
    const tr = simulate(gated, gated.realNight, { endT: 1800 });
    expect(tr.events.some((e) => e.kind === "aground")).toBe(false);
    expect(lastOf(tr).listDeg).toBeGreaterThan(-20);
    expect(lastOf(tr).listDeg).toBeLessThan(-5);
    const free: ShipSpec = { ...base, aground: low };
    const ruled = simulate(free, free.realNight, { endT: 1800 });
    expect(ruled.events.some((e) => e.kind === "aground")).toBe(true);
    expect(lastOf(ruled).listDeg).toBeLessThan(-70);
  });

  it("is rolled over by physics alone with the floor lowered, at the rule's pace", () => {
    expect(deepAfternoon.frames.some((f) => f.groundedParts.length)).toBe(
      false
    );
    const t60 = pastPort(deepAfternoon, 60);
    expect(t60).not.toBeNull();
    // Physics alone passes 60° within a minute of the real run.
    expect(Math.abs(t60! - pastPort(realAfternoon, 60)!)).toBeLessThan(1);
    // Physics takes her from about where she lands to 85° in about the
    // rule's time.
    const tLand = pastPort(deepAfternoon, 21.5)!;
    const t85 = pastPort(deepAfternoon, 85)!;
    const rollS = (t85 - tLand) * 60;
    expect(Math.abs(rollS - AGROUND_ROLL_S) / AGROUND_ROLL_S).toBeLessThan(0.2);
    expect(-HERITAGE_REST_DEG * DEG).toBeCloseTo(85 * DEG, 6);
  });
});
