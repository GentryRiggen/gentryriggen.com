import { storyClockS } from "@/lib/shipwreck/ships/clockLapse";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  mistDensity,
  sunPositionInto,
  type LinearRGB,
  type SunAngles,
} from "./settings";

/**
 * Days and nights (spec R4; README "The Carnival Triumph's days"): the
 * light of a story that runs for days (the Carnival Triumph's five, in a
 * time-lapse), pure of three.js. The scene's `"days"` pipeline asks
 * `daysLightInto` once a frame for the shown clock and sets uniforms and
 * light values from the answer: the sky, the sun (or no sun), the haze,
 * the sea's colours, the sky light and how bright her own lights read.
 *
 * The sun (ours, the spec's estimate for 24–30° N in mid-February): rises
 * about 06:25 and sets about 17:45 CST. Its path is the usual one for a
 * latitude of 27° N and a declination of −14° (10–14 February), its hour
 * angle stretched so it crosses the horizon at exactly those times. No
 * moon: it was new on 10 February 2013, so her nights are starlit (the
 * Titanic's starlight, a look).
 *
 * Colours are linear RGB at five sun heights (deep night, the blue hour,
 * sunrise, the golden hour and full day) and mixed between them: a
 * smoothly ramped dawn and dusk from the same table. Ours, tuned on
 * screenshots against the afternoon's and the night's own looks.
 */

const RAD = Math.PI / 180;

/** Sunrise and sunset on her clock (seconds after midnight, CST). */
export const DAYS_SUNRISE_S = 6 * 3600 + 25 * 60;
export const DAYS_SUNSET_S = 17 * 3600 + 45 * 60;
/** Latitude and the sun's declination for the sun's path (degrees). */
export const DAYS_LAT_DEG = 27;
export const DAYS_DECL_DEG = -14;

const NOON_S = (DAYS_SUNRISE_S + DAYS_SUNSET_S) / 2;
const HALF_DAY_S = (DAYS_SUNSET_S - DAYS_SUNRISE_S) / 2;
const PHI = DAYS_LAT_DEG * RAD;
const DEL = DAYS_DECL_DEG * RAD;
/** The hour angle at sunrise and sunset (rad): where the sun is at 0°. */
const H0 = Math.acos(-Math.tan(PHI) * Math.tan(DEL));

/** Seconds since midnight of a clock time (any day). */
export function secondsOfDay(clockS: number): number {
  return ((clockS % 86400) + 86400) % 86400;
}

/**
 * The sun's height and bearing at a clock time (seconds after midnight;
 * any day), written into `out`. Exactly 0° at `DAYS_SUNRISE_S` and
 * `DAYS_SUNSET_S`, highest at the noon between them, lowest at the
 * midnight opposite.
 */
export function daysSunInto(clockS: number, out: SunAngles): SunAngles {
  let d = secondsOfDay(clockS) - NOON_S;
  if (d >= 43200) d -= 86400;
  if (d < -43200) d += 86400;
  const ad = Math.abs(d);
  const H =
    ad <= HALF_DAY_S
      ? (d / HALF_DAY_S) * H0
      : Math.sign(d) *
        (H0 + ((ad - HALF_DAY_S) / (43200 - HALF_DAY_S)) * (Math.PI - H0));
  const sinE =
    Math.sin(PHI) * Math.sin(DEL) + Math.cos(PHI) * Math.cos(DEL) * Math.cos(H);
  out.elevationDeg = Math.asin(Math.max(-1, Math.min(1, sinE))) / RAD;
  const az = Math.atan2(
    -Math.sin(H),
    Math.tan(DEL) * Math.cos(PHI) - Math.sin(PHI) * Math.cos(H)
  );
  out.azimuthDeg = (((az / RAD) % 360) + 360) % 360;
  return out;
}

