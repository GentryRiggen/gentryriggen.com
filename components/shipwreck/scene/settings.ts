import { Color, LinearSRGBColorSpace } from "three";
import type { WreckId } from "@/lib/shipwreck/ships/types";
import { resolveTime, type TimeId } from "@/lib/shipwreck/times";
import { PIER88_HEADING_DEG } from "./pierLayout";
import { STOCKHOLM_PLACE } from "./stockholmLayout";

/**
 * Each ship's scene: the hour, the sun, the fog above and below the sea,
 * the coast and the iceberg. The Titanic's night is exactly 1.0's (its
 * constants live here and the scene reads them); the Lusitania's afternoon
 * is 2:10 PM on 7 May 1915, about 11 nautical miles south of the Old Head
 * of Kinsale, with the sun worked out for the place and the hour; the
 * Carpathia's morning is 9:15 AM on 17 July 1918 at her wreck, west of
 * Fastnet, on the same daylight pipeline in her own colours; the
 * Britannic's morning is 8:12 AM on 21 November 1916 in the Kea Channel.
 */

export interface SunAngles {
  /** Degrees above the horizon. */
  elevationDeg: number;
  /** True bearing, degrees clockwise from north. */
  azimuthDeg: number;
}

/** A linear RGB colour (as three.js `setRGB` in the linear space). */
export type LinearRGB = readonly [number, number, number];

/**
 * A daylight scene's colours and haze where a ship's differ from the
 * Lusitania's afternoon (`LUSITANIA_DAYLIGHT`, the 1.1 values the scene
 * kept as constants). Visual only: the sim's water is calm.
 */
export interface DaylightLook {
  /** The sky overhead, and the high sky the sea reflects (linear). */
  zenith: LinearRGB;
  /** The haze's exp² density over the sea (1/m). */
  hazeDensity: number;
  /** The sea's body, its sunlit scatter and the light seen under it (linear). */
  seaDeep: LinearRGB;
  seaScatter: LinearRGB;
  seaUnder: LinearRGB;
  /** Under water: the colour toward the floor (sRGB hex). */
  deepWater: string;
  /** Under water: the exp² density just under the surface and at the floor. */
  underDensity: readonly [number, number];
  /** The sun's colour under water (sRGB hex). */
  sunUnder: string;
  /** The shafts of sunlight under water (linear, additive). */
  shafts: LinearRGB;
  /** The floor's tint over its sand texture (sRGB hex). */
  floor: string;
  /** The sunlight's ripples on the floor (emissive strength at the top). */
  caustics: number;
  /** The sun (a directional light) above the water: colour and strength. */
  sunColor: number;
  sunIntensity: number;
  /**
   * The sky light (the "skylight" hemisphere) above the water: sky and
   * ground colours and strength. A low morning sun leaves the side away
   * from it in shade; a stronger fill, with light off the sea from below,
   * keeps her shaded side's paint reading (the Britannic branch's
   * `DayLook` uses the same names).
   */
  skyColor: number;
  skyGround: number;
  skyIntensity: number;
  /**
   * The sea's ripple strength (the shader's slope scale; the Lusitania's
   * calm afternoon 0.34). Missing: 0.34. A look only: the sea stays flat.
   */
  ripple?: number;
  /**
   * Broken cloud in the day sky: the share of it covered (0–1). Missing:
   * a clear sky (the Lusitania's and the Britannic's programs unchanged).
   */
  clouds?: number;
  /**
   * Small whitecaps on the sea: the share of the surface white at any
   * moment (Beaufort 4, "fairly frequent white horses", a few percent).
   * Missing: none. A look only.
   */
  whitecaps?: number;
  /**
   * How much of the high tier's planar reflection (the ship, the clouds)
   * the sea shows over its own sky gradient, 0–1. A moderate sea's
   * ripples break a mirror image up. Missing: all of it (1.1's).
   */
  mirror?: number;
  /**
   * A river's surface flow (m/s): the ripples and silt streaks drift this
   * fast toward −x (her stern: she lies bow upstream). A look only: the
   * sim has no current. Missing: still water.
   */
  flowMs?: number;
  /**
   * A sheltered lake (the $1 Yacht's quarry): the breeze's fine ripples and
   * no swell, and water clear enough to see into, this opaque looking
   * straight down (0–1; toward the far shore it is a mirror). Missing: the
   * sea.
   */
  lake?: number;
  /**
   * The lake's own depth (m), which `underDensity` is for: grown deeper
   * for a bigger ship, its water thins by as much, so she is as easy to
   * see across it. Missing: `underDensity` as it is.
   */
  clearToM?: number;
}

/** The Lusitania's afternoon (1.1's constants, written out once). */
export const LUSITANIA_DAYLIGHT: DaylightLook = {
  zenith: [0.045, 0.16, 0.55],
  hazeDensity: 0.000027,
  seaDeep: [0.008, 0.036, 0.05],
  seaScatter: [0.012, 0.05, 0.05],
  seaUnder: [0.22, 0.5, 0.44],
  deepWater: "#0c3a33",
  underDensity: [0.0085, 0.0125],
  sunUnder: "#9fe0cf",
  shafts: [0.55, 0.85, 0.7],
  floor: "#c8bc9e",
  caustics: 0.12,
  sunColor: 0xfff0d8,
  sunIntensity: 4,
  skyColor: 0xa9c8ee,
  skyGround: 0x2f4a4c,
  skyIntensity: 0.75,
};

export interface SceneSettings {
  /**
   * "afternoon" is the daylight pipeline (the Lusitania's afternoon, and
   * the Carpathia's morning: the name is 1.1's, kept so the other ships'
   * settings do not move): the sun from `sun`, the day sky, the sunlit sea.
   * "storm-dusk" (the Fitzgerald): a November storm from grey late
   * afternoon to black night (`storm.ts`): no sun disc, the light from
   * `stormDaylight`, the sea from her track's storm. "morning" (the
   * Britannic): drawn like the afternoon (`isDaylit`) with its own sun,
   * sea, coast and water (`DAY_LOOKS.morning`). "days" (the Carnival
   * Triumph): days and nights from her story clock (`days.ts`), the sky,
   * sun, haze, sea and her lights ramped each frame (not `isDaylit`).
   */
  timeOfDay: "night" | "afternoon" | "storm-dusk" | "morning" | "days";
  sun: SunAngles | null;
  /** The haze at the horizon above the sea (sRGB hex). */
  fog: string;
  /** The water's colour just under the surface (sRGB hex). */
  underwaterFog: string;
  coast: boolean;
  iceberg: boolean;
  /** Her true heading at the first event (the scene's +x), degrees. */
  headingDeg?: number;
  /** The sea drawn from her track's storm (`SimTrack.storm`), no mirror. */
  storm?: true;
  /** Snow squalls drifting on the wind (`snowAt`). */
  snow?: true;
  /** Daylight colours of her own (missing: `LUSITANIA_DAYLIGHT`). */
  daylight?: DaylightLook;
  /** Her convoy on the horizon, scattering after the hit (`convoyMotion.ts`). */
  convoy?: true;
  /**
   * A night's moon (the Concordia's): the place and the UTC of her first
   * event; the sky works it out for the shown clock (`moonPosition`),
   * under the horizon until it rises. Missing: a moonless night.
   */
  moon?: { latDeg: number; lonDeg: number; utcMs: number };
  /**
   * A night sea's ripple strength (the shader's slope; the Titanic's glassy
   * sea 0.18). Missing: 0.18. A look only: the sim's water is still.
   */
  chop?: number;
  /** A night sky's thin cloud: the share of it covered (0–1). Missing: clear. */
  clouds?: number;
  /**
   * A days scene's own sea and sky (`timeOfDay: "days"`, the Lexington's
   * Coral Sea): the sea's ripple strength, whitecaps and mirror share (as
   * `DaylightLook`'s), and fair-weather cumulus over it (the share of the
   * sky covered), dimming with the day's light. Missing: the Carnival
   * Triumph's calm, clear days (every other days scene unchanged).
   */
  daysSea?: {
    ripple?: number;
    whitecaps?: number;
    mirror?: number;
    clouds?: number;
  };
  /** Her wake follows her stern's path (the Britannic's turn for Kea). */
  wakePath?: true;
  /**
   * A storm's light pinned (0 night to 1 the grey afternoon) instead of
   * following the clock (`stormDaylight`): the time button's storm by day.
   */
  stormLight?: number;
  /**
   * A storm's light on her story's own clock (the Queen Mary's gale), in
   * place of the Fitzgerald's sun (`stormDaylight`): `from` (0 night to 1
   * the grey afternoon) at shown time `fromT`, easing to `to` at `toT`,
   * held either side. A pinned `stormLight` (the time button) wins.
   */
  stormDusk?: { fromT: number; toT: number; from: number; to: number };
  /**
   * The storm's overcast light on her above the water, as a share of the
   * Fitzgerald's (a look: the Fitzgerald's dark grey afternoon on Lake
   * Superior leaves a grey ship nearly black). Missing: 1.
   */
  overcast?: number;
  /**
   * A ship darkened at sea (wartime, the Queen Mary's 1942 crossing): no
   * light shows from her portholes, decks or floodlights in her story, at
   * any hour. Missing: lit as her hour has it.
   */
  darkened?: true;
  /** A daylit scene's look of its own (the time button's sunset). */
  dayLook?: DayLook;
  /**
   * A storm's sea under a clear, starlit sky (the Poseidon's): the night
   * sky's stars (`Sky`, moonless) over the storm's waves, starlight in
   * place of the overcast, no snow haze. Only at night: the time button's
   * storm by day drops it (the grey overcast). Missing: the overcast.
   */
  stars?: true;
  /**
   * A storm by moonlight (the time button's "The storm at night", 1.53,
   * `STORM_NIGHT` in storm.ts): the overcast's light pinned dark, the
   * moon's glow through the cloud, a blue moonlight on her, bright white
   * water, and lightning now and then. Missing: the overcast (or `stars`).
   */
  moonlit?: true;
  /**
   * Fog on the water at night (the Empress's on the St. Lawrence): the
   * night's fog above the water pushed in to `visibilityM` (`mistDensity`),
   * in the colour `fog`, the sky drawn as the fog (no stars through it)
   * and the sea mirroring it. Night only; the time button's other hours
   * drop it. Missing: the clear night.
   */
  mist?: { visibilityM: number };
  /**
   * Days and nights at a polar place (the Endurance's, `polarDays.ts`):
   * her sun worked out from this latitude and longitude and her story's
   * date (`clockDate`) on her clock. Missing: the Gulf's (`days.ts`).
   */
  polar?: { latDeg: number; lonDeg: number };
  /**
   * Days and nights at a place whose clock keeps a time zone (the Andrea
   * Doria's, off Nantucket on Eastern Daylight Time): her sun worked out
   * from it for her clock (`zoneDays`). Missing: the Gulf's or `polar`'s.
   */
  place?: {
    latDeg: number;
    lonDeg: number;
    utcOffsetH: number;
    date: { year: number; month: number; day: number };
  };
  /** Moonlight on her nights (`"days"` with a `place`; `MOONLIT_KEYS`). */
  moonNights?: true;
  /**
   * Fog over the sea that thins on her clock (`"days"` only; the Andrea
   * Doria's night, `applyDaysFog`): its night colour (sRGB hex) and how
   * far one sees through it (m) at clock times (seconds after midnight
   * on her first day), clear after the last. Missing: no fog.
   */
  seaFog?: {
    color: string;
    visibility: readonly (readonly [number, number])[];
  };
  /**
   * Her lifeboats hang plumb from their davit heads as she lies over and
   * go down their falls to the sea clear of her low side (`plumbBoats.ts`;
   * the Andrea Doria's night). Missing: straight down her side.
   */
  boatsPlumb?: true;
  /**
   * The pack ice (the Endurance's story, `PackIce`): white floes to the
   * horizon over the sea, cut away where she floats and where leads open.
   * Her place: it stays at every hour of the time button.
   */
  ice?: true;
}

