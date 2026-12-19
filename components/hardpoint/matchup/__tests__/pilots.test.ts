import { loadSeen } from "../../cinema/deal";
import {
  CUT_AT,
  EVERYDAY_WAYS,
  PILOT_WAYS,
  type PilotWay,
  pickPilotWay,
  pilotCuesOf,
  rememberPilotWay,
  seenAfter,
  STRIKE_AT,
} from "../pilots";

describe("how the pilots are shown at the showdown (0.80.4)", () => {
  it("never repeats an everyday way until all have come", () => {
    let seen: readonly PilotWay[] = [];
    const shown = new Set<string>();
    for (let seed = 0; seed < EVERYDAY_WAYS.length; seed++) {
      const way = pickPilotWay({ isBoss: false, seed: seed * 7 + 3 }, seen);
      expect(seen).not.toContain(way);
      shown.add(way);
      seen = seenAfter(seen, way);
    }
    expect(shown.size).toBe(EVERYDAY_WAYS.length);
  });

  it("goes round again once all have come, never twice running", () => {
    let seen: readonly PilotWay[] = [];
    let last: PilotWay | null = null;
    for (let seed = 0; seed < 40; seed++) {
      const way = pickPilotWay({ isBoss: false, seed: seed * 13 + 1 }, seen);
      expect(way).not.toBe(last);
      last = way;
      seen = seenAfter(seen, way);
    }
  });

  it("only a Warlord brings the storm, with the hard cut between", () => {
    for (let seed = 0; seed < 20; seed++) {
      expect(pickPilotWay({ isBoss: false, seed }, [])).not.toBe("storm");
    }
    expect(pickPilotWay({ isBoss: true, seed: 3 }, [])).toBe("storm");
    expect(pickPilotWay({ isBoss: true, seed: 3 }, ["dark", "storm"])).toBe(
      "cut"
    );
    // An everyday fight in between: the storm again.
    const after = seenAfter(seenAfter([], "storm"), "sweep");
    expect(pickPilotWay({ isBoss: true, seed: 3 }, after)).toBe("storm");
  });

  it("drops a remembered walk or drift (0.80.0)", () => {
    window.localStorage.setItem(
      "hardpoint:pilotWays",
      JSON.stringify(["walk", "drift", "dark"])
    );
    expect(loadSeen("hardpoint:pilotWays", PILOT_WAYS)).toEqual(["dark"]);
    rememberPilotWay("smoke");
    expect(
      JSON.parse(window.localStorage.getItem("hardpoint:pilotWays") ?? "")
    ).toEqual(["dark", "smoke"]);
  });

  it("the hard cut and the strike land on a sound", () => {
    expect(pilotCuesOf("cut")).toEqual([
      { at: CUT_AT, sound: "stomp", weight: 3 },
    ]);
    expect(pilotCuesOf("storm")).toEqual([{ at: STRIKE_AT, sound: "boom" }]);
    expect(pilotCuesOf("dark")).toEqual([]);
  });
});
