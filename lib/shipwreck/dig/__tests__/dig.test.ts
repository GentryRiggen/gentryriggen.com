import {
  digFinds,
  digVisit,
  FIELD,
  FINDS_A_HOLD,
  FOUND_M,
  HOLD_M,
  HOLDS_A_VISIT,
  isDecoy,
  isDigSite,
  SAME_FIELD_M,
  signalAt,
  warmthAt,
  type DigVisit,
} from "../dig";
import {
  createEarth,
  dugShare,
  heightAt,
  rayToEarth,
  scoop,
  settleEarth,
} from "../earth";
import {
  BURIED_M,
  FROM_YEAR,
  landAt,
  TO_YEAR,
  STOPS_S,
  STRIKE_S,
  TREE_FOOT,
  whenTale,
  yearsAt,
  YEARS_S,
  YEARS_WORDS,
} from "../years";
import { ARABIA_STEM_X } from "@/lib/shipwreck/ships/arabia";

/** The Arabia's dig, the pure part (README, "The dig"). */
const SEEDS = Array.from({ length: 40 }, (_, i) => (i + 0.5) / 40);
const findsIn = (v: DigVisit) => v.holds.flatMap((h) => h.finds);

describe("a visit to the dig", () => {
  it("is only for the Arabia in her own story", () => {
    expect(isDigSite("arabia", "arabia")).toBe(true);
    expect(isDigSite("arabia", "titanic")).toBe(false);
    expect(isDigSite("titanic", "arabia")).toBe(false);
  });

  it("hides eight different finds, inside the mud, each time", () => {
    for (const seed of SEEDS) {
      const v = digVisit(seed);
      expect(v.holds).toHaveLength(HOLDS_A_VISIT);
      const finds = findsIn(v);
      expect(new Set(finds).size).toBe(FINDS_A_HOLD * HOLDS_A_VISIT);
      expect(Math.abs(v.spot.x)).toBeLessThanOrEqual(FIELD.x);
      expect(v.spot.z).toBeLessThanOrEqual(FIELD.zNear);
      expect(v.spot.z).toBeGreaterThanOrEqual(FIELD.zFar);
      for (const hold of v.holds)
        for (const t of hold.things) {
          expect(
            t.id === "empty" || isDecoy(t.id) || hold.finds.includes(t.id)
          ).toBe(true);
          if (t.hide !== "mud") continue;
          expect(Math.abs(t.x)).toBeLessThanOrEqual(HOLD_M.x);
          expect(Math.abs(t.z)).toBeLessThanOrEqual(HOLD_M.z);
        }
    }
  });

  it("shows all twelve in two visits, the missing ones first", () => {
    for (const seed of SEEDS) {
      const first = digVisit(seed);
      const second = digVisit(1 - seed, findsIn(first), first);
      const all = new Set([...findsIn(first), ...findsIn(second)]);
      expect(all.size).toBe(digFinds().length);
    }
  });

  it("is somewhere else in the field next time", () => {
    let last = digVisit(0.1);
    for (const seed of SEEDS) {
      const v = digVisit(seed, [], last);
      expect(
        Math.hypot(v.spot.x - last.spot.x, v.spot.z - last.spot.z)
      ).toBeGreaterThanOrEqual(SAME_FIELD_M);
      last = v;
    }
  });

  it("beeps louder the nearer we come", () => {
    for (let d = 1; d < 60; d += 1)
      expect(signalAt(d)).toBeLessThanOrEqual(signalAt(d - 1));
    expect(warmthAt(FOUND_M)).toBe("found");
    expect(warmthAt(60)).toBe("cold");
  });
});