/**
 * The share of a far object's contrast fog leaves at the visibility
 * distance (2%: ours, the eye's threshold; meteorology's optical range
 * takes 5%).
 */
export const MIST_CONTRAST = 0.02;

/**
 * The exp² fog density (1/m) at which a dark object `visibilityM` off
 * keeps `MIST_CONTRAST` of its contrast: e^-(dV)² = 0.02.
 */
export function mistDensity(visibilityM: number): number {
  return Math.sqrt(-Math.log(MIST_CONTRAST)) / Math.max(1, visibilityM);
}

// --- The night of 14–15 April 1912 (1.0's constants).

/** The sky's colour at the horizon (linear), so the sea fades into it. */
export const NIGHT_FOG = new Color().setRGB(
  0.014,
  0.0195,
  0.032,
  LinearSRGBColorSpace
);
/** Just under the surface, and deep down. */
export const NIGHT_SEA_FOG = new Color(0x02121c);
export const NIGHT_DEEP_FOG = new Color(0x020a14);

/**
 * The fog the Storstad came out of (spec R13, ours: the inquiry has the
 * two ships losing each other's lights in it a few minutes before the
 * blow [Inq2], no distance): 600 m to the last trace of a dark hull
 * (`mistDensity`), so a ship 150 m off is about a fifth lost and the whole
 * Empress reads from the story's cameras (100–260 m off). Its colour (sRGB
 * hex) is the clear night's horizon lifted a little, as the ships' own
 * lights would light the fog round them. Tuned on screenshots.
 */
export const EMPRESS_MIST = { visibilityM: 600, color: "#262b31" } as const;

/**
 * Where and when the Stockholm struck the Andrea Doria (spec R2, R10):
 * 40°30′ N 69°53′ W, off Nantucket [Hal] [WP-AD], at 11:10 PM on 25 July
 * 1956 by her clock, read as Eastern Daylight Time (UTC−4, the clocks of
 * New York, where both ships were bound or from). The sun's top edge
 * then rises at about 5:31 AM (`zoneSunInto`: its centre crosses the
 * horizon at 5:34), dawn's first light from about 4:30 and the light of
 * day (the sun 6° down) at 5:00. Her heading at the blow: 254° true,
 * swinging hard to port [Hal], the scene's +x.
 */
export const DORIA_PLACE = {
  latDeg: 40.5,
  lonDeg: -(69 + 53 / 60),
  utcOffsetH: -4,
  date: { year: 1956, month: 7, day: 25 },
  headingDeg: 254,
} as const;

/**
 * The Queen Elizabeth's place, as the Seawise University (README "The
 * Queen Elizabeth's day and night in Hong Kong"): Victoria Harbour's
 * western anchorage off Tsing Yi [ZOL], about 22.33° N, 114.11° E, Hong
 * Kong Time (UTC+8; no summer time in January), Sunday 9 January 1972.
 * Moored at a buoy her bow lies into the north-east monsoon (ours: the
 * winter wind; 30–60°).
 */
export const HONG_KONG_PLACE = {
  latDeg: 22.33,
  lonDeg: 114.11,
  utcOffsetH: 8,
  date: { year: 1972, month: 1, day: 9 },
  headingDeg: 45,
} as const;

/**
 * Where the USS Lexington burned and sank, 8 May 1942: 15° 15′ S 155° 35′ E
 * in the Coral Sea [WP]. Her clock is the task force's zone time, UTC+11
 * (ours: the zone her reports keep is not printed in our sources, and +11
 * puts the sunset at about six, the dusk round Phelps's torpedoes and the
 * dark when she sank, as the accounts tell it). Her heading at the attack
 * (ours): south-east into the trade wind, as a carrier flying planes
 * steers.
 */
export const CORAL_SEA_PLACE = {
  latDeg: -15.25,
  lonDeg: 155.58,
  utcOffsetH: 11,
  date: { year: 1942, month: 5, day: 8 },
  headingDeg: 135,
} as const;

/**
 * Where the Felicity Ace burned (the scene's sun): about 90 nautical miles
 * south-west of Faial in the Azores [WP] (37.5° N 30.3° W, ours from
 * that), Azores winter time (UTC−1), her first morning 16 February 2022,
 * heading west for North America (270°: ours).
 */
export const AZORES_PLACE = {
  latDeg: 37.5,
  lonDeg: -30.3,
  utcOffsetH: -1,
  date: { year: 2022, month: 2, day: 16 },
  headingDeg: 270,
} as const;

/** Seconds after midnight on 25 July 1956 of a time on her night. */
function doriaClock(h: number, m = 0): number {
  return (h < 12 ? 24 + h : h) * 3600 + m * 60;
}

/**
 * The fog she ran through (spec R10, ours: no account measures it): the
 * Empress's 600 m and colour round the blow and for the first hours;
 * thinning from about half past midnight, so the Île de France reads lit
 * up 1.2 km off when she comes up at about 2 AM (3.5 km: a dark hull
 * there keeps about a third of its contrast, her lights more); a haze by
 * dawn, and gone by half past five, the morning clear for the capsize
 * (the photographs from the air that morning show her plainly). Between
 * the times, log-interpolated (`fogVisibilityM`).
 */
export const DORIA_SEA_FOG = {
  color: "#262b31",
  visibility: [
    [doriaClock(23, 10), 600],
    [doriaClock(0, 30), 600],
    [doriaClock(1, 30), 1500],
    [doriaClock(2), 3500],
    [doriaClock(3, 30), 8000],
    [doriaClock(5, 30), 20000],
  ],
} as const;

/** The Fitzgerald's course for Whitefish Point, true (USCG, NTSB). */
export const FITZGERALD_HEADING_DEG = 141;

// --- The afternoon of 7 May 1915.

/**
 * Where and when the torpedo struck: about 11 nautical miles south of the
 * Old Head of Kinsale, 2:10 PM. The scene's origin is her position at the
 * hit, not her wreck (51°25′ N, 8°33′ W): she ran on about 3.8 km to the
 * east before she went down, so the hit lies about 0.055° of longitude
 * west of it. Her 2:10 PM is GMT: U-20's log gives the hit at 15:10
 * Central European Time, which is 14:10 GMT. (Had her clocks kept Dublin
 * Mean Time, 25 minutes behind, 2:10 PM would be 14:35 GMT and the sun
 * about 47.4° up at 226.8°.)
 */
export const LUSITANIA_HIT = {
  latDeg: 51.419,
  lonDeg: -8.603,
  utcMs: Date.UTC(1915, 4, 7, 14, 10),
  /**
   * S 87° E: the course she had come back to after taking her bearing on
   * the Old Head (Mersey inquiry), so the coast lies on her port beam.
   */
  headingDeg: 93,
} as const;

// --- The afternoon of 20 September 1911.