/** The light of one moment of a day (all colours linear RGB). */
export interface DaysLight {
  /** 0 deep night to 1 full day (how much the sun lights the world). */
  day: number;
  /** The sun's angles and its direction in scene axes (toward it). */
  sun: SunAngles;
  sunDir: [number, number, number];
  /** The blue overhead and the haze at the horizon (the fog's colour). */
  zenith: [number, number, number];
  horizon: [number, number, number];
  /** The sun's colour (the sky's disc and glow, the sea's glitter, the light). */
  sunColor: [number, number, number];
  /** The directional sun's strength (0 once it has set). */
  sunIntensity: number;
  /** The dawn or dusk band along the horizon on the sun's side. */
  glow: [number, number, number];
  /** The sky light (a hemisphere): sky and ground colours, strength. */
  skyColor: [number, number, number];
  skyGround: [number, number, number];
  skyIntensity: number;
  /** The sea's body and its sunlit scatter. */
  seaDeep: [number, number, number];
  seaScatter: [number, number, number];
  /** The water's colour just under the surface. */
  under: [number, number, number];
  /** The haze's exp² density (1/m). */
  fogDensity: number;
  /** How bright the stars are (0–1). */
  stars: number;
  /** Her own lights' share (1 at night; the day's dim share by day). */
  lights: number;
  /** White things (foam, smoke, mist) keep this much of their day light. */
  white: number;
}

export function createDaysLight(): DaysLight {
  return {
    day: 1,
    sun: { elevationDeg: 45, azimuthDeg: 180 },
    sunDir: [0, 1, 0],
    zenith: [0, 0, 0],
    horizon: [0, 0, 0],
    sunColor: [0, 0, 0],
    sunIntensity: 0,
    glow: [0, 0, 0],
    skyColor: [0, 0, 0],
    skyGround: [0, 0, 0],
    skyIntensity: 0,
    seaDeep: [0, 0, 0],
    seaScatter: [0, 0, 0],
    under: [0, 0, 0],
    fogDensity: 0,
    stars: 0,
    lights: 1,
    white: 1,
  };
}

/** By day her lights read as dark glass (`ShipRig`'s `DAY_LIGHTS`). */
const DAY_LIGHT_SHARE = 0.025;

/** One key of the table: the look at a sun height. */
export interface DaysKey {
  elev: number;
  zenith: LinearRGB;
  horizon: LinearRGB;
  sunColor: LinearRGB;
  sunIntensity: number;
  glow: LinearRGB;
  skyColor: LinearRGB;
  skyGround: LinearRGB;
  skyIntensity: number;
  seaDeep: LinearRGB;
  seaScatter: LinearRGB;
  under: LinearRGB;
  fogDensity: number;
  stars: number;
  lights: number;
  white: number;
}

/**
 * The table, low sun to high (linear RGB). Night is the Titanic's (her
 * starlight, sky and sea); full day the Britannic's morning over the
 * Gulf's deep blue (ours); between them a blue hour, a peach sunrise and
 * a golden hour.
 */
