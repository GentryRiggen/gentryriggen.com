import type { DaysKey, DaysSky } from "./days";
import { secondsOfDay } from "./days";
import { sunPosition, type SunAngles } from "./settings";

/**
 * The polar spring's days (the Endurance's month in the Weddell Sea, spec
 * R9; README "The Endurance's month in the ice"), pure of three.js.
 *
 * Her sun is worked out, not stretched: its height from her latitude and
 * the date's declination, its hour angle from her clock as local apparent
 * time (a ship's clock in 1915 was set by the sun: noon when it stood
 * highest). On 24 October 1915 at 69° 11′ S the sun is 33° up at noon and
 * 9° under the horizon at midnight; by 21 November it dips only a degree.
 *
 * South's "twenty-two and a half hours of daylight" on 24 October [S] is
 * light to see and work by, not the sun over the horizon (about 17
 * hours that day): the sun less than about 9° under the horizon gives
 * 22½ hours. So the light here is a dusk at the sun's
 * lowest, deep blue and never black, and full night never comes (a
 * ruling). The keys (linear RGB, ours, tuned on screenshots) are a deep
 * blue polar sky over white ice: dusk, the blue hour, a pink and gold
 * sunset, the golden hour, and the low midday sun.
 */

const RAD = Math.PI / 180;
const DAY_S = 86400;

/** A place and the date of her first day (her story's `clockDate`). */
export interface PolarPlace {
  latDeg: number;
  /** + east (her time zone from it, for the date's declination). */
  lonDeg: number;
  date: { year: number; month: number; day: number };
}

/**
 * The sun's declination (degrees) at a UTC moment: its height seen from
 * the North Pole (NOAA's algorithm, `sunPosition`).
 */
export function solarDeclinationDeg(utcMs: number): number {
  return sunPosition(90, 0, utcMs).elevationDeg;
}

/**
 * The sun at a clock time (seconds after midnight on her first day, local
 * apparent time; later days past 86,400) at `place`, written into `out`.
 */
export function polarSunInto(
  place: PolarPlace,
  clockS: number,
  out: SunAngles
): SunAngles {
  const sod = secondsOfDay(clockS);
  const day = Math.floor(clockS / DAY_S);
  const { year, month, day: d0 } = place.date;
  // Local apparent time to UTC by her longitude (the declination moves
  // about a third of a degree a day: the equation of time does not
  // matter to it).
  const utcMs =
    Date.UTC(year, month - 1, d0 + day) +
    (sod - (place.lonDeg / 15) * 3600) * 1000;
  const dec = solarDeclinationDeg(utcMs) * RAD;
  const phi = place.latDeg * RAD;
  const H = (sod / 3600 - 12) * 15 * RAD;
  const sinE =
    Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H);
  out.elevationDeg = Math.asin(Math.max(-1, Math.min(1, sinE))) / RAD;
  const az = Math.atan2(
    -Math.sin(H),
    Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(H)
  );
  out.azimuthDeg = (((az / RAD) % 360) + 360) % 360;
  return out;
}

/** Her lights by day read as dark glass (as the Gulf's days). */
const DAY_LIGHT_SHARE = 0.025;

/**
 * The polar keys, low sun to high. The lowest is her midnight dusk on 24
 * October (the sun 9° down): a deep blue sky, the ice a dim blue-grey,
 * a few stars, her lights at full; never the Gulf's black night. The
 * sky light's ground colour is the ice's: snow throws the light back up.
 */
export const POLAR_KEYS: readonly DaysKey[] = [
  {
    // The midnight dusk: deep blue, a faint glow low in the south.
    elev: -9,
    zenith: [0.004, 0.009, 0.034],
    horizon: [0.032, 0.04, 0.078],
    sunColor: [0.4, 0.2, 0.12],
    sunIntensity: 0,
    glow: [0.05, 0.025, 0.03],
    skyColor: [0.1, 0.13, 0.24],
    skyGround: [0.03, 0.04, 0.07],
    skyIntensity: 0.9,
    seaDeep: [0.0006, 0.0015, 0.004],
    seaScatter: [0, 0, 0],
    under: [0.002, 0.008, 0.018],
    fogDensity: 0.00006,
    stars: 0.3,
    lights: 1,
    white: 0.3,
  },
  {
    // The blue hour: a lit blue sky, pink low on the sun's side.
    elev: -4,
    zenith: [0.012, 0.03, 0.1],
    horizon: [0.13, 0.12, 0.19],
    sunColor: [0.7, 0.32, 0.18],
    sunIntensity: 0,
    glow: [0.22, 0.08, 0.06],
    skyColor: [0.24, 0.27, 0.44],
    skyGround: [0.08, 0.09, 0.14],
    skyIntensity: 1.0,
    seaDeep: [0.001, 0.003, 0.008],
    seaScatter: [0, 0, 0],
    under: [0.006, 0.02, 0.04],
    fogDensity: 0.00005,
    stars: 0.04,
    lights: 1,
    white: 0.5,
  },
  {
    // Sunset: a pink and gold horizon over the ice, a long red sun.
    elev: 0,
    zenith: [0.03, 0.075, 0.26],
    horizon: [0.56, 0.4, 0.36],
    sunColor: [1, 0.55, 0.3],
    sunIntensity: 1.4,
    glow: [0.5, 0.2, 0.08],
    skyColor: [0.46, 0.46, 0.6],
    skyGround: [0.2, 0.18, 0.2],
    skyIntensity: 1.05,
    seaDeep: [0.0015, 0.006, 0.016],
    seaScatter: [0.002, 0.006, 0.014],
    under: [0.03, 0.08, 0.13],
    fogDensity: 0.00004,
    stars: 0,
    lights: 0.5,
    white: 0.8,
  },
  {
    // The golden hour: a warm low sun, long shadows, the blue overhead.
    elev: 8,
    zenith: [0.03, 0.1, 0.42],
    horizon: [0.5, 0.56, 0.68],
    sunColor: [1, 0.82, 0.62],
    sunIntensity: 2.6,
    glow: [0.16, 0.07, 0.03],
    skyColor: [0.46, 0.56, 0.8],
    skyGround: [0.34, 0.36, 0.4],
    skyIntensity: 1.05,
    seaDeep: [0.002, 0.008, 0.022],
    seaScatter: [0.003, 0.012, 0.03],
    under: [0.06, 0.16, 0.26],
    fogDensity: 0.00003,
    stars: 0,
    lights: DAY_LIGHT_SHARE,
    white: 1,
  },
  {
    // The polar midday: the sun never high (33–40°), a deep blue sky.
    elev: 25,
    zenith: [0.025, 0.1, 0.46],
    horizon: [0.48, 0.58, 0.76],
    sunColor: [1, 0.94, 0.86],
    sunIntensity: 3,
    glow: [0, 0, 0],
    skyColor: [0.42, 0.55, 0.8],
    skyGround: [0.4, 0.44, 0.5],
    skyIntensity: 1.05,
    seaDeep: [0.002, 0.009, 0.026],
    seaScatter: [0.003, 0.014, 0.034],
    under: [0.06, 0.18, 0.3],
    fogDensity: 0.000028,
    stars: 0,
    lights: DAY_LIGHT_SHARE,
    white: 1,
  },
];

/**
 * A polar story's days at `place`: her sun, the polar keys, and the world
 * lit from the blue hour's depth (the sun 9° down) to the golden hour.
 */
export function polarDays(place: PolarPlace): DaysSky {
  return {
    sunInto: (clockS, out) => polarSunInto(place, clockS, out),
    keys: POLAR_KEYS,
    dayFrom: -9,
    dayTo: 8,
  };
}
