import {
  createTurns,
  GIANT,
  giantAt,
  isTap,
  onToyTap,
  toyTapped,
  TURNS,
  type Turn,
} from "../taps";

describe("tapping a toy", () => {
  it("never does the same thing twice running, and does all of them", () => {
    const deal = createTurns();
    let last: Turn | null = null;
    for (let round = 0; round < 60; round += 1) {
      const seen = new Set<Turn>();
      for (let i = 0; i < TURNS; i += 1) {
        const turn = deal("octopus");
        expect(turn).not.toBe(last);
        last = turn;
        seen.add(turn);
      }
      expect(seen.size).toBe(TURNS);
    }
  });

  it("is a short press that hardly moves: a drag is the camera's", () => {
    expect(isTap(4, 120)).toBe(true);
    expect(isTap(40, 120)).toBe(false);
    expect(isTap(2, 900)).toBe(false);
  });

  it("tells whoever listens, until they stop", () => {
    const heard: string[] = [];
    const stop = onToyTap((kind, turn) => heard.push(`${kind}${turn}`));
    toyTapped("duck", 1);
    stop();
    toyTapped("duck", 2);
    expect(heard).toEqual(["duck1"]);
  });
});

describe("the giant duck", () => {
  it("comes up, drifts from ahead to astern, and goes under to come round", () => {
    expect(giantAt(-1)).toBeNull();
    const mid = giantAt(GIANT.lapS / 2)!;
    expect(mid.sinkM).toBe(0);
    expect(giantAt(10)!.x).toBeGreaterThan(mid.x);
    // It jumps back to the start only while it is out of sight.
    let was = giantAt(0)!;
    for (let u = 0.1; u < GIANT.lapS * 2; u += 0.1) {
      const now = giantAt(u)!;
      if (Math.abs(now.x - was.x) > 5) expect(now.sinkM).toBeGreaterThan(30);
      was = now;
    }
  });
});
