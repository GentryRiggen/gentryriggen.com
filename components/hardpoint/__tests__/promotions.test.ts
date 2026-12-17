import { RANK } from "@/lib/hardpoint/ranked/ranks";
import { PROMOTION_WAYS, piecesOf, promotionWay } from "../ranked/promotions";

describe("promotions", () => {
  it("gives every rank its own way, and the Warlord the crown", () => {
    const ways = Array.from({ length: RANK.warlord }, (_, i) =>
      promotionWay(i + 1)
    );
    expect(new Set(ways).size).toBe(RANK.warlord);
    expect(ways[ways.length - 1]).toBe("crown");
  });

  it("puts a badge together from the same pieces every time", () => {
    for (const way of PROMOTION_WAYS) expect(piecesOf(way)).toBe(piecesOf(way));
    expect(piecesOf("shards")).toHaveLength(9);
  });
});
