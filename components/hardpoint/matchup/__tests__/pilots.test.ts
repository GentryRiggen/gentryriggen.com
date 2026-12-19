import { PILOT_WAYS, pickPilotWay } from "../pilots";

describe("how the pilots come to the showdown (0.77.0)", () => {
  it("never repeats one until all have come", () => {
    let seen: (typeof PILOT_WAYS)[number][] = [];
    const shown = new Set<string>();
    for (let seed = 0; seed < PILOT_WAYS.length; seed++) {
      const way = pickPilotWay({ isBoss: false, seed: seed * 7 + 3 }, seen);
      expect(seen).not.toContain(way);
      shown.add(way);
      seen = [...seen, way];
    }
    expect(shown.size).toBe(PILOT_WAYS.length);
  });

  it("a Warlord walks out to meet you when it can", () => {
    expect(pickPilotWay({ isBoss: true, seed: 2 }, [])).toBe("walk");
  });
});
