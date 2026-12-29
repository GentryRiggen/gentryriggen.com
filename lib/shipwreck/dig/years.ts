/**
 * How the river moved away from the Arabia: the time-lapse from 1856 to
 * 1987 (README, "The dig"). Pure: every length in metres, y = 0 the farm
 * field's ground, z going away from us behind the cut in the earth. What is
 * known: she sank in the Missouri in 1856, mud and sand filled in over her,
 * the river's channel moved half a mile away, and by 1987 she lay 45 ft
 * under a cornfield. How fast each part went is ours.
 */
export const FROM_YEAR = 1856;
export const TO_YEAR = 1987;
/** The whole of it, in seconds. */
export const YEARS_S = 25;

/** Her keel under the field at last: 45 ft down to her deck and hold. */
export const BURIED_M = 14;
/** Her keel on the river bed when she sank. */
const BED_1856 = -7.4;
const WATER = -2.5;
/** The bed of the river's channel, wherever it wanders. */
const CHANNEL = -7;

const smooth = (v: number) => {
  const u = Math.min(1, Math.max(0, v));
  return u * u * (3 - 2 * u);
};
const span = (t: number, a: number, b: number) => smooth((t - a) / (b - a));

export interface YearsNow {
  year: number;
  /** Her keel (m). */
  shipY: number;
  /** How much of her upper decks the river has taken (0 to 1). */
  worn: number;
  /** The river bed over her, rising to the field (m). */
  bed: number;
  /** The river's water (m), and its near and far banks (z). */
  water: number;
  near: number;
  far: number;
  /** 0 to 1: grass, then the farm, then its corn. */
  green: number;
  farm: number;
  corn: number;
  /** The camera's way up out of the cut and over the field (0 to 1). */
  rise: number;
}

/** Everything at `t` seconds in. */
export function yearsAt(t: number): YearsNow {
  const u = Math.min(1, Math.max(0, t / YEARS_S));
  // Slow at first, as she goes down, then the years fly.
  const year =
    t < 3
      ? FROM_YEAR
      : Math.min(
          TO_YEAR,
          Math.round(
            FROM_YEAR +
              (TO_YEAR - FROM_YEAR) * span(t, 3, YEARS_S - 4.5) ** 1.25
          )
        );
  const sunk = span(t, 3, 11);
  return {
    year: u >= 1 ? TO_YEAR : year,
    shipY: BED_1856 + (-BURIED_M - BED_1856) * sunk,
    worn: span(t, 3.4, 6),
    bed: BED_1856 + 0.5 + (-1.2 - (BED_1856 + 0.5)) * span(t, 3.6, 10),
    water: WATER,
    // Our bank grows out into the river first; then all of it wanders off.
    near: 40 - 95 * span(t, 7.4, 11.2) - 235 * span(t, 10.5, 16.4),
    far: -95 - 330 * span(t, 9.4, 16.4),
    green: span(t, 12, 15.5),
    farm: span(t, 15, 18),
    corn: span(t, 17, 20.5),
    rise: span(t, 19.5, YEARS_S - 0.4),
  };
}

/** The land's height at z, `d` the river's banks cut into it. */
export function landAt(now: YearsNow, z: number): number {
  const near = smooth((z - now.near) / 18);
  const far = smooth((now.far - z) / 18);
  // Mud and sand lie along our bank; the channel past them stays deep.
  const out = smooth((now.near - z - 42) / 34);
  const bed = now.bed + (Math.min(now.bed, CHANNEL) - now.bed) * out;
  return bed * (1 - Math.max(near, far));
}

/** What is said, from `t` on. */
export const YEARS_WORDS: readonly { t: number; words: string }[] = [
  { t: 0, words: "1856. The Arabia sits on the bottom of the river." },
  {
    t: 3.2,
    words: "The river breaks up her top decks. She sinks into the mud.",
  },
  { t: 6, words: "Mud and sand pile up on top of her." },
  { t: 8.6, words: "Look! The whole river is moving away!" },
  { t: 13, words: "Grass grows where the water was." },
  { t: 16.5, words: "Now it's a farm. Nobody can see her any more." },
  { t: 20.5, words: "1987. Just a cornfield. Where did she go?" },
];
export function yearsWords(t: number): string {
  let out = YEARS_WORDS[0].words;
  for (const w of YEARS_WORDS) if (t >= w.t) out = w.words;
  return out;
}