/**
 * Where and when HMS Hawke struck the Olympic: off Cowes near the Prince
 * Consort Shoal buoy [WB] (Wootton Bridge Historical, cited in
 * `lib/shipwreck/ships/olympic.ts`) (about 50°46.4′ N 1°17.6′ W), at 12:46 PM
 * (R2). Her clock is GMT: British Summer Time began in 1916. The sun is
 * then about 40° up, a little west of south.
 */
export const OLYMPIC_HIT = {
  latDeg: 50.773,
  lonDeg: -1.293,
  utcMs: Date.UTC(1911, 8, 20, 12, 46),
  /**
   * About E by S: she had rounded the Bramble buoy "to head eastwards
   * down the Solent" for Spithead [WB]; the channel off Cowes runs about
   * 100° (ours). The Hawke, bound for Portsmouth, came up on her
   * starboard side, the south, with the sun behind her.
   */
  headingDeg: 100,
} as const;

// --- The morning of 17 July 1918.

/**
 * Where and when the first torpedo struck the Carpathia: her wreck's
 * surveyed position, 49°30.03′ N 10°43.04′ W (cunardshipwrecks.com dive
 * data; spec R6: the Snowdrop's, uboat.net's and GOL's positions are in
 * the sim README), at 9:15 AM read as British Summer Time (GMT+1, in force
 * in 1918): 08:15 GMT. The sun is then about 30° up, due east. (Read as
 * GMT, 9:15 AM would put it about 39.6° up at 104°.) She sank about 500 m
 * east of where she was struck, close enough for one place.
 */
export const CARPATHIA_HIT = {
  latDeg: 49 + 30.03 / 60,
  lonDeg: -(10 + 43.04 / 60),
  utcMs: Date.UTC(1918, 6, 17, 8, 15),
  /**
   * Due west: bound for Boston from Liverpool, zig-zagging with what was
   * left of convoy OL 24 (no source gives her course; ours). The great
   * circle to Boston leaves the place at about 284°, the rhumb line at
   * about 260°; 270° lies between, so her port side, where the torpedoes
   * struck, faces south and the morning sun is nearly astern.
   */
  headingDeg: 270,
} as const;

/** Degrees and radians. */
const RAD = Math.PI / 180;

/**
 * The sun's place in the sky (NOAA's solar position algorithm, from Meeus;
 * good to about 0.01° for these centuries; no refraction).
 * `lonDeg` is + east.
 */
export function sunPosition(
  latDeg: number,
  lonDeg: number,
  utcMs: number
): SunAngles {
  return sunPositionInto(latDeg, lonDeg, utcMs, {
    elevationDeg: 0,
    azimuthDeg: 0,
  });
}

