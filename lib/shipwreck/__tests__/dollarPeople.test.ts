import {
  boatPlace,
  createPerson,
  DOLLAR_PEOPLE,
  dollarPeoplePlan,
  launchLiftAt,
  LAUNCH_LIFT_M,
  MOTORBOAT,
  motorboatAt,
  peopleMoments,
  personAt,
  safeCountAt,
  type DollarPeoplePlan,
  type MotorboatState,
} from "../leaky/people";
import { specFor } from "../ships";
import { leaksPluggedSpec } from "../ships/leaksPlugged";
import { winterhaven } from "../ships/winterhaven";
import { simulate, whatIfOpenings } from "../sim/run";
import { sampleTrack, type SimTrack } from "../sim/track";
import { earthToShip } from "../walk/slope";

/**
 * The $1 Yacht's five people (her R5): everybody jumps in good time, swims
 * clear of her and ends up safe in the motorboat, whichever end goes first;
 * and nobody jumps from a boat that stays up.
 */

const runs: [string, SimTrack][] = [
  ["her real morning", simulate(winterhaven, winterhaven.realNight, {})],
  [
    "her bow first",
    simulate(winterhaven, whatIfOpenings(winterhaven, ["bow"]), {}),
  ],
  [
    "her cabin first",
    simulate(winterhaven, whatIfOpenings(winterhaven, ["cabin"]), {}),
  ],
  // Every other choice in the editor: no run sinks with them still aboard.
  ...[
    ["bow", "cabin"],
    ["bow", "stern"],
    ["cabin", "stern"],
    ["bow", "cabin", "stern"],
  ].map((spots): [string, SimTrack] => [
    `leaks in her ${spots.join(" and ")}`,
    simulate(winterhaven, whatIfOpenings(winterhaven, spots), {}),
  ]),
];

const boat: MotorboatState = { x: 0, y: 0, yaw: 0, speed: 0 };

/** The horizontal gap from an earth point to her hull's box (m, 0 inside),
 *  at the water (her deck is clear of the water where she is dry). */
function gapToHull(track: SimTrack, t: number, x: number, y: number): number {
  const pose = sampleTrack(track, t).bodies[0];
  const p = earthToShip(pose, [x, y, 0]);
  if (p[2] > 5.4 || p[2] < -0.2) return 99;
  const dx = Math.max(0, Math.abs(p[0]) - 8.5);
  const dy = Math.max(0, Math.abs(p[1]) - 2.3);
  return Math.hypot(dx, dy);
}

function planOf(track: SimTrack): DollarPeoplePlan {
  const plan = dollarPeoplePlan(track, winterhaven);
  if (!plan) throw new Error("no plan");
  return plan;
}

