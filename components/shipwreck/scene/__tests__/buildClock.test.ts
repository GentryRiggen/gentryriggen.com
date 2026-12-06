import type { DiveRuntime } from "../runtime";
import { DIVE_BUILD_FRAME, newBuildClock, stepBuild } from "../dive/buildClock";

describe("the dive's build clock", () => {
  const a = {} as DiveRuntime;
  const b = {} as DiveRuntime;

  it("clears on a new dive, then counts its frames", () => {
    const c = newBuildClock();
    expect(stepBuild(c, null)).toBe(0);
    expect(stepBuild(c, a)).toBe("clear");
    expect(stepBuild(c, a)).toBe(1);
    expect(stepBuild(c, a)).toBe(2);
    // Another dive starts over; none clears and then waits.
    expect(stepBuild(c, b)).toBe("clear");
    expect(stepBuild(c, b)).toBe(1);
    expect(stepBuild(c, null)).toBe("clear");
    expect(stepBuild(c, null)).toBe(0);
  });

  it("puts one piece on each of the first frames, never two on one", () => {
    const frames = Object.values(DIVE_BUILD_FRAME);
    expect(new Set(frames).size).toBe(frames.length);
    for (const f of frames) expect(f).toBeGreaterThanOrEqual(1);
    expect(Math.max(...frames)).toBeLessThanOrEqual(6);
  });
});
