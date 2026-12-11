import { triumph } from "@/lib/shipwreck/ships/triumph";
import type { SunAngles } from "../settings";
import {
  DAYS_SUNRISE_S,
  DAYS_SUNSET_S,
  createDaysLight,
  daysClockS,
  daysLightInto,
  daysSunInto,
  secondsOfDay,
} from "../days";

const sun = (): SunAngles => ({ elevationDeg: 0, azimuthDeg: 0 });
const H = (h: number, m = 0) => h * 3600 + m * 60;

describe("her days and nights (the Carnival Triumph, spec R4)", () => {
  it("puts the sun on the horizon at sunrise and sunset, every day", () => {
    for (const day of [0, 1, 4]) {
      expect(
        daysSunInto(day * 86400 + DAYS_SUNRISE_S, sun()).elevationDeg
      ).toBeCloseTo(0, 6);
      expect(
        daysSunInto(day * 86400 + DAYS_SUNSET_S, sun()).elevationDeg
      ).toBeCloseTo(0, 6);
    }
  });

  it("rises in the east, stands high in the south at noon, sets in the west", () => {
    const rise = daysSunInto(DAYS_SUNRISE_S, sun());
    const noon = daysSunInto((DAYS_SUNRISE_S + DAYS_SUNSET_S) / 2, sun());
    const set = daysSunInto(DAYS_SUNSET_S, sun());
    expect(rise.azimuthDeg).toBeGreaterThan(90);
    expect(rise.azimuthDeg).toBeLessThan(130);
    expect(noon.azimuthDeg).toBeCloseTo(180, 0);
    expect(noon.elevationDeg).toBeGreaterThan(45);
    expect(noon.elevationDeg).toBeLessThan(55);
    expect(set.azimuthDeg).toBeGreaterThan(230);
    expect(daysSunInto(H(1), sun()).elevationDeg).toBeLessThan(-30);
  });

  it("is dark and starry at night, bright with her lights off by day", () => {
    const night = daysLightInto(H(2), 314, createDaysLight());
    expect(night.day).toBe(0);
    expect(night.stars).toBeGreaterThan(0.9);
    expect(night.lights).toBeCloseTo(1, 6);
    expect(night.sunIntensity).toBeLessThan(0.05);
    const noon = daysLightInto(H(12), 314, createDaysLight());
    expect(noon.day).toBe(1);
    expect(noon.stars).toBe(0);
    expect(noon.lights).toBeLessThan(0.05);
    expect(noon.sunIntensity).toBeGreaterThan(night.sunIntensity * 20);
    expect(noon.sunDir[1]).toBeGreaterThan(0.7);
  });

  it("brightens smoothly through the dawn (no jumps a minute apart)", () => {
    const a = createDaysLight();
    const b = createDaysLight();
    for (let s = H(5); s < H(8); s += 60) {
      daysLightInto(s, 0, a);
      daysLightInto(s + 60, 0, b);
      expect(Math.abs(b.day - a.day)).toBeLessThan(0.05);
      expect(Math.abs(b.lights - a.lights)).toBeLessThan(0.05);
      expect(b.day).toBeGreaterThanOrEqual(a.day);
    }
  });

  it("writes into its own object (nothing allocated per frame)", () => {
    const out = createDaysLight();
    const zenith = out.zenith;
    expect(daysLightInto(H(9), 0, out)).toBe(out);
    expect(out.zenith).toBe(zenith);
  });

  it("reads her clock: the fire at 05:27, later days past midnight", () => {
    expect(daysClockS(triumph, 0)).toBe(H(5, 27));
    expect(secondsOfDay(86400 * 2 + H(7))).toBe(H(7));
    expect(daysClockS(triumph, 4000)).toBeGreaterThan(86400 * 3);
  });
});