describe.each(runs)("the people in %s", (_name, track) => {
  const plan = planOf(track);

  it("jump one by one and are all in the boat before she goes under", () => {
    expect(plan.jumps).toHaveLength(DOLLAR_PEOPLE);
    const jumps = plan.jumps.map((j) => j.jumpT).sort((a, b) => a - b);
    for (let i = 1; i < jumps.length; i += 1)
      expect(jumps[i] - jumps[i - 1]).toBeGreaterThanOrEqual(3);
    expect(jumps[0]).toBeGreaterThan(20);
    expect(plan.allSafeT).toBeLessThan((track.sankAtT ?? 0) - 4);
    expect(safeCountAt(plan, 0)).toBe(0);
    expect(safeCountAt(plan, plan.firstJumpT)).toBe(0);
    expect(safeCountAt(plan, plan.allSafeT)).toBe(DOLLAR_PEOPLE);
    expect(safeCountAt(plan, track.endT)).toBe(DOLLAR_PEOPLE);
  });

  it("tell their moments in order: five jumps, splashes and climbs", () => {
    const moments = peopleMoments(plan);
    const count = (kind: string) =>
      moments.filter((m) => m.kind === kind).length;
    expect(count("jump")).toBe(5);
    expect(count("splash")).toBe(5);
    expect(count("safe")).toBe(5);
    expect(count("all-safe")).toBe(1);
    expect(moments.map((m) => m.t)).toEqual(
      moments.map((m) => m.t).sort((a, b) => a - b)
    );
  });

  it("are ankle-deep at most when they jump, and never stay under water", () => {
    const p = createPerson();
    for (let i = 0; i < DOLLAR_PEOPLE; i += 1) {
      const j = plan.jumps[i];
      const at = (t: number) =>
        personAt(plan, sampleTrack(track, t).bodies[0], i, t, p);
      for (let t = 0; t < j.jumpT; t += 1)
        expect(at(t).z).toBeGreaterThan(-0.1);
      // Head under (1.75 m of them) for less than a second and a half.
      let under = 0;
      for (let t = j.splashT; t < track.endT; t += 0.1) {
        at(t);
        if (p.lean < 0.5 && p.z + 1.75 < 0) under += 0.1;
      }
      expect(under).toBeLessThan(1.5);
    }
  });

  it("swim clear of her hull, and never jump about", () => {
    const p = createPerson();
    for (let i = 0; i < DOLLAR_PEOPLE; i += 1) {
      const j = plan.jumps[i];
      let last: [number, number, number] | null = null;
      for (let t = 0; t < track.endT; t += 0.05) {
        personAt(plan, sampleTrack(track, t).bodies[0], i, t, p);
        if (last)
          expect(
            Math.hypot(p.x - last[0], p.y - last[1], p.z - last[2])
          ).toBeLessThan(0.75);
        last = [p.x, p.y, p.z];
        if (t > j.splashT + 0.2 && t < j.safeT)
          expect(gapToHull(track, t, p.x, p.y)).toBeGreaterThan(0.25);
      }
    }
  });

  it("are met by a motorboat that keeps clear of her", () => {
    for (let t = -15; t < track.endT; t += 0.5) {
      motorboatAt(plan, t, boat);
      for (const along of [-0.5, -0.25, 0, 0.25, 0.5]) {
        const q = boatPlace(
          boat,
          along * MOTORBOAT.lengthM,
          -MOTORBOAT.beamM / 2
        );
        const r = boatPlace(
          boat,
          along * MOTORBOAT.lengthM,
          MOTORBOAT.beamM / 2
        );
        for (const e of [q, r])
          expect(gapToHull(track, Math.max(0, t), e[0], e[1])).toBeGreaterThan(
            1
          );
      }
    }
  });

  it("are where they are whatever was asked before (a scrub)", () => {
    const t = plan.firstJumpT + 6;
    const pose = sampleTrack(track, t).bodies[0];
    const a = { ...personAt(plan, pose, 3, t, createPerson()) };
    personAt(plan, pose, 3, 0, createPerson());
    personAt(plan, pose, 1, track.endT, createPerson());
    expect(personAt(planOf(track), pose, 3, t, createPerson())).toEqual(a);
  });
});

describe("nobody jumps", () => {
  it("when her leaks are plugged, when nothing leaks, or for a guest", () => {
    const plugged = leaksPluggedSpec(winterhaven);
    const dry = simulate(plugged, [], {});
    expect(dollarPeoplePlan(dry, plugged)).toBeNull();
    expect(dollarPeoplePlan(null, winterhaven)).toBeNull();
    const guest = specFor("titanic", "winterhaven");
    expect(dollarPeoplePlan(runs[0][1], guest)).toBeNull();
    const away = specFor("winterhaven", "titanic");
    expect(dollarPeoplePlan(runs[0][1], away)).toBeNull();
    expect(safeCountAt(null, 40)).toBe(DOLLAR_PEOPLE);
    expect(peopleMoments(null)).toEqual([]);
    const pose = sampleTrack(dry, 90).bodies[0];
    for (let i = 0; i < DOLLAR_PEOPLE; i += 1)
      expect(personAt(null, pose, i, 90, createPerson()).mode).toBe("aboard");
  });
});

describe("the crane's launch", () => {
  it("lowers her onto the water by the first second of the story", () => {
    expect(launchLiftAt(-15)).toBeCloseTo(LAUNCH_LIFT_M);
    expect(launchLiftAt(0)).toBe(0);
    expect(launchLiftAt(50)).toBe(0);
    expect(launchLiftAt(-0.2)).toBeLessThan(0.02);
    for (let t = -15; t < 0; t += 0.5)
      expect(launchLiftAt(t)).toBeGreaterThan(launchLiftAt(t + 0.5));
  });
});
