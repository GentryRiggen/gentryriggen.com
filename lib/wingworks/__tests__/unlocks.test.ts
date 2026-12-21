import { PARTS, PART_IDS } from "../parts/catalog";
import {
  MAX_STARS,
  STARTING_KIT,
  UNLOCKS,
  newlyUnlocked,
  nextUnlock,
  starsFor,
  unlockedParts,
} from "../progress/unlocks";

describe("unlocks", () => {
  it("every part is in the kit or exactly one unlock tier", () => {
    const all = [...STARTING_KIT, ...UNLOCKS.flatMap((u) => u.parts)];
    expect(all).toHaveLength(PART_IDS.length);
    expect(new Set(all)).toEqual(new Set(PART_IDS));
  });

  it("tiers ascend", () => {
    const stars = UNLOCKS.map((u) => u.stars);
    for (let i = 0; i < stars.length; i++) {
      expect(stars[i]).toBeGreaterThanOrEqual(1);
      if (i > 0) expect(stars[i]).toBeGreaterThan(stars[i - 1]);
    }
  });

  it("0 stars is the starting kit", () => {
    expect(unlockedParts(0, [])).toEqual(new Set(STARTING_KIT));
    expect(starsFor("cockpit")).toBe(0);
  });

  it("discoveries alone open every clever part", () => {
    for (const id of PART_IDS) {
      if (PARTS[id].group === "clever")
        expect(starsFor(id)).toBeLessThanOrEqual(7);
    }
  });

  it("extra parts stay open", () => {
    expect(unlockedParts(0, ["jet"]).has("jet")).toBe(true);
    expect(unlockedParts(0, []).has("jet")).toBe(false);
  });

  it("newlyUnlocked", () => {
    expect(newlyUnlocked(1, 2)).toEqual(["balloon", "parachute"]);
    expect(newlyUnlocked(3, 3)).toEqual([]);
  });

  it("nextUnlock", () => {
    expect(MAX_STARS).toBe(25);
    expect(nextUnlock(25)).toBeNull();
    expect(nextUnlock(4)?.stars).toBe(6);
  });
});