describe("earth that can be dug", () => {
  const make = () =>
    createEarth({
      halfX: 5,
      halfZ: 5,
      step: 0.5,
      top: () => 0,
      floor: () => -2,
    });

  it("comes away in bites, never below its floor", () => {
    const e = make();
    expect(scoop(e, 0, 0, 2, 1)).toBeGreaterThan(0);
    const once = heightAt(e, 0, 0);
    expect(once).toBeLessThan(-0.5);
    for (let i = 0; i < 20; i += 1) scoop(e, 0, 0, 2, 1);
    expect(heightAt(e, 0, 0)).toBeCloseTo(-2);
    expect(scoop(e, 0, 0, 0.6, 1)).toBe(0);
    expect(heightAt(e, 4.5, 4.5)).toBe(0);
  });

  it("counts what is dug, and can be cleared", () => {
    const e = make();
    expect(dugShare(e, () => true)).toBe(0);
    settleEarth(e, 1);
    expect(dugShare(e, () => true)).toBe(1);
  });

  it("meets a finger's ray where the ground is", () => {
    const e = make();
    const hit = rayToEarth(e, [1, 6, 1], [0, -1, 0], 20)!;
    expect(hit[1]).toBeCloseTo(0, 1);
    expect(rayToEarth(e, [1, 6, 1], [0, 1, 0], 20)).toBeNull();
  });
});

describe("the tree catches her", () => {
  it("hides under the water, pointing at her as she comes", () => {
    const now = yearsAt(1);
    expect(now.tip[1]).toBeLessThan(now.water);
    expect(TREE_FOOT[1]).toBeLessThan(now.tip[1]);
    expect(now.shipX + ARABIA_STEM_X).toBeLessThan(now.tip[0]);
    expect(now.fill).toBe(0);
  });

  it("meets her bow, stops her, and only then does she fill and sink", () => {
    const hit = yearsAt(STRIKE_S);
    // Her stem rakes: at the tree's own height it is a little further aft.
    expect(hit.shipX + ARABIA_STEM_X - hit.tip[0]).toBeGreaterThan(-0.5);
    expect(hit.shipX + ARABIA_STEM_X - hit.tip[0]).toBeLessThan(3);
    const held = yearsAt(STOPS_S);
    expect(held.shipX).toBe(0);
    // Up through her deck.
    expect(
      yearsAt(STOPS_S + 1).tip[1] - yearsAt(STOPS_S + 1).shipY
    ).toBeCloseTo(5.5);
    expect(hit.shipY).toBe(yearsAt(0).shipY);
    expect(yearsAt(11.6).fill).toBe(1);
    expect(yearsAt(11.6).shipY).toBeLessThan(hit.shipY - 3);
  });

  it("sinks in the mud before the river takes her top decks", () => {
    let went = 0;
    while (yearsAt(went).worn === 0) went += 0.05;
    const morning = yearsAt(went);
    expect(morning.year).toBe(FROM_YEAR);
    // The river is over her roof (10 m up), and under her pilothouse's.
    expect(morning.water - morning.shipY).toBeGreaterThan(9.5);
    expect(morning.water - morning.shipY).toBeLessThan(12);
  });
});

describe("the river moves away", () => {
  it("ends on a farm in 1987 with her deep under it and no river near", () => {
    const end = yearsAt(YEARS_S);
    expect(end.year).toBe(TO_YEAR);
    expect(end.shipY).toBeCloseTo(-BURIED_M);
    expect(end.near).toBeLessThan(-250);
    expect(end.corn).toBe(1);
    expect(landAt(end, 0)).toBeCloseTo(0);
  });

  it("only ever goes forward", () => {
    for (let t = 0.5; t <= YEARS_S; t += 0.5) {
      const [a, b] = [yearsAt(t - 0.5), yearsAt(t)];
      expect(b.year).toBeGreaterThanOrEqual(a.year);
      expect(b.shipY).toBeLessThanOrEqual(a.shipY);
      expect(b.near).toBeLessThanOrEqual(a.near);
    }
    for (let i = 1; i < YEARS_WORDS.length; i += 1)
      expect(YEARS_WORDS[i].t - YEARS_WORDS[i - 1].t).toBeGreaterThan(2);
  });

  it("shows open water while it wanders off", () => {
    const now = yearsAt(whenTale(12.5));
    let wet = 0;
    for (let z = 0; z > -420; z -= 2) if (landAt(now, z) < now.water) wet += 2;
    expect(wet).toBeGreaterThan(20);
  });
});
