import { LEXINGTON_TIMES as T } from "@/lib/shipwreck/ships/lexington";
import { ROPES, ropeAt } from "../coralMoments";

describe("the lines down her sides at abandon ship (coralMoments)", () => {
  const r = { x: 0, side: 1 as 1 | -1, shown: 0 };

  it("go over the side after abandon ship, most to starboard by the destroyers", () => {
    let starboard = 0;
    for (let i = 0; i < ROPES; i += 1) {
      expect(ropeAt(i, T.abandon, T.abandon - 1, r).shown).toBe(0);
      expect(ropeAt(i, T.abandon, T.abandon + 120, r).shown).toBe(1);
      expect(Math.abs(r.x)).toBeLessThan(130);
      if (r.side === -1) starboard += 1;
    }
    expect(starboard).toBeGreaterThan(ROPES / 2);
  });

  it("are gone once her captain is off and the boats have left", () => {
    for (let i = 0; i < ROPES; i += 1)
      expect(ropeAt(i, T.abandon, T.captainOff + 100, r).shown).toBe(0);
  });
});