export const DAYS_KEYS: readonly DaysKey[] = [
  {
    // Deep night: the 1.0 night's sky, starlight and black sea.
    elev: -18,
    zenith: [0.0012, 0.0019, 0.0048],
    horizon: [0.014, 0.0195, 0.032],
    sunColor: [0, 0, 0],
    sunIntensity: 0,
    glow: [0, 0, 0],
    skyColor: [0.069, 0.107, 0.238],
    skyGround: [0.002, 0.0024, 0.0044],
    skyIntensity: 0.95,
    seaDeep: [0.0003, 0.0009, 0.0021],
    seaScatter: [0, 0, 0],
    under: [0.0006, 0.006, 0.011],
    fogDensity: 0.00011,
    stars: 1,
    lights: 1,
    white: 0.16,
  },
  {
    // The blue hour: a deep blue sky, the first glow on the sun's side.
    elev: -7,
    zenith: [0.006, 0.012, 0.045],
    horizon: [0.05, 0.055, 0.1],
    sunColor: [0.55, 0.22, 0.08],
    sunIntensity: 0,
    glow: [0.12, 0.04, 0.02],
    skyColor: [0.16, 0.19, 0.34],
    skyGround: [0.01, 0.012, 0.02],
    skyIntensity: 1.0,
    seaDeep: [0.0008, 0.003, 0.009],
    seaScatter: [0, 0, 0],
    under: [0.004, 0.02, 0.04],
    fogDensity: 0.00008,
    stars: 0.35,
    lights: 1,
    white: 0.3,
  },
  {
    // Sunrise and sunset: a peach haze, a red-orange sun on the water.
    elev: 0,
    zenith: [0.025, 0.06, 0.2],
    horizon: [0.48, 0.32, 0.26],
    sunColor: [1, 0.5, 0.22],
    sunIntensity: 1.3,
    glow: [0.5, 0.18, 0.05],
    skyColor: [0.5, 0.42, 0.46],
    skyGround: [0.12, 0.09, 0.09],
    skyIntensity: 1.1,
    seaDeep: [0.002, 0.009, 0.028],
    seaScatter: [0.003, 0.012, 0.03],
    under: [0.06, 0.16, 0.26],
    fogDensity: 0.00005,
    stars: 0,
    lights: 0.5,
    white: 0.75,
  },
  {
    // The golden hour: a warm low sun, the blue coming into the sky.
    elev: 9,
    zenith: [0.042, 0.12, 0.4],
    horizon: [0.56, 0.56, 0.58],
    sunColor: [1, 0.8, 0.58],
    sunIntensity: 3.1,
    glow: [0.2, 0.08, 0.02],
    skyColor: [0.55, 0.62, 0.78],
    skyGround: [0.2, 0.22, 0.25],
    skyIntensity: 1.2,
    seaDeep: [0.004, 0.018, 0.05],
    seaScatter: [0.005, 0.026, 0.068],
    under: [0.14, 0.36, 0.58],
    fogDensity: 0.00004,
    stars: 0,
    lights: DAY_LIGHT_SHARE,
    white: 1,
  },
  {
    // Full day over the Gulf: a high sun, a pale haze, deep blue water.
    elev: 28,
    zenith: [0.05, 0.16, 0.5],
    horizon: [0.55, 0.66, 0.76],
    sunColor: [1, 0.93, 0.82],
    sunIntensity: 3.8,
    glow: [0, 0, 0],
    skyColor: [0.46, 0.6, 0.8],
    skyGround: [0.14, 0.2, 0.25],
    skyIntensity: 1.25,
    seaDeep: [0.004, 0.022, 0.062],
    seaScatter: [0.006, 0.03, 0.08],
    under: [0.14, 0.4, 0.62],
    fogDensity: 0.000036,
    stars: 0,
    lights: DAY_LIGHT_SHARE,
    white: 1,
  },
];

function smooth(u: number): number {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
}

function mix3(
  out: [number, number, number],
  a: LinearRGB,
  b: LinearRGB,
  k: number
): void {
  out[0] = a[0] + (b[0] - a[0]) * k;
  out[1] = a[1] + (b[1] - a[1]) * k;
  out[2] = a[2] + (b[2] - a[2]) * k;
}

/**
 * A story's days: where its sun is at a clock time (seconds after
 * midnight on her first day; later days past 86,400), the look at each
 * sun height (`keys`, low to high), and the sun heights between which the
 * world goes from unlit (`day` 0) to sunlit (`day` 1).
 */
export interface DaysSky {
  sunInto(clockS: number, out: SunAngles): SunAngles;
  keys: readonly DaysKey[];
  dayFrom: number;
  dayTo: number;
  /** Fog over the sea that thins on her clock (`applyDaysFog`). */
  fog?: DaysFog;
}

/**
 * Fog over the sea that thins on her clock (the Andrea Doria's night;
 * README "The Andrea Doria's night"): how far one sees through it at
 * clock times, and its colour on a dark night.
 */
export interface DaysFog {
  /** Its colour at night (linear RGB); the day lights it grey. */
  night: LinearRGB;
  /**
   * Visibility (m, `mistDensity`'s) at clock times (seconds after
   * midnight on her first day), rising; log-interpolated between, the
   * first before it, and gone (clear) after the last.
   */
  visibility: readonly (readonly [number, number])[];
}

/** Fog this thick or thicker hides the sky (the sky is the fog). */
export const FOG_HIDES_SKY_M = 1500;
/** Fog this thin or thinner leaves the sky as it is. */
export const FOG_CLEAR_SKY_M = 20000;

