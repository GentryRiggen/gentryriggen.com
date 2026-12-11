import { SHIPS } from "../../ships";
import { fireNeverStartsSpec } from "../../ships/fireNeverStarts";
import {
  TRIUMPH_CALM_PATH,
  TRIUMPH_CALM_TIMES,
  TRIUMPH_LIST_DEG,
  TRIUMPH_PATH,
  TRIUMPH_PIER,
  TRIUMPH_SHELTER_T,
  TRIUMPH_TIMES,
  triumph,
} from "../../ships/triumph";
import { storyEndT } from "../../story";
import { simulate } from "../run";
import type { SimTrack } from "../track";

/**
 * The Carnival Triumph's days adrift (spec R1–R7): nothing opens her
 * hull. She floats, her power goes at the fire, she takes her list to
 * starboard through her first day, drifts and is towed along her path to
 * the pier in Mobile, and her shelter ends the run, by physics. A
 * sims-lane test (jest.sims.js): it plays her whole run.
 */

let track: SimTrack;
beforeAll(() => {
  track = simulate(triumph, triumph.realNight);
});

const deg = (r: number) => (r * 180) / Math.PI;
const at = (t: number) =>
  track.frames.find((f) => f.t >= t) ?? track.frames[track.frames.length - 1];

describe("the Carnival Triumph's days adrift", () => {
  it("is in the registry", () => {
    expect(SHIPS.triumph).toBe(triumph);
  });

  it("floats to her shelter in Mobile", () => {
    expect(track.outcome).toBe("floated");
    expect(track.sankAtT).toBeNull();
    expect(track.brokeAtT).toBeNull();
    const kinds = track.events.map((e) => e.kind);
    expect(kinds).toEqual([
      "collision",
      "lights-out",
      "floating-steady",
      "sheltered",
    ]);
    const sheltered = track.events.find((e) => e.kind === "sheltered")!;
    expect(sheltered.t).toBe(TRIUMPH_SHELTER_T);
    expect(storyEndT(track, true)).toBe(TRIUMPH_SHELTER_T);
  });

  it("loses her lights at the fire", () => {
    const out = track.events.find((e) => e.kind === "lights-out")!;
    expect(out.t).toBeLessThanOrEqual(triumph.blackout!.atT! + 1);
  });

  it("takes on no water anywhere", () => {
    for (const f of track.frames) for (const w of f.water) expect(w).toBe(0);
  });

  it("lists about 5° to starboard from her first day to the pier", () => {
    // Upright while the weight is not yet in.
    expect(Math.abs(deg(at(500).bodies[0].roll))).toBeLessThan(0.1);
    for (const t of [
      1200,
      TRIUMPH_TIMES.towStarts,
      TRIUMPH_TIMES.docked,
      4500,
    ]) {
      const roll = deg(at(t).bodies[0].roll);
      // + is to starboard.
      expect(roll).toBeGreaterThan(3.5);
      expect(roll).toBeLessThan(6.5);
      expect(roll).toBeCloseTo(TRIUMPH_LIST_DEG, 1);
    }
    // Level fore and aft.
    expect(Math.abs(deg(at(4500).bodies[0].pitch))).toBeLessThan(0.1);
  });

  it("ends her path alongside the pier", () => {
    const last = TRIUMPH_PATH[TRIUMPH_PATH.length - 1];
    expect(last[1]).toBeCloseTo(TRIUMPH_PIER.x, 6);
    expect(last[2]).toBeCloseTo(TRIUMPH_PIER.y, 6);
    expect(last[3]).toBe(TRIUMPH_PIER.yawDeg);
    expect(last[0]).toBeLessThanOrEqual(TRIUMPH_TIMES.docked);
    const end = track.frames[track.frames.length - 1].bodies[0];
    expect(end.x).toBeCloseTo(TRIUMPH_PIER.x, 0);
    expect(end.y).toBeCloseTo(TRIUMPH_PIER.y, 0);
    expect(deg(end.yaw)).toBeCloseTo(TRIUMPH_PIER.yawDeg, 0);
  });
});

describe('her What if "The fire never starts" (R11)', () => {
  const calm = fireNeverStartsSpec(triumph);
  let run: SimTrack;
  beforeAll(() => {
    run = simulate(calm, calm.realNight);
  });

  it("sails on with her lights on and docks in Galveston on time", () => {
    expect(run.outcome).toBe("floated");
    expect(run.events.map((e) => e.kind)).toEqual([
      "collision",
      "floating-steady",
      "sheltered",
    ]);
    const sheltered = run.events.find((e) => e.kind === "sheltered")!;
    expect(sheltered.t).toBe(TRIUMPH_CALM_TIMES.shelter);
    for (const f of run.frames) {
      expect(f.power).toBe(1);
      expect(Math.abs(deg(f.bodies[0].roll))).toBeLessThan(0.1);
    }
  });

  it("ends her path at the pier, straight on along her course", () => {
    const last = TRIUMPH_CALM_PATH[TRIUMPH_CALM_PATH.length - 1];
    const end = run.frames[run.frames.length - 1].bodies[0];
    expect(end.x).toBeCloseTo(last[1], 0);
    expect(end.y).toBeCloseTo(0, 0);
    expect(deg(end.yaw)).toBeCloseTo(0, 0);
  });
});
