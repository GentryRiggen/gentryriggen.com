import {
  buyableClearance,
  fieldableClearance,
  fieldedClearance,
  parAt,
  rankToBuy,
} from "../par";
import { RANK, rankedAt } from "../ranks";

describe("par", () => {
  it("runs from C1 at Recruit to C10 at Warlord", () => {
    expect(parAt(RANK.recruit)).toBe(1);
    expect(parAt(RANK.sergeant)).toBe(4);
    expect(parAt(RANK.warlord)).toBe(10);
  });

  it("buys up to par + 2 of your best rank, fields par + 2 of your rank", () => {
    const dropped = { ...rankedAt(RANK.private), bestRank: RANK.sergeant };
    expect(buyableClearance(dropped)).toBe(6);
    expect(fieldableClearance(dropped)).toBe(4);
    expect(fieldedClearance(6, dropped)).toBe(4);
    expect(fieldedClearance(2, dropped)).toBe(2);
    // The edge is gone at the top: everyone fields C10.
    expect(fieldableClearance(rankedAt(RANK.warlord))).toBe(10);
    expect(fieldableClearance(rankedAt(RANK.colonel))).toBe(10);
  });

  it("says which rank opens each Clearance", () => {
    expect(rankToBuy(2)).toBe(RANK.recruit);
    expect(rankToBuy(3)).toBe(RANK.recruit);
    expect(rankToBuy(4)).toBe(RANK.private);
    expect(rankToBuy(10)).toBe(RANK.colonel);
  });
});