/** How far one sees through `fog` at a clock time (m; Infinity: none). */
export function fogVisibilityM(fog: DaysFog, clockS: number): number {
  const v = fog.visibility;
  if (v.length === 0 || clockS > v[v.length - 1][0]) return Infinity;
  if (clockS <= v[0][0]) return v[0][1];
  let i = 0;
  while (clockS > v[i + 1][0]) i += 1;
  const [t0, m0] = v[i];
  const [t1, m1] = v[i + 1];
  const k = (clockS - t0) / Math.max(1e-6, t1 - t0);
  return Math.exp(Math.log(m0) + (Math.log(m1) - Math.log(m0)) * k);
}

/** The fog's colour now (scratch: `applyDaysFog` only). */
const FOG_NOW: [number, number, number] = [0, 0, 0];

/**
 * The fog at a clock time over the light (`out`, after the keys): the
 * haze pushed in to `mistDensity` of its visibility, and the sky, its
 * dawn glow, the stars and the sun's light given to the fog by how thick
 * it is (all of them at `FOG_HIDES_SKY_M`, none by `FOG_CLEAR_SKY_M`,
 * log between). Its colour is its night colour in the dark, the grey of
 * the horizon's brightness by day. No allocation.
 */
export function applyDaysFog(
  fog: DaysFog,
  clockS: number,
  out: DaysLight
): DaysLight {
  const v = fogVisibilityM(fog, clockS);
  if (!Number.isFinite(v)) return out;
  out.fogDensity = Math.max(out.fogDensity, mistDensity(v));
  const s = Math.min(
    1,
    Math.max(
      0,
      Math.log(FOG_CLEAR_SKY_M / v) /
        Math.log(FOG_CLEAR_SKY_M / FOG_HIDES_SKY_M)
    )
  );
  const h = out.horizon;
  const lum = 0.2126 * h[0] + 0.7152 * h[1] + 0.0722 * h[2];
  for (let i = 0; i < 3; i += 1)
    FOG_NOW[i] =
      fog.night[i] + (Math.max(fog.night[i], lum) - fog.night[i]) * out.day;
  for (let i = 0; i < 3; i += 1) {
    out.horizon[i] += (FOG_NOW[i] - out.horizon[i]) * s;
    out.zenith[i] += (FOG_NOW[i] * 0.85 - out.zenith[i]) * s;
    out.glow[i] *= 1 - s;
  }
  out.stars *= 1 - s;
  out.sunIntensity *= 1 - 0.6 * s;
  return out;
}

/** The Carnival Triumph's days in the Gulf (above). */
export const GULF_DAYS: DaysSky = {
  sunInto: daysSunInto,
  keys: DAYS_KEYS,
  dayFrom: -7,
  dayTo: 9,
};

/**
 * The light at a clock time (seconds after midnight, any day) for a scene
 * whose +x is `headingDeg` true, written into `out` (no allocation). Her
 * days are `sky`'s (the Gulf's when missing).
 */
export function daysLightInto(
  clockS: number,
  headingDeg: number,
  out: DaysLight,
  sky: DaysSky = GULF_DAYS
): DaysLight {
  const sun = sky.sunInto(clockS, out.sun);
  const e = sun.elevationDeg;
  const keys = sky.keys;
  let i = 0;
  while (i < keys.length - 2 && e > keys[i + 1].elev) i += 1;
  const a = keys[i];
  const b = keys[i + 1];
  const k = smooth((e - a.elev) / (b.elev - a.elev));
  const lerp = (x: number, y: number) => x + (y - x) * k;
  mix3(out.zenith, a.zenith, b.zenith, k);
  mix3(out.horizon, a.horizon, b.horizon, k);
  mix3(out.sunColor, a.sunColor, b.sunColor, k);
  mix3(out.glow, a.glow, b.glow, k);
  mix3(out.skyColor, a.skyColor, b.skyColor, k);
  mix3(out.skyGround, a.skyGround, b.skyGround, k);
  mix3(out.seaDeep, a.seaDeep, b.seaDeep, k);
  mix3(out.seaScatter, a.seaScatter, b.seaScatter, k);
  mix3(out.under, a.under, b.under, k);
  out.sunIntensity = lerp(a.sunIntensity, b.sunIntensity);
  out.skyIntensity = lerp(a.skyIntensity, b.skyIntensity);
  out.fogDensity = lerp(a.fogDensity, b.fogDensity);
  out.stars = lerp(a.stars, b.stars);
  out.lights = lerp(a.lights, b.lights);
  out.white = lerp(a.white, b.white);
  // How much the sun lights the world: none under the blue hour, all by
  // the golden hour.
  out.day = smooth((e - sky.dayFrom) / (sky.dayTo - sky.dayFrom));
  // Toward the sun (scene axes), as `sunDirectionInto`.
  const rel = (sun.azimuthDeg - headingDeg) * RAD;
  const el = e * RAD;
  out.sunDir[0] = Math.cos(rel) * Math.cos(el);
  out.sunDir[1] = Math.sin(el);
  out.sunDir[2] = Math.sin(rel) * Math.cos(el);
  if (sky.fog) applyDaysFog(sky.fog, clockS, out);
  return out;
}

