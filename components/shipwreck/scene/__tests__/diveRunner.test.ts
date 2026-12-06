import {
  arrival,
  findsFor,
  siteFor,
  subAt,
  wreckLie,
} from "@/lib/shipwreck/dive";
import { getShip } from "@/lib/shipwreck/ships";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import {
  DIVE_MIN_FAR_M,
  LEAD_IN_S,
  buildDive,
  diveFar,
  leadIn,
  subEyes,
  subSpeed01,
} from "../diveCamera";
import { newView, viewDirection } from "../walkCamera";

/** The Titanic whole and upright on her floor: a hand-made last frame. */
function wholeOnFloor(depthM = titanic.seaDepthM): SimTrack {
  return {
    frames: [
      {
        t: 9000,
        realT: 9000,
        bodies: [
          {
            part: "whole",
            x: 0,
            y: 0,
            z: -depthM,
            pitch: 0,
            roll: 0,
            yaw: 0,
          },
        ],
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

describe("diveFar", () => {
  it("is three times the visibility, never under 120 m", () => {
    expect(diveFar(40)).toBe(DIVE_MIN_FAR_M);
    expect(diveFar(50)).toBe(150);
    expect(diveFar(Number.NaN)).toBe(DIVE_MIN_FAR_M);
    expect(diveFar(-5)).toBe(DIVE_MIN_FAR_M);
  });
});

describe("buildDive", () => {
  it("places her finds that can be shown and starts the sub at the way down's top", () => {
    const track = wholeOnFloor();
    const built = buildDive(track, titanic, ["anchors"]);
    const lie = wreckLie(track, titanic);
    const a = arrival(
      lie,
      titanic,
      siteFor("titanic", lie.depthM).water.visibilityM
    );
    const d = built.runtime;
    expect(d.site).toBe(siteFor("titanic", lie.depthM));
    // Whole: her debris-field finds have nowhere to be (left out).
    const ids = d.targets.map((t) => t.id);
    const debris = findsFor("titanic")
      .filter((f) => f.where.on === "debris")
      .map((f) => f.id);
    expect(debris.length).toBeGreaterThan(0);
    for (const id of debris) expect(ids).not.toContain(id);
    expect(ids).toContain("anchors");
    for (const t of d.targets) {
      for (const v of t.pos) expect(Number.isFinite(v)).toBe(true);
      expect(t.look).toBe(findsFor("titanic").find((f) => f.id === t.id)?.look);
    }
    expect([d.sub.x, d.sub.y, d.sub.z]).toEqual(a.from);
    expect(d.sub.yaw).toBe(a.yaw);
    expect(d.depthM).toBe(-a.from[2]);
    expect(d.arrivingS).toBe(LEAD_IN_S);
    expect([...d.found]).toEqual(["anchors"]);
    expect(d.lit).toBeNull();
    expect(d.bumps).toBe(0);
    expect(d.water.visibilityM).toBe(d.site.water.visibilityM);
    expect(built.world.pieces).toHaveLength(1);
  });

  it("leaves out a find her livery does not draw (the Olympic's dazzle has no name)", () => {
    const olympic = getShip("olympic");
    // Deep enough that all of her is under the sea (her own floor is not).
    const track = wholeOnFloor(1000);
    const ids = (livery: string | null) =>
      buildDive(track, olympic, [], livery).runtime.targets.map((t) => t.id);
    expect(ids(null)).toContain("name");
    expect(ids("white-star-1911")).toContain("name");
    expect(ids("dazzle-1918")).not.toContain("name");
    expect(ids("dazzle-1918")).toContain("anchors");
  });
});

describe("leadIn", () => {
  const a = {
    from: [10, 20, -40] as [number, number, number],
    to: [10, 20, -100] as [number, number, number],
    yaw: 1,
    pitch: -0.2,
  };

  it("sinks from the top to the arrival over 6 s, eased, looking as it arrives", () => {
    const sub = subAt([0, 0, 0], 0, 0);
    expect(leadIn(a, 0, sub)).toBe(0);
    expect(sub.z).toBe(-40);
    expect(sub.yaw).toBe(1);
    expect(sub.pitch).toBe(-0.2);
    expect(leadIn(a, LEAD_IN_S / 2, sub)).toBeCloseTo(0.5, 9);
    expect(sub.z).toBeCloseTo(-70, 9);
    // Slow at the start (eased in).
    leadIn(a, 0.3, sub);
    expect(sub.z).toBeGreaterThan(-40 - 60 * 0.05);
    expect(leadIn(a, LEAD_IN_S, sub)).toBe(1);
    expect([sub.x, sub.y, sub.z]).toEqual(a.to);
    expect(leadIn(a, 99, sub)).toBe(1);
    expect(leadIn(a, Number.NaN, sub)).toBe(1);
    expect(sub.vx + sub.vy + sub.vz).toBe(0);
  });
});

describe("subEyes", () => {
  it("turns the sub's earth position into three.js axes and keeps its look", () => {
    const sub = subAt([1, 2, -3], 0.7, 0.4);
    const v = subEyes(sub, newView());
    expect(v.pos).toEqual([1, -3, -2]);
    expect(v.yaw).toBe(0.7);
    expect(v.pitch).toBe(0.4);
    // The camera looks up with the pitch (viewDirection honours it).
    const dir = viewDirection(v, [0, 0, 0]);
    expect(dir[1]).toBeCloseTo(Math.sin(0.4), 9);
    // Earth yaw + to port is three −z.
    expect(dir[2]).toBeLessThan(0);
  });
});

describe("subSpeed01", () => {
  it("is 0 at rest, 1 at full speed and never more", () => {
    const sub = subAt([0, 0, -50], 0, 0);
    expect(subSpeed01(sub)).toBe(0);
    sub.vx = 0.5;
    expect(subSpeed01(sub)).toBeCloseTo(0.5, 9);
    sub.vx = 3;
    expect(subSpeed01(sub)).toBe(1);
  });
});
