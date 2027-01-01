import type { WreckId } from "./ships/types";

/**
 * The time button (1.9): each ship at her real hour or another to try, and
 * how each looks on its chip. Plain data (no three.js: the HUD reads it);
 * the scene builds each hour's settings (`sceneSettingsFor` in
 * components/shipwreck/scene/settings.ts).
 */

/** Ships whose real scene is a storm: they keep it, offered by day too. */
const STORM_SHIPS: ReadonlySet<WreckId> = new Set([
  "fitzgerald",
  "poseidon",
  "mary",
  "tokio",
]);

/**
 * Storm ships offered the storm at night too (1.53): those whose real
 * storm is by day. The Poseidon's is already a night (stars over the
 * swell) and the Fitzgerald's runs into black night before she goes
 * down, so a night would only repeat their real hours.
 */
const STORM_NIGHT_SHIPS: ReadonlySet<WreckId> = new Set(["mary", "tokio"]);

/** A time the button offers: "real" is her own (`SCENE_SETTINGS`). */
export type TimeId =
  | "real"
  | "morning"
  | "afternoon"
  | "sunset"
  | "night"
  | "storm-day"
  | "storm-night";

/** How a time looks on its chip (an SVG: a sky, a sun or moon, the sea). */
export interface TimeChip {
  /** The sky at the top and at the horizon (sRGB hex). */
  top: string;
  low: string;
  /** The sea (sRGB hex). */
  sea: string;
  /**
   * The sun (its height on the chip, 0 the horizon to 1 the top), the
   * moon, a cloud, or the moon behind a storm cloud with a lightning bolt.
   */
  sun: number | "moon" | "cloud" | "storm-moon";
}

export interface TimeOption {
  id: TimeId;
  /** Words for the button and its help (a young player's). */
  label: string;
  chip: TimeChip;
}

const CHIPS: Record<Exclude<TimeId, "real">, TimeChip> = {
  morning: { top: "#7fa8d8", low: "#f3cfa0", sea: "#2a5d8a", sun: 0.2 },
  afternoon: { top: "#3f7fd0", low: "#bcd4ea", sea: "#2b6c7a", sun: 0.8 },
  sunset: { top: "#3b3f78", low: "#f08a4a", sea: "#3a3a5c", sun: 0.08 },
  night: { top: "#03060f", low: "#16213a", sea: "#050b16", sun: "moon" },
  "storm-day": { top: "#6d777d", low: "#9aa4a8", sea: "#3c4a4c", sun: "cloud" },
  "storm-night": {
    top: "#0b1322",
    low: "#2c3b52",
    sea: "#0e1a28",
    sun: "storm-moon",
  },
};

/** Her real hour, as a young player hears it, and its chip. */
const REAL: Record<WreckId, { label: string; chip: TimeChip }> = {
  titanic: { label: "Real: 11:40 at night", chip: CHIPS.night },
  olympic: { label: "Real: 12:46 in the afternoon", chip: CHIPS.afternoon },
  lusitania: { label: "Real: 2:10 in the afternoon", chip: CHIPS.afternoon },
  empress: { label: "Real: 1:55 at night, in fog", chip: CHIPS.night },
  fitzgerald: {
    label: "Real: a stormy evening, getting dark",
    chip: { top: "#1c2226", low: "#4a5358", sea: "#1d2a2c", sun: "cloud" },
  },
  carpathia: {
    label: "Real: 9:15 in the morning",
    chip: { top: "#8ea6c0", low: "#d6dde4", sea: "#2a4e70", sun: 0.45 },
  },
  britannic: { label: "Real: 8:12 in the morning", chip: CHIPS.morning },
  concordia: { label: "Real: 9:45 at night", chip: CHIPS.night },
  poseidon: {
    label: "Real: New Year's Eve, just before midnight",
    chip: { top: "#070b14", low: "#1c2733", sea: "#0a1118", sun: "cloud" },
  },
  // The fire began at 2:30 PM, but her story plays at night (R13): she
  // rolled over at 2:45 AM. The night's chip, lit orange low down.
  normandie: {
    label: "Real: the night of the fire",
    chip: { top: "#03060f", low: "#5a2a12", sea: "#050b16", sun: "moon" },
  },
  arizona: { label: "Real: 7:55 in the morning", chip: CHIPS.morning },
  // 12:28 PM on a clear, sunny November day on the river [NTSB] [IEM].
  heritage: { label: "Real: 12:28 in the afternoon", chip: CHIPS.afternoon },
  // Five days and nights adrift, from the fire before dawn (5:27 AM) to
  // docking on Thursday night (R4): a dawn sky over a night sea.
  triumph: {
    label: "Real: five days and nights",
    chip: { top: "#2b3566", low: "#f0b27a", sea: "#0d1a2c", sun: 0.15 },
  },
  // A month in the pack in the polar spring, from 18 October to 21
  // November (R5): long days of low sun over the ice, short pale nights.
  endurance: {
    label: "Real: a month of days in the ice",
    chip: { top: "#7fa3c4", low: "#e8eef2", sea: "#c9d6de", sun: 0.2 },
  },
  // 11:10 PM in fog off Nantucket, to 10:09 the next morning (R5): the
  // foggy night's chip, dawn low down.
  doria: {
    label: "Real: 11:10 at night, in fog, to the morning",
    chip: { top: "#0b1220", low: "#7a6a5a", sea: "#0a1520", sun: "moon" },
  },
  // From 11 AM on Sunday 9 January 1972 through the night to her capsize
  // on the 10th: the night's chip, lit orange by the fire low down.
  elizabeth: {
    label: "Real: a Sunday in Hong Kong, into the night",
    chip: { top: "#03060f", low: "#6a3212", sea: "#061420", sun: "moon" },
  },
  // 2:30 PM in a December gale on the North Atlantic (her R6): the storm
  // by day's grey chip.
  mary: {
    label: "Real: a winter gale, 2:30 in the afternoon",
    chip: CHIPS["storm-day"],
  },
  tokio: {
    label: "Real: a grey winter storm in the afternoon",
    chip: CHIPS["storm-day"],
  },
  // A sunny August afternoon in Stockholm harbour, 1628 (her R6, R9).
  vasa: {
    label: "Real: a quarter to four in the afternoon",
    chip: CHIPS.afternoon,
  },
  // From 11:20 on a clear late morning in the Coral Sea, through the
  // afternoon's fire, to her sinking after dark at 7:52 PM (her clock):
  // a bright day's chip, dusk low down.
  lexington: {
    label: "Real: late morning, into the night",
    chip: { top: "#3f7fd0", low: "#e9a66b", sea: "#1f5f86", sun: 0.7 },
  },
  // From 06:00 on 16 February 2022 off the Azores to her sinking on the
  // morning of 1 March (R3): thirteen days and nights of grey Atlantic
  // winter, her fire glowing at night.
  felicity: {
    label: "Real: thirteen days and nights",
    chip: { top: "#4a5a72", low: "#c98a5a", sea: "#24384c", sun: 0.3 },
  },
  // A bright spring morning at the quarry, 10 AM (ours: the hour is not
  // published), the lake clear blue-green.
  winterhaven: {
    label: "Real: a sunny morning at the lake",
    chip: { top: "#5f9fe0", low: "#cfe3ee", sea: "#2f8a80", sun: 0.6 },
  },
  // A golden June evening at Topsail Inlet, 1718 (ours: nobody wrote down
  // the hour).
  revenge: {
    label: "Real: a golden evening",
    chip: { top: "#4a78b8", low: "#ffc67a", sea: "#2a7a78", sun: 0.25 },
  },
  // A warm September evening on the Missouri, 1856.
  arabia: {
    label: "Real: a warm evening",
    chip: { top: "#6ba3d6", low: "#ffdca0", sea: "#8a6a42", sun: 0.4 },
  },
  // The hottest afternoon ever.
  icecream: {
    label: "Real: a very hot afternoon",
    chip: { top: "#3f9be8", low: "#ffe3ec", sea: "#35c3c6", sun: 0.85 },
  },
};

