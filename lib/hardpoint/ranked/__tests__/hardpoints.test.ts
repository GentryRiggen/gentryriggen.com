import { FACTION_IDS } from "../../battle/factions";
import { CALLSIGNS } from "../../duel/callsigns";
import {
  HARDPOINTS,
  hardpointAt,
  hardpointState,
  heldCount,
  reasonFor,
  takingRank,
} from "../hardpoints";
import { RANK, RANKS, TOP_RANK, rankedAt } from "../ranks";

describe("the hardpoints", () => {
  it("are one per rank, each its own place", () => {
    expect(HARDPOINTS).toHaveLength(RANKS.length);
    expect(new Set(HARDPOINTS.map((h) => h.id)).size).toBe(RANKS.length);
    expect(new Set(HARDPOINTS.map((h) => h.name)).size).toBe(RANKS.length);
  });

  it("start on the farm and end at the Compact Hall", () => {
    expect(hardpointAt(RANK.recruit).id).toBe("farm");
    expect(hardpointAt(TOP_RANK).id).toBe("hall");
    expect(hardpointAt(99).id).toBe("hall");
  });

  it("fit a path node and a 375px line", () => {
    for (const h of HARDPOINTS) {
      expect(h.name.length).toBeLessThanOrEqual(18);
      for (const faction of FACTION_IDS) {
        const reason = h.reasons[faction];
        expect(reason.length).toBeGreaterThan(10);
        expect(reason.length).toBeLessThanOrEqual(64);
        expect(reason).toMatch(/\.$/);
        expect(reason).not.toMatch(/!/);
      }
    }
  });

  it("never share a name with a player's callsign", () => {
    const words = new Set(CALLSIGNS.map((c) => c.toLowerCase()));
    for (const h of HARDPOINTS) {
      for (const word of h.name.toLowerCase().split(" ")) {
        expect(words.has(word)).toBe(false);
      }
    }
  });

  it("give each faction its own reason past the farm", () => {
    for (const h of HARDPOINTS.slice(1)) {
      expect(new Set(FACTION_IDS.map((f) => h.reasons[f])).size).toBe(
        FACTION_IDS.length
      );
    }
    expect(reasonFor(RANK.private, "quiet")).toBe(HARDPOINTS[1].reasons.quiet);
  });
});

describe("what a ladder holds", () => {
  it("holds every hardpoint up to its rank and takes the next", () => {
    const ladder = rankedAt(RANK.sergeant);
    expect(hardpointState(RANK.recruit, ladder)).toBe("held");
    expect(hardpointState(RANK.sergeant, ladder)).toBe("held");
    expect(hardpointState(RANK.lieutenant, ladder)).toBe("taking");
    expect(hardpointState(RANK.captain, ladder)).toBe("ahead");
    expect(heldCount(ladder)).toBe(4);
    expect(takingRank(ladder)).toBe(RANK.lieutenant);
  });

  it("remembers ground given up since (a season's end)", () => {
    const ladder = { rank: RANK.private, bestRank: RANK.captain };
    expect(hardpointState(RANK.corporal, ladder)).toBe("taking");
    expect(hardpointState(RANK.sergeant, ladder)).toBe("lost");
    expect(hardpointState(RANK.captain, ladder)).toBe("lost");
    expect(hardpointState(RANK.major, ladder)).toBe("ahead");
  });

  it("holds all of them at Warlord, with nothing left to take", () => {
    const ladder = rankedAt(TOP_RANK);
    expect(heldCount(ladder)).toBe(HARDPOINTS.length);
    expect(takingRank(ladder)).toBeNull();
    expect(hardpointState(TOP_RANK, ladder)).toBe("held");
  });

  it("starts a new ladder on the farm, taking the well", () => {
    const ladder = rankedAt(RANK.recruit);
    expect(heldCount(ladder)).toBe(1);
    expect(hardpointAt(takingRank(ladder) ?? 0).id).toBe("well");
  });
});
