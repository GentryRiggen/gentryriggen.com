import {
  FELICITY_TIMES,
  FELICITY_TOW,
  felicity,
} from "@/lib/shipwreck/ships/felicity";
import { TRIUMPH_TIMES, triumph } from "@/lib/shipwreck/ships/triumph";
import type { BodyPose } from "@/lib/shipwreck/sim/track";
import {
  LINE_POINTS,
  TOW_TIMES,
  TUG_LEAD,
  TUG_NEW,
  TUG_PORT,
  TUG_STARBOARD,
  TUG_STERN,
  catenary,
  createTowState,
  sagFor,
  towStateInto,
  towTimesFor,
  type TowHull,
} from "../towMotion";
import { towHullOf } from "../Tugs";

const T = TRIUMPH_TIMES;
const hull: TowHull = towHullOf(triumph);
const her: BodyPose = {
  part: "whole",
  x: 1000,
  y: -800,
  z: -triumph.draught,
  roll: 0,
  pitch: 0,
  yaw: -0.98,
};

const at = (t: number) => towStateInto(t, her, hull, createTowState());
const shown = (t: number) => at(t).tugs.map((g) => g.shown);
const lowest = (line: Float32Array) => {
  let y = Infinity;
  for (let i = 0; i < LINE_POINTS; i += 1) y = Math.min(y, line[i * 3 + 1]);
  return y;
};

describe("the tugs and the tow (the Carnival Triumph, spec R9)", () => {
  it("has no tugs before they come, two then, five in the harbour", () => {
    expect(shown(T.tugsArrive - 200).filter(Boolean)).toHaveLength(0);
    const towing = shown(T.towStarts + 200);
    expect(towing[TUG_LEAD]).toBe(true);
    expect(towing[TUG_STERN]).toBe(true);
    expect(towing[TUG_NEW]).toBe(false);
    expect(towing[TUG_PORT]).toBe(false);
    // Into Mobile: the new tug on the bow, the stern tug, two at her sides.
    const harbour = shown(T.approach + 200);
    expect(harbour[TUG_LEAD]).toBe(false);
    expect(
      [TUG_STERN, TUG_NEW, TUG_PORT, TUG_STARBOARD].map((i) => harbour[i])
    ).toEqual([true, true, true, true]);
  });

  it("pulls the lead line taut, ahead of her bow", () => {
    const s = at(T.towStarts + 200);
    expect(s.lineShown[0]).toBe(true);
    expect(s.lineTension[0]).toBe(1);
    // The lead tug is far ahead of her: forward along her heading.
    const lead = s.tugs[TUG_LEAD];
    const dx = lead.x - her.x;
    const dy = -lead.z - her.y;
    const along = Math.cos(her.yaw) * dx + Math.sin(her.yaw) * dy;
    expect(along).toBeGreaterThan(hull.bowX + 200);
    // The stern line steers: never as taut.
    expect(s.lineTension[1]).toBeLessThan(0.6);
  });

  it("snaps: two whipping halves that drop to the sea and are hauled in", () => {
    const before = at(T.lineSnaps - 1);
    expect(before.lineShown[3]).toBe(false);
    const after = at(T.lineSnaps + 1);
    expect(after.lineShown[0]).toBe(true);
    expect(after.lineShown[3]).toBe(true);
    expect(after.lineTension[0]).toBe(0);
    // A few seconds on, the loose ends float on the water.
    const later = at(T.lineSnaps + 10);
    expect(lowest(later.lines[0])).toBeLessThan(0.5);
    expect(lowest(later.lines[3])).toBeLessThan(0.5);
    expect(lowest(later.lines[0])).toBeGreaterThan(-0.5);
    const gone = at(TOW_TIMES.halvesGone + 1);
    expect(gone.lineShown[0]).toBe(false);
    expect(gone.lineShown[3]).toBe(false);
    // The new tug takes her bow.
    expect(at(T.newTug + 60).lineShown[2]).toBe(true);
  });

  it("drops the starboard tug back before she lies at the pier", () => {
    const s = at(T.docked + 30);
    const tug = s.tugs[TUG_STARBOARD];
    const dx = tug.x - her.x;
    const dy = -tug.z - her.y;
    const along = Math.cos(her.yaw) * dx + Math.sin(her.yaw) * dy;
    expect(along).toBeLessThan(hull.sternX);
    expect(s.tugs[TUG_STARBOARD].pushing).toBe(false);
    expect(s.tugs[TUG_PORT].pushing).toBe(true);
  });

  it("never sinks a line more than half a metre", () => {
    const line = new Float32Array(LINE_POINTS * 3);
    catenary(line, [0, 3, 0], [200, 3, 0], 80, 0, 0);
    expect(lowest(line)).toBe(-0.5);
    for (let t = T.towStarts; t < T.docked + 60; t += 37) {
      const s = at(t);
      for (let i = 0; i < s.lines.length; i += 1)
        if (s.lineShown[i])
          expect(lowest(s.lines[i])).toBeGreaterThanOrEqual(-0.5);
    }
  });

  it("sags deep when slack and little when taut", () => {
    const a: [number, number, number] = [0, 3, 0];
    const b: [number, number, number] = [240, 10, 0];
    expect(sagFor(0, a, b)).toBeGreaterThan(sagFor(1, a, b) * 5);
    expect(sagFor(1, a, b)).toBeGreaterThan(0);
  });

  it("writes into its state (nothing new per frame)", () => {
    const s = createTowState();
    const line = s.lines[0];
    expect(towStateInto(T.towStarts + 100, her, hull, s)).toBe(s);
    expect(s.lines[0]).toBe(line);
  });
});

