import {
  addTally,
  nextTier,
  parseService,
  servicePoints,
  serviceTier,
  tierName,
} from "../records";

describe("service records (0.77.0)", () => {
  it("earns a tier at 10, 30, 75 and 150 points", () => {
    expect([0, 9, 10, 29, 30, 74, 75, 149, 150, 999].map(serviceTier)).toEqual([
      0, 0, 1, 1, 2, 2, 3, 3, 4, 4,
    ]);
    expect([0, 1, 2, 3, 4, 5].map(tierName)).toEqual([
      null,
      "Blooded",
      "Seasoned",
      "Veteran",
      "Decorated",
      null,
    ]);
    expect(servicePoints({ p: 7, k: 4 })).toBe(11);
    expect(servicePoints(undefined)).toBe(0);
  });

  it("says what the next tier needs, and nothing at the top", () => {
    expect(nextTier(0)).toEqual({ tier: 1, name: "Blooded", at: 10, toGo: 10 });
    expect(nextTier(31)).toEqual({
      tier: 3,
      name: "Veteran",
      at: 75,
      toGo: 44,
    });
    expect(nextTier(150)).toBeNull();
  });

  it("adds a battle and names only the cards whose tier rose", () => {
    const { service, chevrons } = addTally(
      { lancer: { p: 6, k: 2 }, scan: { p: 29, k: 0 } },
      {
        cards: {
          lancer: { p: 1, k: 1 },
          brawler: { p: 2, k: 0 },
          scan: { p: 2, k: 0 },
        },
        kills: 1,
        walker: 0,
      }
    );
    expect(service).toEqual({
      lancer: { p: 7, k: 3 },
      brawler: { p: 2, k: 0 },
      scan: { p: 31, k: 0 },
    });
    expect(chevrons).toEqual([
      { card: "lancer", tier: 1 },
      { card: "scan", tier: 2 },
    ]);
  });

  it("reads stored records defensively", () => {
    expect(
      parseService({
        lancer: { p: 3.9, k: 2 },
        notACard: { p: 5, k: 5 },
        scan: { p: -3, k: "x" },
        brawler: null,
        toString: { p: 1, k: 1 },
        wraith: { p: 1e12, k: 0 },
      })
    ).toEqual({ lancer: { p: 3, k: 2 }, wraith: { p: 1e6, k: 0 } });
    expect(parseService("junk")).toEqual({});
    expect(parseService([1, 2])).toEqual({});
  });
});
