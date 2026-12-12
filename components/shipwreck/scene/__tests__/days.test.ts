import { triumph } from "@/lib/shipwreck/ships/triumph";
import {
  DORIA_PLACE,
  DORIA_SEA_FOG,
  SCENE_SETTINGS,
  mistDensity,
  type SunAngles,
} from "../settings";
import {
  GULF_DAYS,
  fogVisibilityM,
  zoneDays,
  zoneSunInto,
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

describe("the Andrea Doria's night off Nantucket (spec R10)", () => {
  // Seconds after midnight on 25 July 1956 (her first day).
  const N = (h: number, m = 0) => (h < 12 ? 86400 : 0) + H(h, m);
  const sky = zoneDays(SCENE_SETTINGS.doria.place!, {
    night: [0.02, 0.024, 0.03],
    visibility: DORIA_SEA_FOG.visibility,
  });

  it("is a days story at her place on Eastern Daylight Time", () => {
    const s = SCENE_SETTINGS.doria;
    expect(s.timeOfDay).toBe("days");
    expect(s.place).toEqual({
      latDeg: DORIA_PLACE.latDeg,
      lonDeg: DORIA_PLACE.lonDeg,
      utcOffsetH: -4,
      date: { year: 1956, month: 7, day: 25 },
    });
    expect(s.headingDeg).toBe(254);
    expect(s.seaFog).toBe(DORIA_SEA_FOG);
    // Her night is the days pipeline's, not the Empress's night mist.
    expect(s.mist).toBeUndefined();
  });

  it("works her sun out: dark at the blow, up about 5:31 AM, high for the capsize", () => {
    const s = sun();
    expect(
      zoneSunInto(SCENE_SETTINGS.doria.place!, H(23, 10), s).elevationDeg
    ).toBeLessThan(-20);
    // The sun's top edge (centre 0.83° down) between 5:25 and 5:37.
    expect(
      zoneSunInto(SCENE_SETTINGS.doria.place!, N(5, 25), s).elevationDeg
    ).toBeLessThan(-0.83);
    expect(
      zoneSunInto(SCENE_SETTINGS.doria.place!, N(5, 37), s).elevationDeg
    ).toBeGreaterThan(-0.83);
    // In the east-north-east at sunrise; high in the south-east at 10 AM.
    expect(s.azimuthDeg).toBeGreaterThan(55);
    expect(s.azimuthDeg).toBeLessThan(70);
    zoneSunInto(SCENE_SETTINGS.doria.place!, N(10), s);
    expect(s.elevationDeg).toBeGreaterThan(45);
    expect(s.azimuthDeg).toBeGreaterThan(95);
    expect(s.azimuthDeg).toBeLessThan(125);
  });

  it("thins her fog from 600 m at the blow to nothing by half past five", () => {
    const fog = sky.fog!;
    expect(fogVisibilityM(fog, H(23, 10))).toBe(600);
    expect(fogVisibilityM(fog, N(0, 15))).toBe(600);
    // Thinning through the small hours, never thickening.
    let last = 0;
    for (let t = H(23, 10); t <= N(5, 30); t += 300) {
      const v = fogVisibilityM(fog, t);
      expect(v).toBeGreaterThanOrEqual(last - 1e-9);
      last = v;
    }
    // The Île de France 1.2 km off reads at 2 AM.
    expect(fogVisibilityM(fog, N(2))).toBeGreaterThan(3000);
    expect(fogVisibilityM(fog, N(5, 31))).toBe(Infinity);
  });

  it("makes the sky the fog in the thick of it, and leaves the morning clear", () => {
    const d = createDaysLight();
    daysLightInto(H(23, 20), 254, d, sky);
    // The haze pushed in to the fog's density, the sky its colour, no stars.
    expect(d.fogDensity).toBeCloseTo(mistDensity(600), 9);
    expect(d.stars).toBe(0);
    expect(d.horizon[0]).toBeCloseTo(0.02, 6);
    expect(d.zenith[2]).toBeCloseTo(0.03 * 0.85, 6);
    // The morning's light is the Gulf's keys', no fog in it.
    const clear = createDaysLight();
    daysLightInto(N(9), 254, d, sky);
    daysLightInto(N(9), 254, clear, { ...sky, fog: undefined });
    expect(d).toEqual(clear);
    expect(d.day).toBe(1);
  });

  it("leaves the Gulf's days as they were (no fog of theirs)", () => {
    expect(GULF_DAYS.fog).toBeUndefined();
  });
});