/**
 * The same days with moonlit nights (the Felicity Ace's: the moon was
 * full on 16 February 2022, the day her fire began): a blue-grey sky, a
 * sea that shows, and enough light on a ship to see her shape. Ours,
 * tuned on screenshots; no moon is drawn.
 */
export const MOONLIT_KEYS: readonly DaysKey[] = DAYS_KEYS.map((k) =>
  k.elev === -18
    ? {
        ...k,
        zenith: [0.006, 0.011, 0.028],
        horizon: [0.045, 0.06, 0.095],
        skyColor: [0.3, 0.38, 0.6],
        skyGround: [0.03, 0.036, 0.055],
        skyIntensity: 1.5,
        seaDeep: [0.001, 0.0035, 0.009],
        stars: 0.6,
        white: 0.3,
      }
    : k.elev === -7
      ? {
          ...k,
          zenith: [0.012, 0.024, 0.075],
          horizon: [0.1, 0.1, 0.16],
          skyColor: [0.34, 0.39, 0.58],
          skyGround: [0.035, 0.04, 0.06],
          skyIntensity: 1.5,
          seaDeep: [0.0014, 0.005, 0.014],
          white: 0.42,
        }
      : k
);

/**
 * A place whose clock keeps a time zone (the Andrea Doria's night off
 * Nantucket: Eastern Daylight Time): its latitude, longitude (+ east),
 * the zone's offset from UTC (hours) and the date of her first day.
 */
export interface ZonePlace {
  latDeg: number;
  lonDeg: number;
  utcOffsetH: number;
  date: { year: number; month: number; day: number };
}

/**
 * The sun at a clock time (seconds after midnight on her first day, zone
 * time; later days past 86,400) at `place`, worked out (`sunPositionInto`,
 * NOAA's), written into `out`. No allocation.
 */
export function zoneSunInto(
  place: ZonePlace,
  clockS: number,
  out: SunAngles
): SunAngles {
  const { year, month, day } = place.date;
  const utcMs =
    Date.UTC(year, month - 1, day) + (clockS - place.utcOffsetH * 3600) * 1000;
  return sunPositionInto(place.latDeg, place.lonDeg, utcMs, out);
}

/**
 * A story's days at a zone-time place (the Andrea Doria's): her sun
 * worked out there, the Gulf's keys (night, blue hour, sunrise, golden
 * hour, day), and her sea fog when she has one.
 */
export function zoneDays(
  place: ZonePlace,
  fog?: DaysFog,
  moonlit = false
): DaysSky {
  return {
    sunInto: (clockS, out) => zoneSunInto(place, clockS, out),
    keys: moonlit ? MOONLIT_KEYS : DAYS_KEYS,
    dayFrom: GULF_DAYS.dayFrom,
    dayTo: GULF_DAYS.dayTo,
    ...(fog ? { fog } : {}),
  };
}

/**
 * Her clock at the sim's `realT` (seconds after midnight on her first
 * day; past 86,400 on later days): `clockStartS` plus her story clock.
 */
export function daysClockS(
  spec: Pick<ShipSpec, "clockStartS" | "clockLapse">,
  realT: number
): number {
  return spec.clockStartS + storyClockS(spec, realT);
}