describe("the Felicity Ace's tugs and tow (her R9)", () => {
  const hers = towHullOf(felicity);
  const pose: BodyPose = { ...her, z: -felicity.draught, yaw: -2.4 };
  const tow = (t: number, calm = false) =>
    towStateInto(t, pose, hers, createTowState(), towTimesFor(felicity, calm));
  /** A tug's place from her: along her heading, and to port. */
  const from = (tug: { x: number; z: number }) => {
    const dx = tug.x - pose.x;
    const dy = -tug.z - pose.y;
    return {
      along: Math.cos(pose.yaw) * dx + Math.sin(pose.yaw) * dy,
      port: -Math.sin(pose.yaw) * dx + Math.cos(pose.yaw) * dy,
    };
  };

  it("keeps the Carnival Triumph's tow for her story", () => {
    expect(towTimesFor(triumph)).toBe(TOW_TIMES);
  });

  it("has two tugs off her starboard side while they cool her", () => {
    expect(tow(FELICITY_TOW.arriveFrom - 5).tugs.some((g) => g.shown)).toBe(
      false
    );
    const s = tow((FELICITY_TOW.arriveBy + FELICITY_TOW.coolingTo) / 2);
    expect(s.tugs.filter((g) => g.shown)).toHaveLength(2);
    expect(s.lineShown.some(Boolean)).toBe(false);
    for (const id of [TUG_LEAD, TUG_STERN]) {
      const p = from(s.tugs[id]);
      expect(p.port).toBeLessThan(-hers.half);
      expect(Math.abs(p.along)).toBeLessThan(felicity.loa / 2);
    }
  });

  it("tows her on one long line from her bow", () => {
    const s = tow(FELICITY_TIMES.day14);
    expect(s.tugs.filter((g) => g.shown)).toHaveLength(2);
    expect(s.lineShown).toEqual([true, false, false, false]);
    expect(s.lineTension[0]).toBe(1);
    expect(from(s.tugs[TUG_LEAD]).along).toBeGreaterThan(hers.bowX + 200);
  });

  it("lets the line go as she goes over, but not in calm seas", () => {
    const t = FELICITY_TOW.letGo + 10;
    expect(tow(t).lineTension[0]).toBe(0);
    expect(tow(FELICITY_TOW.letGo + 60).lineShown[0]).toBe(false);
    expect(tow(t, true).lineTension[0]).toBe(1);
    for (const g of tow(t).tugs) {
      expect(Number.isFinite(g.x + g.z + g.yaw)).toBe(true);
    }
  });
});
