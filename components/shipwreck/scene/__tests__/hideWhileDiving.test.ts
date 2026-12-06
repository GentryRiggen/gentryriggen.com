import { titanic } from "@/lib/shipwreck/ships/titanic";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { BodyPose, SimTrack } from "@/lib/shipwreck/sim/track";
import { buildDive, leadIn, LEAD_IN_S } from "../diveCamera";
import { SURFACE_SHOWS, shownWhileDiving } from "../HideWhileDiving";

/**
 * What NightScene hides while diving (spec R20): the sky always, the sea
 * only once its surface is out of sight. Real dives built from hand-made
 * last frames: the Titanic on a 40 m shelf (the shallow case, as the
 * Concordia's) and on her own 3,800 m floor.
 */

function restingOn(spec: ShipSpec): SimTrack {
  const pose: BodyPose = {
    part: "whole",
    x: 0,
    y: 0,
    z: -spec.seaDepthM,
    pitch: 0,
    roll: 0,
    yaw: 0,
  };
  return {
    frames: [
      {
        t: 9000,
        realT: 9000,
        bodies: [pose],
        water: [],
        waterAboardT: 0,
        trimDeg: 0,
        listDeg: 0,
        power: 0,
        groundedParts: [],
      },
    ],
    events: [],
    outcome: "sank",
    sankAtT: 0,
    brokeAtT: null,
    breakX: null,
    endT: 9000,
  };
}

describe("HideWhileDiving", () => {
  it("draws everything outside a dive", () => {
    expect(shownWhileDiving(null, false)).toBe(true);
    expect(shownWhileDiving(null, true)).toBe(true);
  });

  it("shows the sea at the start of a shallow lead-in, never the sky", () => {
    const shelf = { ...titanic, seaDepthM: 40 };
    const built = buildDive(restingOn(shelf), shelf, []);
    const dive = built.runtime;
    // The way down starts just under the surface, well within sight of it.
    expect(dive.depthM).toBeLessThan(dive.water.visibilityM * SURFACE_SHOWS);
    expect(shownWhileDiving(dive, true)).toBe(true);
    expect(shownWhileDiving(dive, false)).toBe(false);
  });

  it("hides the sea once the surface is out of sight", () => {
    const shelf = { ...titanic, seaDepthM: 40 };
    const built = buildDive(restingOn(shelf), shelf, []);
    const vis = built.runtime.water.visibilityM;
    const deep = { ...built.runtime, depthM: vis * SURFACE_SHOWS + 0.1 };
    expect(shownWhileDiving(deep, true)).toBe(false);
  });

  it("hides the sea and the sky all the way down to the Titanic", () => {
    const built = buildDive(restingOn(titanic), titanic, []);
    const dive = built.runtime;
    expect(shownWhileDiving(dive, true)).toBe(false);
    leadIn(built.arrival, LEAD_IN_S, dive.sub);
    expect(shownWhileDiving({ ...dive, depthM: -dive.sub.z }, true)).toBe(
      false
    );
    expect(shownWhileDiving(dive, false)).toBe(false);
  });
});
