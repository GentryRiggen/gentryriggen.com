import { Color } from "three";
import { HAZE, SKY, SUN } from "../look/goldenHour";

describe("the golden-hour light", () => {
  it("has the sun as a unit direction", () => {
    expect(Math.abs(SUN.length() - 1)).toBeLessThan(1e-6);
  });

  it("keeps the sun low: 14 to 24 degrees up", () => {
    const deg = (Math.asin(SUN.y) * 180) / Math.PI;
    expect(deg).toBeGreaterThanOrEqual(14);
    expect(deg).toBeLessThanOrEqual(24);
  });

  it("puts the sun ahead-left on takeoff and in through the hangar doors", () => {
    // +x is along the runway; the hangar's doors face -z.
    expect(SUN.x).toBeGreaterThan(0);
    expect(SUN.z).toBeLessThan(0);
  });

  it("hazes the distance in the horizon's colour", () => {
    expect(HAZE.color).toBe(SKY.horizon);
  });

  it("warms the horizon and keeps the zenith blue", () => {
    const horizon = new Color(SKY.horizon);
    const zenith = new Color(SKY.zenith);
    expect(horizon.r).toBeGreaterThan(horizon.b);
    expect(zenith.b).toBeGreaterThan(zenith.r);
  });
});
