import { STEP, createFlight, step } from "@/lib/wingworks/sim/flight";
import { HOME } from "@/lib/wingworks/world/home";
import {
  GEAR,
  NOSE_PROP,
  TAIL,
  TANK,
  WINGS,
  buildPlane,
} from "@/lib/wingworks/starter";
import { chutePlane } from "@/lib/wingworks/__tests__/fixtures";
import { MAX_FRAME, advance } from "../flight/advance";
import { cleverView, createPresses } from "../flight/cleverView";

describe("advance (the fixed-step loop's arithmetic)", () => {
  it("clamps a long frame to 0.1 s: six steps, no catch-up", () => {
    const r = advance(0, 5);
    expect(MAX_FRAME).toBe(0.1);
    expect(r.steps).toBe(6);
    expect(r.acc).toBeLessThan(STEP);
    expect(r.acc).toBeGreaterThanOrEqual(0);
  });

  it("runs one step for one frame's worth of time", () => {
    expect(advance(0.01, 1 / 60).steps).toBe(1);
  });

  it("carries the remainder to the next frame", () => {
    const a = advance(0, STEP * 0.6);
    expect(a.steps).toBe(0);
    const b = advance(a.acc, STEP * 0.6);
    expect(b.steps).toBe(1);
    expect(b.acc).toBeCloseTo(STEP * 0.2, 9);
  });

  it("an iPad app switch (a 40 s gap) is still at most one clamped frame", () => {
    const r = advance(STEP * 0.99, 40);
    expect(r.steps).toBeLessThanOrEqual(7);
    expect(r.acc).toBeLessThan(STEP);
  });

  it("does nothing with no time or a bad delta", () => {
    expect(advance(0, 0)).toEqual({ steps: 0, acc: 0 });
    expect(advance(0, -1).steps).toBe(0);
    expect(advance(0, Number.NaN).steps).toBe(0);
  });
});

describe("clever buttons into the flight", () => {
  it("a press reaches the next step once, then the queue is empty", () => {
    const p = createPresses();
    expect(p.take()).toBeUndefined();
    p.press("booster");
    p.press("parachute");
    expect(p.take()).toEqual(["booster", "parachute"]);
    expect(p.take()).toBeUndefined();
    p.press("balloon");
    p.clear();
    expect(p.take()).toBeUndefined();
  });

  it("the view: a fired booster and an open chute are spent; the balloon shows full or empty", () => {
    const s = createFlight(
      buildPlane("t", "T", 1, [
        NOSE_PROP,
        { ...WINGS, key: "wing" },
        { part: "balloon", on: "wing", socket: "tip", mirror: true },
        { part: "booster", on: "wing", socket: "under", mirror: true },
        ...TAIL,
        GEAR,
        TANK,
      ]),
      HOME
    );
    const before = cleverView(s);
    expect(before.balloonOn).toBe(true);
    expect(before.spent).not.toContain("balloon");
    expect(before.spent).not.toContain("booster");
    step(s, { pitch: 0, roll: 0, actions: ["booster", "balloon"] }, HOME);
    const after = cleverView(s);
    expect(after.balloonOn).toBe(false);
    expect(after.spent).toContain("booster");
    expect(after.spent).not.toContain("balloon");
    // Burnt out and dropped: still spent.
    for (let i = 0; i < 6 / STEP; i++) step(s, { pitch: 0, roll: 0 }, HOME);
    expect(s.parts.some((p) => p.def.booster)).toBe(false);
    expect(cleverView(s).spent).toContain("booster");

    const c = createFlight(chutePlane(), HOME);
    expect(cleverView(c).spent).not.toContain("parachute");
    // Before the plane has flown the parachute does nothing.
    step(c, { pitch: 0, roll: 0, actions: ["parachute"] }, HOME);
    expect(cleverView(c).spent).not.toContain("parachute");
    c.airborneOnce = true;
    step(c, { pitch: 0, roll: 0, actions: ["parachute"] }, HOME);
    expect(cleverView(c).spent).toContain("parachute");
  });
});
