import { ENTRIES, type EntryId, pickEntries } from "../arrivals";
import { nextSeen } from "../../cinema/deal";

const match = { theirs: "quiet", yours: "brass", isBoss: false } as const;

describe("how the Walkers turn up", () => {
  it("never brings both in the same way", () => {
    let seen: readonly EntryId[] = [];
    for (let i = 1; i < 400; i++) {
      const { theirs, yours } = pickEntries(
        { ...match, isBoss: i % 4 === 0, seed: i * 7919 },
        seen
      );
      expect(theirs).not.toBe(yours);
      seen = nextSeen(ENTRIES, nextSeen(ENTRIES, seen, theirs), yours);
    }
  });

  it("shows them all within a handful of fights", () => {
    let seen: readonly EntryId[] = [];
    const shown = new Set<EntryId>();
    for (let i = 1; i <= 6; i++) {
      const { theirs, yours } = pickEntries({ ...match, seed: i * 7919 }, seen);
      shown.add(theirs).add(yours);
      seen = nextSeen(ENTRIES, nextSeen(ENTRIES, seen, theirs), yours);
    }
    expect(shown.size).toBe(ENTRIES.length);
  });

  it("has nobody deliver a Warlord in a box", () => {
    for (let seed = 0; seed < 200; seed++)
      expect(["crate", "crane", "rope", "lift"]).not.toContain(
        pickEntries({ ...match, isBoss: true, seed }, []).theirs
      );
  });
});