const LABELS: Record<Exclude<TimeId, "real">, string> = {
  morning: "Early morning",
  afternoon: "Sunny afternoon",
  sunset: "Sunset",
  night: "Night, with stars",
  "storm-day": "The storm by day",
  "storm-night": "The storm at night",
};

/** Her own words for the time button's by-day choice. */
const POSEIDON_DAY = "The big wave by day";

/** Which of the made-up hours stands for her real one (not offered twice). */
const REAL_IS: Record<WreckId, Exclude<TimeId, "real"> | null> = {
  titanic: "night",
  olympic: "afternoon",
  lusitania: "afternoon",
  empress: "night",
  fitzgerald: null,
  carpathia: "morning",
  britannic: "morning",
  concordia: "night",
  poseidon: null,
  normandie: "night",
  arizona: "morning",
  heritage: "afternoon",
  // Her days and nights pass (R4): no one made-up hour is her real one.
  triumph: null,
  // Her days and nights pass (R5): no one made-up hour is her real one.
  endurance: null,
  // Her night passes into the morning (R5): no one made-up hour is hers.
  doria: null,
  // Her day passes into the night (her clock): no one made-up hour is hers.
  elizabeth: null,
  // A storm ship: she keeps her gale, offered by day (STORM_SHIPS) and
  // at night (STORM_NIGHT_SHIPS).
  mary: null,
  tokio: null,
  vasa: "afternoon",
  // Her day passes into the night (her clock): no one made-up hour is hers.
  lexington: null,
  // Her days and nights pass (R3): no one made-up hour is her real one.
  felicity: null,
  winterhaven: "morning",
  // Her own golden evening is not the red sunset: both are offered.
  revenge: null,
  arabia: null,
  icecream: "afternoon",
};

/** Her real time first, then the others to try (by story: a ship plays
 *  the times of the wreck she is in). */
export function timesOf(ship: WreckId): TimeOption[] {
  const real: TimeOption = { id: "real", ...REAL[ship] };
  const others: Exclude<TimeId, "real">[] = STORM_SHIPS.has(ship)
    ? STORM_NIGHT_SHIPS.has(ship)
      ? ["storm-day", "storm-night"]
      : ["storm-day"]
    : (["morning", "afternoon", "sunset", "night"] as const).filter(
        (id) => id !== REAL_IS[ship]
      );
  return [
    real,
    ...others.map((id) => ({
      id,
      label:
        ship === "poseidon" && id === "storm-day" ? POSEIDON_DAY : LABELS[id],
      chip: CHIPS[id],
    })),
  ];
}

/** Broad daylight on her, to see her colours by ("real": it is already). */
export function daylightOf(ship: WreckId): TimeId {
  return (
    timesOf(ship).find((o) => o.id === "afternoon" || o.id === "storm-day")
      ?.id ?? "real"
  );
}

/** `id` when the ship offers it, else "real". */
export function resolveTime(ship: WreckId, id: string | null): TimeId {
  return timesOf(ship).some((o) => o.id === id) ? (id as TimeId) : "real";
}
