import { SHIPS } from "../../ships";
import {
  ENDURANCE_CARGO_OFF,
  ENDURANCE_LEAD_TIMES,
  ENDURANCE_RELEASE_T,
  ENDURANCE_STERN_HOLD,
  ENDURANCE_TIMES,
  endurance,
} from "../../ships/endurance";
import { iceLetsGoSpec } from "../../ships/iceLetsGo";
import { earthZ, type Body } from "../body";
import { simulate } from "../run";
import type { SimTrack } from "../track";

/**
 * Shackleton's Endurance in the pack ice (spec R2–R5): held by the ice,
 * leaking by physics through the openings South names, her pumps holding
 * the sternpost leak until her planking opens, full of water by the
 * release, then down bows first by physics with the floe's hold on her
 * stern (a rule, sim README "The ice's hold"). A sims-lane test
 * (jest.sims.js): it plays her whole run.
 */

const DEG = 180 / Math.PI;

let track: SimTrack;
let computeMs = 0;
/** Her sternpost's earth height, each step of the floe's hold on it. */
const sternZ: { t: number; z: number }[] = [];
let maxPitchAfloat = 0;
beforeAll(() => {
  const t0 = Date.now();
  track = simulate(endurance, endurance.realNight, {
    probe: (p) => {
      const b = p.bodies[0] as Body;
      if (b.mode !== "float") return;
      maxPitchAfloat = Math.max(maxPitchAfloat, b.pitch * DEG);
      if (p.t >= ENDURANCE_RELEASE_T)
        sternZ.push({
          t: p.t,
          z: earthZ(b, ENDURANCE_STERN_HOLD.x, 0, ENDURANCE_STERN_HOLD.z),
        });
    },
  });
  computeMs = Date.now() - t0;
});

const at = (t: number) =>
  track.frames.find((f) => f.t >= t) ?? track.frames[track.frames.length - 1];
const water = (t: number) => at(t).waterAboardT;

