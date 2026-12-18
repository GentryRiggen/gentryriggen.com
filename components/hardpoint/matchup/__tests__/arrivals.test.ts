import {
  ARRIVALS,
  type PaintedId,
  cuesOf,
  forceEntries,
  pickArrivals,
} from "../arrivals";
import { nextSeen } from "../../cinema/deal";

const match = { theirs: "quiet", yours: "brass", isBoss: false } as const;

describe("how the Walkers turn up", () => {
  it("never brings both in the same way", () => {
    let seen: readonly PaintedId[] = [];
    for (let i = 1; i < 400; i++) {
      const { theirs, yours } = pickArrivals(
        { ...match, isBoss: i % 4 === 0, seed: i * 7919 },
        seen
      );
      expect(theirs).not.toBe(yours);
      seen = nextSeen(ARRIVALS, nextSeen(ARRIVALS, seen, theirs), yours);
    }
  });

  it("shows them all within a handful of fights", () => {
    let seen: readonly PaintedId[] = [];
    const shown = new Set<PaintedId>();
    for (let i = 1; i <= 4; i++) {
      const { theirs, yours } = pickArrivals(
        { ...match, seed: i * 7919 },
        seen
      );
      shown.add(theirs).add(yours);
      seen = nextSeen(ARRIVALS, nextSeen(ARRIVALS, seen, theirs), yours);
    }
    expect(shown.size).toBe(ARRIVALS.length);
  });

  it("brings a Warlord in hard, never out of the haze or a scan", () => {
    for (let seed = 0; seed < 200; seed++)
      expect(["slam", "stride", "ignite"]).toContain(
        pickArrivals({ ...match, isBoss: true, seed }, []).theirs
      );
  });

  it("deals a faction its own way in on every other fight", () => {
    const first = (theirs: typeof match.theirs | "overwatch") =>
      pickArrivals({ ...match, theirs, seed: 2 }, []).theirs;
    expect(first("quiet")).toBe("haze");
    expect(first("overwatch")).toBe("scan");
  });

  it("can be forced, for the browser tests", () => {
    forceEntries({ theirs: "scan", yours: "slam" });
    expect(pickArrivals({ ...match, seed: 1 }, [])).toEqual({
      theirs: "scan",
      yours: "slam",
    });
    forceEntries(null);
  });

  it("lights every one up at its wake, and The Quiet without a sound", () => {
    for (const id of ARRIVALS) {
      const cues = cuesOf(id, 1.84);
      for (const cue of cues) expect(cue.at).toBeGreaterThanOrEqual(0);
      expect(cues.some((cue) => cue.sound === "powerUp")).toBe(id !== "haze");
    }
    expect(cuesOf("haze", 1.84).map((cue) => cue.sound)).toEqual(["fade"]);
  });
});
