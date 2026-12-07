import { normandie } from "../../ships";
import {
  FIRE_WATER,
  simulate,
  whatIfOpenings,
  whatIfRealIds,
  whatIfSpots,
} from "../run";
import { firstPortList, listAt, maxList } from "./normandieHelpers";

/**
 * The Normandie's What if (spec R17): the water (a little, the real
 * amount, a lot) and Yourkevitch's sea cocks. Physics decides each; the
 * tests pin outcomes, not times (a sims-lane test: jest.sims.js).
 */

const run = (opts: Parameters<typeof simulate>[2]) =>
  simulate(normandie, whatIfOpenings(normandie, []), opts);

describe("the Normandie's What if", () => {
  it("has no spots: her What if is the water and the sea cocks", () => {
    expect(whatIfSpots(normandie)).toEqual([]);
    expect(whatIfRealIds(normandie)).toEqual([]);
    expect(whatIfOpenings(normandie, [])).toEqual(normandie.realNight);
    expect(FIRE_WATER).toEqual({ little: 0.25, real: 1, lot: 1.5 });
  });

  const real = run({});

  it("a little water: she stays up (under 5°) and ends floated", () => {
    const tr = run({ fireWater: "little" });
    expect(maxList(tr)).toBeLessThan(5);
    expect(tr.outcome).toBe("floated");
  });

  it("the real water with her sea cocks open: upright on the mud", () => {
    const tr = run({ seaCocks: true });
    expect(maxList(tr)).toBeLessThan(10);
    expect(tr.outcome).toBe("aground");
    const last = tr.frames[tr.frames.length - 1];
    expect(last.groundedParts.length).toBeGreaterThan(0);
    expect(Math.abs(last.listDeg)).toBeLessThan(10);
  });

  it("a lot of water: she goes over sooner than the real run", () => {
    const tr = run({ fireWater: "lot" });
    const lot = firstPortList(tr, 45);
    const realT = firstPortList(real, 45);
    expect(lot).not.toBeNull();
    expect(realT).not.toBeNull();
    expect(lot!).toBeLessThan(realT!);
    expect(tr.outcome).toBe("aground");
    expect(listAt(tr, tr.endT)).toBeLessThanOrEqual(-70);
  });

  // Both controls together (plan Review Focus 3): each plays to an end
  // the words cover, its frames finite. With the sea cocks open she sits
  // down on the mud upright whatever the water (a lot leans her about 13°
  // before she settles, then she comes back to about 5°).
  it.each([
    ["little", 5],
    ["lot", 15],
  ] as const)(
    "%s water with her sea cocks open: upright on the mud",
    (fireWater, most) => {
      const tr = run({ fireWater, seaCocks: true });
      for (const f of tr.frames)
        for (const b of f.bodies)
          for (const v of [b.z, b.roll, b.pitch])
            expect(Number.isFinite(v)).toBe(true);
      expect(tr.outcome).toBe("aground");
      expect(maxList(tr)).toBeLessThan(most);
      const last = tr.frames[tr.frames.length - 1];
      expect(last.groundedParts.length).toBeGreaterThan(0);
      expect(Math.abs(last.listDeg)).toBeLessThan(10);
    },
    120_000
  );
});