describe("the Endurance in the pack ice", () => {
  it("is in the registry", () => {
    expect(SHIPS.endurance).toBe(endurance);
  });

  it("goes down bows first, 46 s after the floe lets her go", () => {
    expect(track.outcome).toBe("sank");
    expect(track.brokeAtT).toBeNull();
    // 16:55 on 21 November [S]: 16:55:46 here.
    expect(track.sankAtT! - ENDURANCE_RELEASE_T).toBeGreaterThan(40);
    expect(track.sankAtT! - ENDURANCE_RELEASE_T).toBeLessThan(52);
    const kinds = track.events.map((e) => e.kind);
    expect(kinds.indexOf("bow-under")).toBeLessThan(
      kinds.indexOf("stern-under")
    );
    const going = at(track.sankAtT! - 1);
    expect(going.bodies[0].pitch * DEG).toBeGreaterThan(15);
    // Her stern raised: 25° by the head at most (the floe's hold).
    expect(maxPitchAfloat).toBeGreaterThan(24);
    expect(maxPitchAfloat).toBeLessThan(27);
    expect(kinds).toContain("stern-lands");
  });

  it("takes no water before the sternpost twists", () => {
    for (const f of track.frames.filter((q) => q.t < ENDURANCE_TIMES.squeeze))
      expect(f.waterAboardT).toBe(0);
    expect(water(ENDURANCE_TIMES.squeeze + 60)).toBeGreaterThan(5);
  });

  it("holds the leak with her pumps until her planking opens", () => {
    // The coffer-dam's morning until the butts open: under 2 t aboard.
    for (const f of track.frames.filter(
      (q) =>
        q.t > ENDURANCE_TIMES.cofferDam + 100 && q.t < ENDURANCE_TIMES.planks
    ))
      expect(f.waterAboardT).toBeLessThan(2);
    // Then the sea gains on them.
    expect(water(ENDURANCE_TIMES.boatsDown)).toBeGreaterThan(20);
    expect(water(ENDURANCE_TIMES.climax)).toBeGreaterThan(200);
  });

  it("is full of water when the ice lets her go, held up by the floe", () => {
    const before = at(ENDURANCE_RELEASE_T - 1);
    expect(before.waterAboardT).toBeGreaterThan(480);
    expect(before.waterAboardT).toBeLessThan(560);
    // The ice's pace (R4): 6° by the head, 4° to starboard.
    expect(before.bodies[0].pitch * DEG).toBeCloseTo(6, 1);
    expect(before.bodies[0].roll * DEG).toBeCloseTo(4, 1);
  });

  it("swings about her held sternpost before her stern goes", () => {
    const z0 = sternZ[0].z;
    const held = sternZ.filter((s) => s.t < ENDURANCE_RELEASE_T + 30);
    expect(held.length).toBeGreaterThan(10);
    for (const s of held) expect(s.z).toBeCloseTo(z0, 3);
  });

  it("has her story's weight taken off her (cargoOff)", () => {
    const total = ENDURANCE_CARGO_OFF.reduce((s, o) => s + o.massT, 0);
    expect(total).toBeCloseTo(17.1, 6);
    for (const o of ENDURANCE_CARGO_OFF)
      expect(o.t).toBeLessThan(ENDURANCE_RELEASE_T);
  });

  it("rests upright and level on the floor, her keel a metre in", () => {
    const rest = track.frames[track.frames.length - 1].bodies[0];
    expect(Math.abs(rest.pitch * DEG)).toBeLessThan(1);
    expect(Math.abs(rest.roll * DEG)).toBeLessThan(1);
    // Her keel (z 0) about `bowPloughM` under the 3,008 m floor.
    expect(-rest.z - endurance.seaDepthM).toBeCloseTo(endurance.bowPloughM!, 0);
  });

  it("would go stern first by physics alone, without the floe's hold", () => {
    // The honesty the docs state (README "The ice's hold"): no hold on her
    // stern, and physics takes her down by the stern (43 s, about 40°).
    const grip = endurance.iceGrip!;
    const free = { ...endurance, iceGrip: { ...grip, sternHold: undefined } };
    const t = simulate(free, free.realNight, {});
    expect(t.outcome).toBe("sank");
    // Her bow is under already in the ice's pose: her attitude tells it.
    const going = t.frames.find((f) => f.t >= t.sankAtT! - 1)!;
    expect(going.bodies[0].pitch * DEG).toBeLessThan(-25);
    expect(t.sankAtT! - ENDURANCE_RELEASE_T).toBeGreaterThan(35);
    expect(t.sankAtT! - ENDURANCE_RELEASE_T).toBeLessThan(50);
  });

  it("plays her five weeks in a few seconds", () => {
    expect(computeMs).toBeLessThan(15_000);
  });
});

describe('her What if "The ice lets go" (R8)', () => {
  const free = iceLetsGoSpec(endurance);
  let run: SimTrack;
  beforeAll(() => {
    run = simulate(free, free.realNight);
  });

  it("steams out along the lead to open water, dry and upright", () => {
    expect(run.outcome).toBe("floated");
    const kinds = run.events.map((e) => e.kind);
    expect(kinds).toContain("sheltered");
    expect(kinds).not.toContain("lights-out");
    expect(run.endT).toBeCloseTo(ENDURANCE_LEAD_TIMES.shelter, 0);
    for (const f of run.frames) expect(f.waterAboardT).toBe(0);
    const last = run.frames[run.frames.length - 1].bodies[0];
    expect(Math.abs(last.roll * DEG)).toBeLessThan(1);
    expect(Math.abs(last.pitch * DEG)).toBeLessThan(1);
    // Still in her pool until the lead opens, then away up it.
    const x = (t: number) =>
      (run.frames.find((f) => f.t >= t) ?? run.frames[run.frames.length - 1])
        .bodies[0].x;
    expect(Math.abs(x(ENDURANCE_LEAD_TIMES.lead - 10) - x(0))).toBeLessThan(
      0.5
    );
    expect(x(ENDURANCE_LEAD_TIMES.shelter) - x(0)).toBeGreaterThan(200);
  });
});