/** As `sunPosition`, written into `out` (no allocation: per frame). */
export function sunPositionInto(
  latDeg: number,
  lonDeg: number,
  utcMs: number,
  out: SunAngles
): SunAngles {
  const jd = utcMs / 86400000 + 2440587.5;
  const T = (jd - 2451545) / 36525;
  const L0 =
    (((280.46646 + T * (36000.76983 + T * 0.0003032)) % 360) + 360) % 360;
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const Mr = M * RAD;
  const C =
    Math.sin(Mr) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
    Math.sin(2 * Mr) * (0.019993 - 0.000101 * T) +
    Math.sin(3 * Mr) * 0.000289;
  const omega = (125.04 - 1934.136 * T) * RAD;
  const lambda = (L0 + C - 0.00569 - 0.00478 * Math.sin(omega)) * RAD;
  const eps0 =
    23 +
    (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const eps = (eps0 + 0.00256 * Math.cos(omega)) * RAD;
  const decl = Math.asin(Math.sin(eps) * Math.sin(lambda));
  const y = Math.tan(eps / 2) ** 2;
  const L0r = L0 * RAD;
  const eotMin =
    (4 / RAD) *
    (y * Math.sin(2 * L0r) -
      2 * e * Math.sin(Mr) +
      4 * e * y * Math.sin(Mr) * Math.cos(2 * L0r) -
      0.5 * y * y * Math.sin(4 * L0r) -
      1.25 * e * e * Math.sin(2 * Mr));
  const minutes = (((utcMs / 60000) % 1440) + 1440) % 1440;
  const solarMin = minutes + eotMin + 4 * lonDeg;
  const hourAngle = (solarMin / 4 - 180) * RAD;
  const lat = latDeg * RAD;
  const cosZen =
    Math.sin(lat) * Math.sin(decl) +
    Math.cos(lat) * Math.cos(decl) * Math.cos(hourAngle);
  const zen = Math.acos(Math.max(-1, Math.min(1, cosZen)));
  const az =
    Math.atan2(
      Math.sin(hourAngle),
      Math.cos(hourAngle) * Math.sin(lat) - Math.tan(decl) * Math.cos(lat)
    ) /
      RAD +
    180;
  out.elevationDeg = 90 - zen / RAD;
  out.azimuthDeg = ((az % 360) + 360) % 360;
  return out;
}

/**
 * A direction given as a true bearing and elevation, in the scene's axes:
 * x along her heading at the first event, y up, z to starboard.
 */
export function sunDirection(
  sun: SunAngles,
  headingDeg: number
): [number, number, number] {
  return sunDirectionInto(sun, headingDeg, [0, 0, 0]);
}

/** As `sunDirection`, written into `out` (no allocation). */
export function sunDirectionInto(
  sun: SunAngles,
  headingDeg: number,
  out: [number, number, number]
): [number, number, number] {
  const rel = (sun.azimuthDeg - headingDeg) * RAD;
  const el = sun.elevationDeg * RAD;
  out[0] = Math.cos(rel) * Math.cos(el);
  out[1] = Math.sin(el);
  out[2] = Math.sin(rel) * Math.cos(el);
  return out;
}

// --- The morning of 21 November 1916.

/**
 * Where and when the mine went off: the scene's origin is her place at
 * 8:12 AM, worked back from her wreck (37°42′05″ N 24°17′02″ E [WP]) along
 * her track (the sim's real run: 4.2 km to the east-north-east, most of
 * it after her turn), which puts the mine about 3.8 nautical miles
 * N 70° W of Port St Nikolo light (sim README, "Her run for Kea":
 * [FI] 3 miles N 48° W, Divernet 4 nmi). Her clock is EET (UTC+2), as
 * the sources give it; `BRITANNIC_WRECK` is where she lies.
 */
export const BRITANNIC_MINE = {
  latDeg: 37.6886,
  lonDeg: 24.2388,
  utcMs: Date.UTC(1916, 10, 21, 6, 12),
  /** N 18° E: her course up the Kea Channel for Mudros (sim README). */
  headingDeg: 18,
} as const;
export const BRITANNIC_HEADING_DEG = BRITANNIC_MINE.headingDeg;
export const BRITANNIC_WRECK = { latDeg: 37.70139, lonDeg: 24.28389 } as const;

/**
 * Pearl Harbor at the alarm, 7:55 AM on 7 December 1941 [WP-A]: her berth
 * by Ford Island (21.364° N, 157.950° W). Hawaii's clock was then UTC
 * −10:30, so 7:55 AM is 18:25 UTC. Her heading is a ruling (R7, ours):
 * her bow to the south-west along Ford Island's south-east shore, the
 * island on her starboard side.
 */
export const PEARL_HARBOR = {
  latDeg: 21.3649,
  lonDeg: -157.95,
  utcMs: Date.UTC(1941, 11, 7, 18, 25),
  headingDeg: 225,
} as const;

// --- The night of 13 January 2012 (the Costa Concordia).

/**
 * Where and when she struck Le Scole: off Isola del Giglio's east coast,
 * 42.36° N 10.92° E, at 21:45:07 CET (20:45:07 UTC) [MIT §3], on a
 * heading of 350° (the sim's +x: lib/shipwreck/ships/concordia.ts).
 */
export const CONCORDIA_NIGHT = {
  latDeg: 42.36,
  lonDeg: 10.92,
  utcMs: Date.UTC(2012, 0, 13, 20, 45, 7),
  headingDeg: 350,
} as const;

/** The moon's place in the sky, with how much of its disc is lit. */
export interface MoonAngles extends SunAngles {
  /** 0 (new) to 1 (full). */
  lit: number;
}

/**
 * The moon's place in the sky: the Astronomical Almanac's low-precision
 * lunar formulas (ecliptic longitude, latitude and parallax from their
 * six, four and five largest terms; about 0.3° over this century), to
 * right ascension and declination, then altitude and azimuth with the
 * parallax taken off (topocentric; no refraction). The lit share from the
 * moon's elongation from the sun (`sunPosition`'s ecliptic longitude).
 * Checked against timeanddate.com's moonrise for Rome on 13 January
 * 2012 (21:59 CET at 91°, 83.9% lit): settings.test.ts.
 */
export function moonPosition(
  latDeg: number,
  lonDeg: number,
  utcMs: number
): MoonAngles {
  return moonPositionInto(latDeg, lonDeg, utcMs, {
    elevationDeg: 0,
    azimuthDeg: 0,
    lit: 0,
  });
}

const moonMemo = {
  lat: NaN,
  lon: NaN,
  utcMs: NaN,
  out: { elevationDeg: 0, azimuthDeg: 0, lit: 0 } as MoonAngles,
};

/**
 * A night's moon at `utcMs`, worked out once however many parts of the
 * scene ask in a frame (the sky, the sea, the light): the same object
 * each call, overwritten when the time moves. Read it, do not keep it.
 */
export function moonAt(
  moon: { latDeg: number; lonDeg: number },
  utcMs: number
): MoonAngles {
  const m = moonMemo;
  if (m.utcMs !== utcMs || m.lat !== moon.latDeg || m.lon !== moon.lonDeg) {
    moonPositionInto(moon.latDeg, moon.lonDeg, utcMs, m.out);
    m.utcMs = utcMs;
    m.lat = moon.latDeg;
    m.lon = moon.lonDeg;
  }
  return m.out;
}

/** As `moonPosition`, written into `out` (no allocation). */
export function moonPositionInto(
  latDeg: number,
  lonDeg: number,
  utcMs: number,
  out: MoonAngles
): MoonAngles {
  const jd = utcMs / 86400000 + 2440587.5;
  const T = (jd - 2451545) / 36525;
  const s = (d: number) => Math.sin(d * RAD);
  const c = (d: number) => Math.cos(d * RAD);
  const lam =
    218.32 +
    481267.881 * T +
    6.29 * s(135.0 + 477198.87 * T) -
    1.27 * s(259.3 - 413335.36 * T) +
    0.66 * s(235.7 + 890534.22 * T) +
    0.21 * s(269.9 + 954397.74 * T) -
    0.19 * s(357.5 + 35999.05 * T) -
    0.11 * s(186.5 + 966404.03 * T);
  const beta =
    5.13 * s(93.3 + 483202.02 * T) +
    0.28 * s(228.2 + 960400.89 * T) -
    0.28 * s(318.3 + 6003.15 * T) -
    0.17 * s(217.6 - 407332.21 * T);
  const par =
    0.9508 +
    0.0518 * c(135.0 + 477198.87 * T) +
    0.0095 * c(259.3 - 413335.36 * T) +
    0.0078 * c(235.7 + 890534.22 * T) +
    0.0028 * c(269.9 + 954397.74 * T);
  const eps = 23.439 - 0.013 * T;
  const l = c(beta) * c(lam);
  const m = c(eps) * c(beta) * s(lam) - s(eps) * s(beta);
  const n = s(eps) * c(beta) * s(lam) + c(eps) * s(beta);
  const ra = Math.atan2(m, l) / RAD;
  const dec = Math.asin(n) / RAD;
  const gmst = 280.46061837 + 360.98564736629 * (jd - 2451545);
  const H = gmst + lonDeg - ra;
  const alt = Math.asin(s(latDeg) * s(dec) + c(latDeg) * c(dec) * c(H)) / RAD;
  const az =
    Math.atan2(-s(H), Math.tan(dec * RAD) * c(latDeg) - s(latDeg) * c(H)) / RAD;
  // The sun's ecliptic longitude (as in sunPosition), for the phase.
  const M = 357.52911 + 35999.05029 * T;
  const sunLam =
    280.46646 + 36000.76983 * T + 1.914602 * s(M) + 0.019993 * s(2 * M);
  const elong = Math.acos(c(beta) * c(lam - sunLam));
  out.elevationDeg = alt - par * Math.cos(alt * RAD);
  out.azimuthDeg = ((az % 360) + 360) % 360;
  out.lit = (1 - Math.cos(elong)) / 2;
  return out;
}

/** A scene whose light follows the story clock through days and nights. */
export function isDays(s: Pick<SceneSettings, "timeOfDay">): boolean {
  return s.timeOfDay === "days";
}

/** Day scenes that are drawn in daylight (the afternoon and the morning). */
export function isDaylit(s: Pick<SceneSettings, "timeOfDay">): boolean {
  return s.timeOfDay === "afternoon" || s.timeOfDay === "morning";
}

/**
 * The colours and lights of a daylit scene (sRGB hex unless "linear"):
 * the afternoon's are the Lusitania's 1.1 constants exactly; the morning
 * is a low warm sun over the deep-blue Aegean, clear blue water and a
 * pale sand-and-mud floor.
 */
export interface DayLook {
  /** The haze above the sea (exp² density). */
  fogDensity: number;
  /** The water deep down (under-water fog toward the floor). */
  deepWater: number;
  sunColor: number;
  /** The sun's colour above the water (the afternoon's a touch paler). */
  warm: number;
  sunIntensity: number;
  /** The sun's colour under water. */
  sunUnder: number;
  skyColor: number;
  skyGround: number;
  /**
   * The sky light's strength above the water (the hemisphere): the
   * morning's is stronger, with light off the sea from below, so her
   * white hull reads white on its shaded side under a 10° sun.
   */
  skyIntensity: number;
  /** The sky dome: the sun's glow (linear) and the blue overhead. */
  skySun: [number, number, number];
  zenith: [number, number, number];
  /** A warm glow along the horizon under a low sun (linear; 0 none). */
  dawnGlow: [number, number, number];
  /** The sea shader (linear): deep, lit from within, under it. */
  seaDeep: [number, number, number];
  seaScatter: [number, number, number];
  seaUnder: [number, number, number];
  /** The floor's tint and its canvas base colour. */
  floorColor: number;
  floorBase: string;
  /** The light shafts and the caustics (linear). */
  shaft: [number, number, number];
  caustic: [number, number, number];
  /** The light shafts' strength. */
  shaftStrength: number;
}

export const DAY_LOOKS: Record<"afternoon" | "morning", DayLook> = {
  afternoon: {
    fogDensity: 0.000027,
    deepWater: 0x0c3a33,
    sunColor: 0xfff0d8,
    warm: 0xfff1dc,
    sunIntensity: 4,
    sunUnder: 0x9fe0cf,
    skyColor: 0xa9c8ee,
    skyGround: 0x2f4a4c,
    skyIntensity: 0.75,
    skySun: [1, 0.93, 0.82],
    zenith: [0.045, 0.16, 0.55],
    dawnGlow: [0, 0, 0],
    seaDeep: [0.008, 0.036, 0.05],
    seaScatter: [0.012, 0.05, 0.05],
    seaUnder: [0.22, 0.5, 0.44],
    floorColor: 0xc8bc9e,
    floorBase: "#a89a7c",
    shaft: [0.55, 0.85, 0.7],
    caustic: [0.7, 0.95, 0.8],
    shaftStrength: 0.16,
  },
  // 10° up: a warm, slightly gold sun; the Aegean's deep blue, the
  // clearest water of the four ships; a pale sand and grey mud floor.
  morning: {
    fogDensity: 0.000036,
    deepWater: 0x06244a,
    sunColor: 0xffdcb0,
    warm: 0xffdcb0,
    sunIntensity: 3.6,
    sunUnder: 0x9fd0f0,
    skyColor: 0xb4cbe8,
    skyGround: 0x7d8c9a,
    skyIntensity: 1.25,
    skySun: [1, 0.82, 0.6],
    zenith: [0.05, 0.15, 0.48],
    dawnGlow: [0.32, 0.17, 0.06],
    seaDeep: [0.004, 0.02, 0.07],
    seaScatter: [0.006, 0.03, 0.08],
    seaUnder: [0.16, 0.42, 0.62],
    floorColor: 0xd2cab6,
    floorBase: "#b4aa94",
    shaft: [0.5, 0.75, 0.95],
    caustic: [0.7, 0.85, 1.0],
    shaftStrength: 0.14,
  },
};

/** A daylit scene's look (the afternoon's for the afternoon). */
export function dayLookOf(
  s: Pick<SceneSettings, "timeOfDay" | "dayLook">
): DayLook {
  if (s.dayLook) return s.dayLook;
  return s.timeOfDay === "morning" ? DAY_LOOKS.morning : DAY_LOOKS.afternoon;
}

/**
 * Sunset (the time button's, any ship): the morning's low-sun pipeline with
 * a redder sun, a warmer haze and a deep orange glow along the horizon.
 */
export const SUNSET_LOOK: DayLook = {
  ...DAY_LOOKS.morning,
  fogDensity: 0.00004,
  sunColor: 0xffb07a,
  warm: 0xffb07a,
  sunIntensity: 3,
  sunUnder: 0xc0b0a0,
  skyColor: 0xc8b4c8,
  skyGround: 0x6a5a5a,
  skyIntensity: 1.1,
  skySun: [1, 0.62, 0.34],
  zenith: [0.04, 0.08, 0.26],
  dawnGlow: [0.55, 0.2, 0.05],
  seaDeep: [0.006, 0.016, 0.05],
  seaScatter: [0.01, 0.022, 0.05],
  seaUnder: [0.16, 0.3, 0.42],
  shaft: [0.85, 0.6, 0.45],
  caustic: [0.95, 0.75, 0.6],
};

/**
 * Blackbeard's evening (the Queen Anne's Revenge's): the golden hour, the
 * sun a hand over the island; lighter and yellower than `SUNSET_LOOK`, the
 * inlet's water green over sand.
 */
export const GOLDEN_LOOK: DayLook = {
  ...DAY_LOOKS.morning,
  fogDensity: 0.00006,
  sunColor: 0xffb870,
  warm: 0xffc890,
  sunIntensity: 4.6,
  sunUnder: 0xe0d0a0,
  skyColor: 0xd9c6c4,
  skyGround: 0x9a7a58,
  skyIntensity: 1.9,
  skySun: [1.25, 0.66, 0.28],
  zenith: [0.09, 0.15, 0.36],
  dawnGlow: [0.85, 0.32, 0.06],
  seaDeep: [0.006, 0.03, 0.042],
  seaScatter: [0.014, 0.045, 0.042],
  seaUnder: [0.2, 0.42, 0.36],
  shaft: [0.9, 0.75, 0.5],
  caustic: [1, 0.86, 0.6],
};

/**
 * The kraken's evening (hers, ours): the sun gone into a bank of haze, the
 * light green and low, the sea near black and flat.
 */
export const KRAKEN_LOOK: DayLook = {
  ...GOLDEN_LOOK,
  fogDensity: 0.0022,
  sunColor: 0xd8a878,
  warm: 0xcaa884,
  sunIntensity: 2.1,
  skyColor: 0x8fa0a2,
  skyGround: 0x3c4a4a,
  skyIntensity: 1.35,
  skySun: [0.5, 0.33, 0.2],
  zenith: [0.035, 0.06, 0.075],
  dawnGlow: [0.11, 0.065, 0.035],
  seaDeep: [0.002, 0.009, 0.012],
  seaScatter: [0.004, 0.016, 0.017],
  seaUnder: [0.07, 0.17, 0.16],
  deepWater: 0x03110f,
  sunUnder: 0x7fa8a0,
};

const krakenCache = new WeakMap<SceneSettings, Map<number, SceneSettings>>();

/** Her evening as the kraken comes (cached: the same object each time).
 *  `k`: the kraken's size; the bigger, the farther off she is seen from,
 *  and the thinner the haze. */
export function krakenSettings(base: SceneSettings, k = 1): SceneSettings {
  let all = krakenCache.get(base);
  if (!all) krakenCache.set(base, (all = new Map()));
  let s = all.get(k);
  if (!s) {
    s = {
      ...base,
      fog: "#5e6763",
      underwaterFog: "#1d4f4b",
      dayLook: {
        ...KRAKEN_LOOK,
        fogDensity: KRAKEN_LOOK.fogDensity / k ** 0.85,
      },
    };
    all.set(k, s);
  }
  return s;
}

/** 6:45 PM local time at Topsail (Beaufort) Inlet, 34.69° N, 76.67° W, on
 *  21 June 1718 (10 June in England's calendar then): 23:51:40 UTC. */
const TOPSAIL_SUN = sunPosition(
  34.69,
  -76.67,
  Date.UTC(1718, 5, 21, 23, 51, 40)
);
/** In through the inlet: a little west of north (ours). */
export const TOPSAIL_HEADING_DEG = 350;

const round2 = (v: number) => Math.round(v * 100) / 100;
const HIT_SUN = sunPosition(
  LUSITANIA_HIT.latDeg,
  LUSITANIA_HIT.lonDeg,
  LUSITANIA_HIT.utcMs
);
const CARPATHIA_SUN = sunPosition(
  CARPATHIA_HIT.latDeg,
  CARPATHIA_HIT.lonDeg,
  CARPATHIA_HIT.utcMs
);

const HAWKE_SUN = sunPosition(
  OLYMPIC_HIT.latDeg,
  OLYMPIC_HIT.lonDeg,
  OLYMPIC_HIT.utcMs
);

const MINE_SUN = sunPosition(
  BRITANNIC_MINE.latDeg,
  BRITANNIC_MINE.lonDeg,
  BRITANNIC_MINE.utcMs
);

const PEARL_SUN = sunPosition(
  PEARL_HARBOR.latDeg,
  PEARL_HARBOR.lonDeg,
  PEARL_HARBOR.utcMs
);

/** 12:28 PM CST (18:28 UTC) on 13 November 2026 at the Thalia Street
 *  Wharf, New Orleans (29.94° N, 90.06° W). */
const THALIA_SUN = sunPosition(29.94, -90.06, Date.UTC(2026, 10, 13, 18, 28));

/**
 * Her bow's heading at the wharf, true (ours: the riverfront there runs
 * south-west to north-east, and she lay bow upstream, R2): the wharf and
 * the city on her starboard side to the north-west, the river and the
 * west bank to the south-east.
 */
export const THALIA_HEADING_DEG = 215;

/**
 * The Mississippi at New Orleans on a clear November midday (spec R12;
 * README "The American Heritage's afternoon"; colours ours, tuned on
 * screenshots against her photographs): a high sun 40° up, a pale blue
 * sky with a light city haze, and the river's silty brown-green water,
 * opaque a metre or two down (the sea's body, its scatter and the light
 * under it brown-green; the visibility under water about 6 m in the
 * scene, so the cameras' under-water views still show her: the dive's
 * own murk, 0.5 m, is its site's). A low-water river (R2): small chop
 * only, the ripples drifting downstream at about 0.3 m/s (a look; 0.6 kn
 * mean at Belle Chasse [USGS]), a faint mirror.
 */
export const THALIA_DAYLIGHT: DaylightLook = {
  zenith: [0.06, 0.18, 0.52],
  hazeDensity: 0.00014,
  seaDeep: [0.085, 0.07, 0.036],
  seaScatter: [0.1, 0.085, 0.04],
  seaUnder: [0.2, 0.18, 0.1],
  deepWater: "#1c1a10",
  underDensity: [0.3, 0.4],
  sunUnder: "#b8a878",
  shafts: [0.2, 0.18, 0.1],
  floor: "#4e4434",
  caustics: 0,
  sunColor: 0xfff4e4,
  sunIntensity: 3.8,
  skyColor: 0xb4cae6,
  skyGround: 0x7a7258,
  skyIntensity: 1.3,
  ripple: 0.3,
  mirror: 0.25,
  flowMs: 0.3,
};

/**
 * A late summer evening on the Missouri (the Arabia's): low warm sun, a
 * little cloud, and the brown water the river is known for ("the Big
 * Muddy"), sliding by. The wooded banks are her scene's.
 */
export const MISSOURI_DAYLIGHT: DaylightLook = {
  ...THALIA_DAYLIGHT,
  zenith: [0.045, 0.16, 0.5],
  hazeDensity: 0.00035,
  seaDeep: [0.105, 0.074, 0.036],
  seaScatter: [0.13, 0.092, 0.044],
  deepWater: "#2a2012",
  sunUnder: "#d0b078",
  floor: "#6a5638",
  sunColor: 0xffd9a0,
  sunIntensity: 4.2,
  skyColor: 0xb8c8de,
  skyGround: 0x8a744c,
  skyIntensity: 1.7,
  ripple: 0.24,
  mirror: 0.35,
  clouds: 0.1,
  flowMs: 0.8,
};

/** 5:15 PM by the sun near Parkville, Missouri (39.19° N, 94.68° W) on
 *  5 September 1856: 23:33:43 UTC. */
const PARKVILLE_SUN = sunPosition(
  39.19,
  -94.68,
  Date.UTC(1856, 8, 5, 23, 33, 43)
);
/** Up the river, a little north of west (ours). */
export const PARKVILLE_HEADING_DEG = 295;

/**
 * The Vasa's afternoon: 3:44:30 PM local time on 10 August 1628 (Julian,
 * Sweden's calendar then; 20 August Gregorian), read as local mean time at
 * Stockholm (18.07° E, 1 h 12 min ahead of Greenwich): 14:32:15 UTC. The
 * sun is then about 28° up in the west-south-west.
 */
const STOCKHOLM_SUN = sunPosition(
  STOCKHOLM_PLACE.latDeg,
  STOCKHOLM_PLACE.lonDeg,
  Date.UTC(1628, 7, 20, 14, 32, 15)
);

/**
 * Stockholm harbour on a sunny August afternoon (her R9; colours ours,
 * tuned on screenshots): a clear blue sky with a few small fair-weather
 * clouds, a warm sun, a light summer haze over the town; the harbour's
 * calm water (a light breeze: small ripples, a fair mirror), its
 * brackish Baltic water green-brown and murky a few metres down, over a
 * grey clay floor (her wreck lay in clay).
 */
export const STOCKHOLM_DAYLIGHT: DaylightLook = {
  zenith: [0.05, 0.17, 0.56],
  hazeDensity: 0.00009,
  seaDeep: [0.008, 0.03, 0.036],
  seaScatter: [0.012, 0.042, 0.04],
  seaUnder: [0.16, 0.3, 0.24],
  deepWater: "#0f2a20",
  underDensity: [0.04, 0.06],
  sunUnder: "#a8c8a0",
  shafts: [0.4, 0.6, 0.45],
  floor: "#4e4a40",
  caustics: 0.05,
  sunColor: 0xfff0d6,
  sunIntensity: 4,
  skyColor: 0xaac8ec,
  skyGround: 0x3a4a3c,
  skyIntensity: 0.95,
  ripple: 0.24,
  clouds: 0.16,
  mirror: 0.7,
};

/**
 * The $1 Yacht's morning (ours: the day she was launched is not
 * published): 10:00 AM EDT (14:00 UTC) in late April 2023, at the quarry
 * lake at Rolesville, North Carolina (35.9° N, 78.5° W): the sun about 41°
 * up, a little south of east.
 */
const QUARRY_SUN = sunPosition(35.9, -78.5, Date.UTC(2023, 3, 25, 14));
/**
 * Her bow's heading, true (ours): the sun over her starboard quarter, so
 * it lights her stern, her starboard side and the ledge's face.
 */
const QUARRY_HEADING_DEG = 350;

/**
 * A flooded quarry on a bright spring morning (her R8; colours ours, a
 * first pass, to be tuned on screenshots with her scene): a clear blue
 * sky with a few small clouds, flat calm fresh water (hardly a ripple,
 * nearly a mirror), clear and blue-green, the light reaching her pale
 * rock floor 10.7 m down.
 */
export const QUARRY_DAYLIGHT: DaylightLook = {
  zenith: [0.05, 0.18, 0.58],
  hazeDensity: 0.00004,
  seaDeep: [0.008, 0.052, 0.056],
  seaScatter: [0.014, 0.078, 0.07],
  seaUnder: [0.24, 0.56, 0.48],
  deepWater: "#12504a",
  underDensity: [0.014, 0.022],
  sunUnder: "#b4ecd8",
  shafts: [0.5, 0.85, 0.72],
  floor: "#b4ad96",
  caustics: 0.16,
  sunColor: 0xfff2dc,
  sunIntensity: 4,
  skyColor: 0xb0d0f0,
  skyGround: 0x4a5c48,
  skyIntensity: 0.95,
  ripple: 0.6,
  clouds: 0.1,
  mirror: 0.82,
  lake: 0.68,
  clearToM: 10.7,
};

/**
 * The hottest afternoon ever (the Ice Cream Ship's; ours): a deep blue
 * sky, a high sun and a warm turquoise lagoon over pale sand.
 */
export const LAGOON_DAYLIGHT: DaylightLook = {
  ...LUSITANIA_DAYLIGHT,
  zenith: [0.05, 0.24, 0.7],
  hazeDensity: 0.00002,
  seaDeep: [0.006, 0.12, 0.14],
  seaScatter: [0.012, 0.17, 0.165],
  seaUnder: [0.24, 0.62, 0.58],
  deepWater: "#0f6f74",
  underDensity: [0.007, 0.011],
  sunUnder: "#bdf5ea",
  shafts: [0.6, 0.95, 0.85],
  floor: "#e6d9b4",
  caustics: 0.2,
  sunColor: 0xfff1d6,
  sunIntensity: 4.1,
  skyColor: 0xbfdcff,
  skyGround: 0x6aa6a4,
  skyIntensity: 1.15,
  ripple: 0.26,
  clouds: 0.07,
  mirror: 0.6,
};

export const SCENE_SETTINGS: Record<WreckId, SceneSettings> = {
  titanic: {
    timeOfDay: "night",
    sun: null,
    fog: `#${NIGHT_FOG.getHexString()}`,
    underwaterFog: `#${NIGHT_SEA_FOG.getHexString()}`,
    coast: false,
    iceberg: true,
  },
  // 12:46 PM on 20 September 1911 in the Solent off Cowes (spec R2,
  // R11): her own sun, about 40° up in the south (worked out above), the
  // Lusitania's afternoon colours and haze; no shore drawn (an Isle of
  // Wight is a follow-up), no rain (the squalls are a follow-up).
  olympic: {
    timeOfDay: "afternoon",
    sun: {
      elevationDeg: round2(HAWKE_SUN.elevationDeg),
      azimuthDeg: round2(HAWKE_SUN.azimuthDeg),
    },
    fog: "#bccddb",
    underwaterFog: "#2f7564",
    coast: false,
    iceberg: false,
    headingDeg: OLYMPIC_HIT.headingDeg,
  },
  lusitania: {
    timeOfDay: "afternoon",
    // About 50° up in the south-south-west (worked out above).
    sun: {
      elevationDeg: round2(HIT_SUN.elevationDeg),
      azimuthDeg: round2(HIT_SUN.azimuthDeg),
    },
    // A light haze over a calm sea; green, sunlit shallow water.
    fog: "#bccddb",
    underwaterFog: "#2f7564",
    coast: true,
    iceberg: false,
    headingDeg: LUSITANIA_HIT.headingDeg,
  },
  // 1:55 AM on 29 May 1914 off Rimouski (spec R13; README "The
  // Empress's foggy night"): the Titanic's night light under a bank of
  // fog that hides the stars, `EMPRESS_MIST` (a dark blue-grey a shade
  // lighter than the clear night's horizon, so both ships stand out
  // against it), a calm river (half the Titanic's glassy ripple), and
  // under it the estuary's dark green-grey water (ours) down to the mud
  // 40 m below.
  empress: {
    timeOfDay: "night",
    sun: null,
    fog: EMPRESS_MIST.color,
    underwaterFog: "#0a2224",
    coast: false,
    iceberg: false,
    chop: 0.1,
    mist: { visibilityM: EMPRESS_MIST.visibilityM },
  },
  // 3:30 PM to night on Lake Superior, 10 November 1975 (`storm.ts`): an
  // overcast with no sun disc, grey snow haze, cold dark fresh water.
  fitzgerald: {
    timeOfDay: "storm-dusk",
    sun: null,
    fog: "#6b7377",
    underwaterFog: "#1d302d",
    coast: false,
    iceberg: false,
    headingDeg: FITZGERALD_HEADING_DEG,
    storm: true,
    snow: true,
  },
  // 9:15 AM on 17 July 1918 in the open Atlantic west of Fastnet (spec
  // R6, R7): no land, the sun about 30° up in the east, a cloudy-bright
  // morning (the one photograph of her sinking shows broken grey cloud
  // and a moderate sea): a paler, greyer sky and a thicker haze than the
  // Lusitania's afternoon, a deep blue ocean, and under it blue water
  // darkening to her 150 m floor of grey-brown sand and mud (the survey
  // gives no colour: ours). Visual only: the sim's water is calm.
  carpathia: {
    timeOfDay: "afternoon",
    sun: {
      elevationDeg: round2(CARPATHIA_SUN.elevationDeg),
      azimuthDeg: round2(CARPATHIA_SUN.azimuthDeg),
    },
    fog: "#b3bcc4",
    underwaterFog: "#1e5a82",
    coast: false,
    iceberg: false,
    headingDeg: CARPATHIA_HIT.headingDeg,
    // The six others of the seven she led (R12), not at the low tier.
    convoy: true,
    daylight: {
      zenith: [0.11, 0.2, 0.42],
      hazeDensity: 0.000055,
      seaDeep: [0.004, 0.02, 0.06],
      seaScatter: [0.005, 0.026, 0.07],
      seaUnder: [0.12, 0.3, 0.52],
      deepWater: "#04121f",
      underDensity: [0.0062, 0.0082],
      sunUnder: "#a4cbe6",
      shafts: [0.45, 0.65, 0.9],
      floor: "#8e877b",
      // 150 m down the sun's ripples are all but gone.
      caustics: 0.035,
      // A 30° sun through broken cloud, nearly astern: a little softer
      // than the Lusitania's, and a brighter grey-blue sky fill with the
      // sea's light from below, so her dazzle reads black, white and grey
      // on her shaded port side, the sunlit side not washed out.
      sunColor: 0xfff1dc,
      sunIntensity: 3.6,
      skyColor: 0xc8d4e2,
      skyGround: 0x7c8d9a,
      skyIntensity: 1.5,
      // A fresh breeze over a moderate sea (R7): about twice the
      // Lusitania's ripple, breaking up the reflections.
      ripple: 0.75,
      // The sinking photograph's broken grey cloud and small whitecaps.
      clouds: 0.5,
      whitecaps: 0.03,
      // A moderate sea mirrors her and the clouds only faintly (the
      // sinking photograph's sea is grey and broken, no reflections).
      mirror: 0.2,
    },
  },
  // 8:12 AM in the Kea Channel, 21 November 1916: the sun 10° up in the
  // south-east (125°, worked out above), a light haze, clear blue water.
  britannic: {
    timeOfDay: "morning",
    sun: {
      elevationDeg: round2(MINE_SUN.elevationDeg),
      azimuthDeg: round2(MINE_SUN.azimuthDeg),
    },
    fog: "#c9d3dc",
    underwaterFog: "#1f6a9a",
    coast: true,
    iceberg: false,
    headingDeg: BRITANNIC_HEADING_DEG,
    wakePath: true,
  },
  // 21:45 on 13 January 2012 off Giglio (spec R23): the Titanic's night
  // look with the island close by, a light north-east chop (17 knots,
  // force 4 at most [MIT §3]: "partly cloudy"), a thin broken cloud, and
  // the waning moon rising in the east at about 22:05 (`moonPosition`),
  // lighting the sea away from the island. Under it, the Tyrrhenian's
  // dark blue water.
  concordia: {
    timeOfDay: "night",
    sun: null,
    fog: `#${NIGHT_FOG.getHexString()}`,
    underwaterFog: "#031a26",
    coast: true,
    iceberg: false,
    headingDeg: CONCORDIA_NIGHT.headingDeg,
    moon: {
      latDeg: CONCORDIA_NIGHT.latDeg,
      lonDeg: CONCORDIA_NIGHT.lonDeg,
      utcMs: CONCORDIA_NIGHT.utcMs,
    },
    chop: 0.4,
    clouds: 0.3,
  },
  // Just before midnight on New Year's Eve in the open North Atlantic
  // (spec R12; README, "The Poseidon's night"): the storm's pipeline held
  // at night (`stormLight: 0`), so the sea is her track's own waves (her
  // winter swell and the rogue wave's group, `StormSea`), under a clear
  // sky full of stars with no moon (a made-up date: none is worked out),
  // the 1.0 night's horizon haze, no coast, no iceberg, and under it the
  // deep Atlantic's dark blue water down to her 4,000 m floor.
  poseidon: {
    timeOfDay: "storm-dusk",
    sun: null,
    fog: `#${NIGHT_FOG.getHexString()}`,
    underwaterFog: "#04203a",
    coast: false,
    iceberg: false,
    storm: true,
    stormLight: 0,
    stars: true,
  },
  // 2:30 PM on 9 February 1942 into the night, at Pier 88 on the Hudson
  // (spec R3, R13; README "The Normandie's night at Pier 88"): the night
  // for the whole story (no day-to-night crossfade: a follow-up), lit by
  // the fire, the pier's lamps and the city. Her bow up Manhattan's cross
  // streets (119° true), a glassy slip (a look), a thin winter cloud over
  // the city's glow, and under the surface the Hudson's murky brown-green
  // water (ours) down to the mud 14 m below.
  normandie: {
    timeOfDay: "night",
    sun: null,
    fog: `#${NIGHT_FOG.getHexString()}`,
    underwaterFog: "#17231c",
    coast: false,
    iceberg: false,
    headingDeg: PIER88_HEADING_DEG,
    chop: 0.12,
    clouds: 0.45,
  },
  // 7:55 AM on 7 December 1941 in Pearl Harbor (R7; README "The
  // Arizona's morning"): a low morning sun in the east-south-east (worked
  // out above), the morning's warm light, scattered trade-wind cloud, calm
  // harbour water, and under it the harbour's green-grey water (ours) down
  // to the mud 13 m below. Ford Island, the Vestal and the planes are
  // `PearlHarbor` and `AirRaid`.
  arizona: {
    timeOfDay: "morning",
    sun: {
      elevationDeg: round2(PEARL_SUN.elevationDeg),
      azimuthDeg: round2(PEARL_SUN.azimuthDeg),
    },
    fog: "#cdd8e2",
    underwaterFog: "#2d5a52",
    coast: false,
    iceberg: false,
    headingDeg: PEARL_HARBOR.headingDeg,
  },
  // 12:28 PM on 13 November 2026 at the Thalia Street Wharf, New Orleans
  // (spec R12; README "The American Heritage's afternoon"): a clear
  // midday, her own sun about 40° up in the south (worked out above), her
  // bow upstream (`THALIA_HEADING_DEG`), the Mississippi's brown water
  // (`THALIA_DAYLIGHT`) over the river bed 7.6 m down at the wharf. The
  // wharf, the riverfront and the bridge are `ThaliaWharf`.
  heritage: {
    timeOfDay: "afternoon",
    sun: {
      elevationDeg: round2(THALIA_SUN.elevationDeg),
      azimuthDeg: round2(THALIA_SUN.azimuthDeg),
    },
    fog: "#c9d5df",
    underwaterFog: "#4a4228",
    coast: false,
    iceberg: false,
    headingDeg: THALIA_HEADING_DEG,
    daylight: THALIA_DAYLIGHT,
  },
  // The Carnival Triumph's five days (spec R4; README "The Carnival
  // Triumph's days"): days and nights from her story clock (`days.ts`:
  // sunrise about 06:25, sunset about 17:45, starlit moonless nights),
  // heading 314° at the fire [BMA]; her wake follows her drift and tow;
  // the Gulf's blue water. `sun` and `fog` are noon's (the per-frame
  // light replaces them).
  triumph: {
    timeOfDay: "days",
    sun: { elevationDeg: 49, azimuthDeg: 180 },
    fog: "#c4d4e2",
    underwaterFog: "#1f6a9a",
    coast: false,
    iceberg: false,
    headingDeg: 314,
    wakePath: true,
  },
  // The Endurance's month in the pack (spec R5, R9; README "The
  // Endurance's month in the ice"): days and nights from her story clock
  // under her own polar sun (`polarDays.ts`: 69° 6′ S 51° 18′ W, between
  // South's fixes of 24 and 27 October), the pack ice to the horizon
  // (`ice`). Her heading in the pack is ours (no source gives it): 15°,
  // so the late afternoon sun lights her port side. `sun` and `fog` are
  // noon's (the per-frame light replaces them).
  endurance: {
    timeOfDay: "days",
    sun: { elevationDeg: 34, azimuthDeg: 0 },
    fog: "#dfe8ee",
    underwaterFog: "#0f2f3c",
    coast: false,
    iceberg: false,
    headingDeg: 15,
    polar: { latDeg: -69.1, lonDeg: -51.3 },
    ice: true,
  },
  // The Andrea Doria's night off Nantucket (spec R10; README "The Andrea
  // Doria's night"): days and nights from her story clock under her own
  // sun (`DORIA_PLACE`, Eastern Daylight Time), the Gulf's keys (a
  // starless dark night, dawn about 5 AM, a clear summer morning), and
  // the sea fog of her night thinning to nothing by half past five
  // (`DORIA_SEA_FOG`). Her heading at the blow, 254° [Hal]; the open
  // Atlantic's blue-green water over the sand 75 m down. `sun` and `fog`
  // are the morning's (the per-frame light replaces them).
  doria: {
    timeOfDay: "days",
    sun: { elevationDeg: 45, azimuthDeg: 110 },
    fog: "#c4d4e2",
    underwaterFog: "#1d5a6a",
    coast: false,
    iceberg: false,
    headingDeg: DORIA_PLACE.headingDeg,
    place: {
      latDeg: DORIA_PLACE.latDeg,
      lonDeg: DORIA_PLACE.lonDeg,
      utcOffsetH: DORIA_PLACE.utcOffsetH,
      date: DORIA_PLACE.date,
    },
    seaFog: DORIA_SEA_FOG,
    boatsPlumb: true,
  },
  // The Queen Elizabeth's Sunday in Hong Kong harbour (README "The Queen
  // Elizabeth's day and night in Hong Kong"): days and nights from her
  // story clock under Hong Kong's winter sun (`HONG_KONG_PLACE`): the
  // fires break out in the late morning, dusk at about 6 PM, and she rolls
  // over in the dark small hours of Monday, lit by the fire and the city.
  // The harbour's green-grey water (ours) over the mud 15 m down. `sun`
  // and `fog` are the midday's (the per-frame light replaces them).
  elizabeth: {
    timeOfDay: "days",
    sun: { elevationDeg: 44, azimuthDeg: 180 },
    fog: "#c8d0d6",
    underwaterFog: "#2a4a44",
    coast: false,
    iceberg: false,
    headingDeg: HONG_KONG_PLACE.headingDeg,
    place: {
      latDeg: HONG_KONG_PLACE.latDeg,
      lonDeg: HONG_KONG_PLACE.lonDeg,
      utcOffsetH: HONG_KONG_PLACE.utcOffsetH,
      date: HONG_KONG_PLACE.date,
    },
    chop: 0.15,
    clouds: 0.35,
  },
  // 2:30 PM ship's time on a December afternoon in the mid North Atlantic,
  // some 700 miles from Scotland (her R6, R9; README "The Queen Mary's
  // gale"): the storm's pipeline under a low grey overcast, its light
  // falling from the grey afternoon toward dusk over her story
  // (`stormDusk`, a look: her story is minutes long, so the dark comes on
  // faster than the sun's) and lighter than the Fitzgerald's on her
  // (`overcast`, so her wartime grey reads grey, not black), the sea her
  // track's own (her gale and the giant wave's group, `StormSea`), a
  // grey-green horizon in the spray,
  // no snow, no coast. She sails darkened (a troopship in wartime: no
  // light shows). Under the surface the deep Atlantic's grey-blue water
  // down to her 3,000 m floor.
  mary: {
    timeOfDay: "storm-dusk",
    sun: null,
    fog: "#7f8a8c",
    underwaterFog: "#123447",
    coast: false,
    iceberg: false,
    storm: true,
    stormDusk: { fromT: -60, toT: 250, from: 1, to: 0.42 },
    overcast: 2.6,
    darkened: true,
  },
  // The Tokio Express's afternoon off Land's End, 13 February 1997 (README
  // "The Tokio Express's storm"): a grey winter gale by day, kept light
  // enough to see the toys; it brightens a little as the storm passes.
  tokio: {
    timeOfDay: "storm-dusk",
    sun: null,
    fog: "#8b979c",
    underwaterFog: "#1b4a5a",
    coast: false,
    iceberg: false,
    storm: true,
    stormDusk: { fromT: 0, toT: 120, from: 0.92, to: 1 },
    overcast: 2.6,
  },
  // 3:44 PM on Sunday 10 August 1628 in Stockholm harbour (her R6, R9;
  // README "The Vasa's afternoon"): a sunny, warm August afternoon, her
  // own sun about 28° up in the west-south-west (worked out above), a clear
  // sky with a few fair-weather clouds, calm water with cat's-paws, the
  // town, the bluffs and the islands round her (`StockholmHarbour`), and
  // under the surface the Baltic's green-brown brackish water down to the
  // clay 32 m below. Her heading east along Södermalm's shore
  // (`STOCKHOLM_PLACE`), so the sim's beam wind comes from about 190°.
  vasa: {
    timeOfDay: "afternoon",
    sun: {
      elevationDeg: round2(STOCKHOLM_SUN.elevationDeg),
      azimuthDeg: round2(STOCKHOLM_SUN.azimuthDeg),
    },
    fog: "#c9d6e2",
    underwaterFog: "#2a4433",
    coast: false,
    iceberg: false,
    headingDeg: STOCKHOLM_PLACE.headingDeg,
    daylight: STOCKHOLM_DAYLIGHT,
  },
  // The USS Lexington's day in the Coral Sea, 8 May 1942 (README "The
  // Lexington's day"): days and nights from her story clock under her own
  // sun (`CORAL_SEA_PLACE`): the planes come at about 11:20 under a high
  // sun, she burns all afternoon, the sun sets at about six and she sinks
  // in the dark at 19:52. "Clear, unlimited visibility and ceiling, few
  // clouds", the wind about 15 knots from the south-east [SHR]: scattered
  // tropical cumulus, a moderate trade-wind sea with a few whitecaps
  // (Beaufort 4), and under the surface the Coral Sea's warm deep blue
  // water (ours) down to her floor some 3,000 m below. `sun` and `fog`
  // are the midday's (the per-frame light replaces them).
  lexington: {
    timeOfDay: "days",
    sun: { elevationDeg: 55, azimuthDeg: 0 },
    fog: "#c4d6e6",
    underwaterFog: "#0e5a8f",
    coast: false,
    iceberg: false,
    headingDeg: CORAL_SEA_PLACE.headingDeg,
    place: {
      latDeg: CORAL_SEA_PLACE.latDeg,
      lonDeg: CORAL_SEA_PLACE.lonDeg,
      utcOffsetH: CORAL_SEA_PLACE.utcOffsetH,
      date: CORAL_SEA_PLACE.date,
    },
    chop: 0.25,
    clouds: 0.2,
    daysSea: { ripple: 0.45, whitecaps: 0.01, mirror: 0.45, clouds: 0.22 },
  },
  // The Felicity Ace's thirteen days off the Azores, 16 February to 1
  // March 2022 (her spec R3): days and
  // nights from her story clock under her own sun (`AZORES_PLACE`, about
  // 90 nautical miles south-west of Faial at the fire, Azores winter time
  // UTC−1), a grey winter Atlantic (ours) over her floor some 3,000 m
  // down. Her heading at the fire, west for North America (ours). `sun`
  // and `fog` are the midday's (the per-frame light replaces them).
  felicity: {
    timeOfDay: "days",
    sun: { elevationDeg: 38, azimuthDeg: 180 },
    fog: "#b9c4cf",
    underwaterFog: "#123c5a",
    coast: false,
    iceberg: false,
    headingDeg: AZORES_PLACE.headingDeg,
    place: {
      latDeg: AZORES_PLACE.latDeg,
      lonDeg: AZORES_PLACE.lonDeg,
      utcOffsetH: AZORES_PLACE.utcOffsetH,
      date: AZORES_PLACE.date,
    },
    moonNights: true,
    wakePath: true,
    chop: 0.35,
    clouds: 0.5,
    daysSea: { ripple: 0.55, whitecaps: 0.02, mirror: 0.35, clouds: 0.5 },
  },
  // The $1 Yacht's quarry lake, a spring morning in 2023 (ours, worked out
  // above): bright, calm and clear. Its ledge, cliffs and woods are her
  // scene's (`QuarryLake.tsx`).
  winterhaven: {
    timeOfDay: "afternoon",
    sun: {
      elevationDeg: round2(QUARRY_SUN.elevationDeg),
      azimuthDeg: round2(QUARRY_SUN.azimuthDeg),
    },
    fog: "#c6dbe6",
    underwaterFog: "#3a9a8c",
    coast: false,
    iceberg: false,
    headingDeg: QUARRY_HEADING_DEG,
    daylight: QUARRY_DAYLIGHT,
  },
  // A golden June evening off Topsail Inlet (hers; README "Blackbeard's
  // evening"): 6:45 PM, the sun low in the west-north-west over the island
  // to port, a clean warm sky, a breeze on the water, the sea green over
  // pale sand 7 m down. Her islands and her breakers are her scene's
  // (`SandbarScene.tsx`).
  revenge: {
    timeOfDay: "morning",
    sun: {
      elevationDeg: round2(TOPSAIL_SUN.elevationDeg),
      azimuthDeg: round2(TOPSAIL_SUN.azimuthDeg),
    },
    fog: "#eeb27a",
    underwaterFog: "#3f8478",
    coast: false,
    iceberg: false,
    headingDeg: TOPSAIL_HEADING_DEG,
    dayLook: GOLDEN_LOOK,
  },
  // A warm September evening on the Missouri (hers; README "The Arabia's
  // evening"): the sun low over her port bow, brown water, wooded banks
  // (`SnagScene.tsx`).
  arabia: {
    timeOfDay: "afternoon",
    sun: {
      elevationDeg: round2(PARKVILLE_SUN.elevationDeg),
      azimuthDeg: round2(PARKVILLE_SUN.azimuthDeg),
    },
    fog: "#ead8b4",
    underwaterFog: "#6a5230",
    coast: false,
    iceberg: false,
    headingDeg: PARKVILLE_HEADING_DEG,
    daylight: MISSOURI_DAYLIGHT,
  },
  // The hottest afternoon ever (ours): the sun high off her starboard bow.
  icecream: {
    timeOfDay: "afternoon",
    sun: { elevationDeg: 52, azimuthDeg: 135 },
    fog: "#cfeaf2",
    underwaterFog: "#2aa0a0",
    coast: false,
    iceberg: false,
    headingDeg: 90,
    daylight: LAGOON_DAYLIGHT,
  },
};

/**
 * Her storm by day (the time button's "The big wave by day"): a grey
 * winter overcast over the Atlantic in place of her starry night, and
 * the sea's grey-blue water under it (ours).
 */
export const POSEIDON_DAY_LOOK = {
  fog: "#8d99a3",
  underwaterFog: "#1a4a66",
} as const;

/**
 * The storm at night (the time button's, 1.53; the rest of its look is
 * `STORM_NIGHT` in storm.ts): the storm's light pinned (0 night to 1 the
 * grey afternoon), the sky, haze and sea darker than her real dusk
 * (0.42); a blue-grey haze the moon lights in the spray (darkened with
 * that light, so about slate at the horizon); and the night sea's dark
 * blue-green water under it (ours).
 */
export const STORM_NIGHT_LOOK = {
  stormLight: 0.2,
  fog: "#7486a3",
  underwaterFog: "#0c2a3c",
} as const;

// --- The time button (1.9): any ship at another hour, live (the
// options and their chips: `lib/shipwreck/times.ts`).

function buildTime(ship: WreckId, id: TimeId): SceneSettings {
  const real = SCENE_SETTINGS[ship];
  if (id === "real") return real;
  if (id === "storm-day") {
    // (The Fitzgerald's: her overcast, lit. A starlit storm night has no
    // overcast to light: hers by day is a grey one, POSEIDON_DAY_LOOK.)
    if (!real.stars) return { ...real, stormLight: 1 };
    const { stars: _night, ...day } = real;
    void _night;
    return { ...day, ...POSEIDON_DAY_LOOK, stormLight: 1 };
  }
  if (id === "storm-night") {
    // Her gale (her sea, her darkened ship) by moonlight: the light
    // pinned dark in place of her fall to dusk, lightning now and then.
    const { stormDusk: _dusk, ...night } = real;
    void _dusk;
    return { ...night, ...STORM_NIGHT_LOOK, moonlit: true };
  }
  // Her place stays (the coast, the iceberg, the convoy, her heading and
  // her wake's path); the sky, the light and the water change.
  const base = {
    coast: real.coast,
    iceberg: real.iceberg,
    ...(real.headingDeg !== undefined ? { headingDeg: real.headingDeg } : {}),
    ...(real.convoy ? { convoy: true as const } : {}),
    ...(real.wakePath ? { wakePath: true as const } : {}),
    ...(real.ice ? { ice: true as const } : {}),
  };
  switch (id) {
    case "night":
      return {
        ...base,
        timeOfDay: "night",
        sun: null,
        fog: `#${NIGHT_FOG.getHexString()}`,
        underwaterFog: `#${NIGHT_SEA_FOG.getHexString()}`,
      };
    case "afternoon":
      // The Lusitania's look: a high sun in the south-south-west.
      return {
        ...base,
        timeOfDay: "afternoon",
        sun: { elevationDeg: 50, azimuthDeg: 205 },
        fog: "#bccddb",
        underwaterFog: "#2f7564",
      };
    case "morning":
      // The Britannic's look: a low sun in the east.
      return {
        ...base,
        timeOfDay: "morning",
        sun: { elevationDeg: 10, azimuthDeg: 105 },
        fog: "#c9d3dc",
        underwaterFog: "#1f6a9a",
      };
    case "sunset":
      return {
        ...base,
        timeOfDay: "morning",
        sun: { elevationDeg: 4, azimuthDeg: 265 },
        fog: "#d8b8a4",
        underwaterFog: "#25506e",
        dayLook: SUNSET_LOOK,
      };
  }
}

const timeCache = new Map<string, SceneSettings>();

/**
 * The ship's scene at time `id` (null or one she does not offer: her real
 * one). The same object each time, so the scene rebuilds only on a change.
 */
export function sceneSettingsFor(
  ship: WreckId,
  id: string | null
): SceneSettings {
  const time = resolveTime(ship, id);
  const key = `${ship}:${time}`;
  let s = timeCache.get(key);
  if (!s) {
    s = buildTime(ship, time);
    timeCache.set(key, s);
  }
  return s;
}
