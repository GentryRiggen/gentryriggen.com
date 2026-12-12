import { endurance } from "@/lib/shipwreck/ships/endurance";
import { createDaysLight, daysClockS, daysLightInto } from "../days";
import {
  POLAR_KEYS,
  polarDays,
  polarSunInto,
  solarDeclinationDeg,
  type PolarPlace,
} from "../polarDays";
import { SCENE_SETTINGS, type SunAngles } from "../settings";

const sun = (): SunAngles => ({ elevationDeg: 0, azimuthDeg: 0 });
const DAY = 86400;
const H = (h: number, m = 0) => h * 3600 + m * 60;
const polar = SCENE_SETTINGS.endurance.polar!;
const place: PolarPlace = { ...polar, date: endurance.clockDate! };
/** Her clock (s after midnight on 18 October) on `day` of October 1915. */
const oct = (day: number, h: number, m = 0) => (day - 18) * DAY + H(h, m);
const nov = (day: number, h: number, m = 0) => oct(31 + day, h, m);
const at = (clockS: number) => polarSunInto(place, clockS, sun());

/** Minutes in a day with the sun over `deg` (one-minute steps). */
function minutesAbove(dayStart: number, deg: number): number {
  let n = 0;
  for (let m = 0; m < 1440; m += 1)
    if (at(dayStart + m * 60).elevationDeg > deg) n += 1;
  return n;
}

describe("her polar sun (the Endurance, spec R9)", () => {
  it("is at 69° S in the Weddell Sea, from her story's date", () => {
    expect(polar.latDeg).toBeCloseTo(-69.1, 1);
    expect(polar.lonDeg).toBeCloseTo(-51.3, 1);
    expect(endurance.clockDate).toEqual({ year: 1915, month: 10, day: 18 });
    // The declination in late October and late November 1915.
    expect(solarDeclinationDeg(Date.UTC(1915, 9, 24, 15))).toBeCloseTo(
      -11.8,
      0
    );
    expect(solarDeclinationDeg(Date.UTC(1915, 10, 21, 15))).toBeCloseTo(
      -19.9,
      0
    );
  });

  it("stands about 33° up in the north at noon on 24 October, 9° down at midnight", () => {
    const noon = at(oct(24, 12));
    expect(noon.elevationDeg).toBeGreaterThan(31);
    expect(noon.elevationDeg).toBeLessThan(35);
    expect(Math.min(noon.azimuthDeg, 360 - noon.azimuthDeg)).toBeLessThan(1);
    const midnight = at(oct(25, 0));
    expect(midnight.elevationDeg).toBeGreaterThan(-10);
    expect(midnight.elevationDeg).toBeLessThan(-8);
    // Late afternoon in the west-north-west (the heel, 16:45 on 18 Oct).
    const heel = at(oct(18, 16, 45));
    expect(heel.azimuthDeg).toBeGreaterThan(270);
    expect(heel.azimuthDeg).toBeLessThan(300);
    expect(heel.elevationDeg).toBeGreaterThan(8);
  });

  it("gives South's twenty-two and a half hours of daylight on 24 October", () => {
    // Light to see by: the sun less than about 9° under the horizon.
    const light = minutesAbove(oct(24, 0), -8.8) / 60;
    expect(light).toBeGreaterThan(22);
    expect(light).toBeLessThan(23);
    // Over the horizon itself: about seventeen hours.
    const up = minutesAbove(oct(24, 0), 0) / 60;
    expect(up).toBeGreaterThan(16);
    expect(up).toBeLessThan(18);
  });

  it("barely sets by 21 November", () => {
    const midnight = at(nov(22, 0));
    expect(midnight.elevationDeg).toBeGreaterThan(-2.5);
    expect(midnight.elevationDeg).toBeLessThan(0);
    expect(minutesAbove(nov(21, 0), 0) / 60).toBeGreaterThan(21);
    // Her last dive, 16:55: a low golden sun in the west.
    const dive = at(nov(21, 16, 55));
    expect(dive.elevationDeg).toBeGreaterThan(12);
    expect(dive.elevationDeg).toBeLessThan(25);
  });

  it("is a deep blue dusk at her darkest, never the Gulf's black night", () => {
    const sky = polarDays(place);
    const out = createDaysLight();
    const dusk = daysLightInto(oct(25, 0), 15, out, sky);
    expect(dusk.day).toBeLessThan(0.05);
    expect(dusk.stars).toBeLessThan(0.5);
    expect(dusk.lights).toBeCloseTo(1, 6);
    // Bright enough to see the white ice: the sky light far above the
    // Gulf's deep night's.
    expect(dusk.skyColor[2] * dusk.skyIntensity).toBeGreaterThan(0.2);
    expect(dusk.zenith[2]).toBeGreaterThan(dusk.zenith[0] * 4);
    const noon = daysLightInto(oct(26, 12), 15, createDaysLight(), sky);
    expect(noon.day).toBe(1);
    expect(noon.sunIntensity).toBeGreaterThan(2);
    expect(noon.lights).toBeLessThan(0.05);
    expect(POLAR_KEYS[0].elev).toBeLessThanOrEqual(-9);
  });

  it("follows her time-lapse through her story", () => {
    // Her clock at shown 0 is 16:30 on 18 October.
    expect(daysClockS(endurance, 0)).toBe(H(16, 30));
    const sky = polarDays(place);
    const a = createDaysLight();
    const b = createDaysLight();
    // No jumps a shown second apart where her clock runs slowly.
    for (let t = 2900; t < 3500; t += 5) {
      daysLightInto(daysClockS(endurance, t), 15, a, sky);
      daysLightInto(daysClockS(endurance, t + 1), 15, b, sky);
      expect(Math.abs(b.day - a.day)).toBeLessThan(0.05);
    }
  });
});
