import { STEP } from "@/lib/wingworks/sim/flight";
import { MAX_FRAME, advance } from "../flight/advance";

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
