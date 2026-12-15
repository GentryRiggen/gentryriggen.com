import { shownAtClock } from "../ships/clockLapse";
import {
  FELICITY_CALM_LAPSE,
  FELICITY_CLOCK_LAPSE,
  FELICITY_TIMES,
  felicityClock,
} from "../ships/felicity";
import type { ShipSpec } from "../ships/types";

/**
 * The Felicity Ace's two weeks in words: one line a day (her R8), at fixed
 * times of her story clock, and the lines themselves. The jokes are about
 * the cars, never the people: her crew are safe on Day 1 and it says so.
 * Sourced: the crew's lifeboat, tanker and helicopter, the burning days,
 * the tugs' water, the salvors aboard finding no flames but great heat
 * midships, the tow, the rough last morning (her design's timeline). Ours:
 * the alarms, and how toasted which make is on which day.
 */
export const CAR_FIRE_MOMENT_KINDS = [
  "cars-alarms",
  "cars-rescued",
  "cars-day-2",
  "cars-day-3",
  "cars-day-4",
  "cars-day-5",
  "cars-day-6",
  "cars-tugs",
  "cars-flames-out",
  "cars-boarded",
  "cars-tow",
  "cars-day-12",
  "cars-day-14",
  "cars-leans",
] as const;
/** Her What if "The fire never starts": a very quiet trip. */
export const CAR_CALM_MOMENT_KINDS = [
  "cars-calm-morning",
  "cars-calm-night",
  "cars-calm-coast",
] as const;
export type CarFireMomentKind =
  | (typeof CAR_FIRE_MOMENT_KINDS)[number]
  | (typeof CAR_CALM_MOMENT_KINDS)[number];

const at = (clock: number) =>
  shownAtClock({ clockLapse: FELICITY_CLOCK_LAPSE }, clock);
const calmAt = (clock: number) =>
  shownAtClock({ clockLapse: FELICITY_CALM_LAPSE }, clock);

/** Her lean that earns its own line (degrees; from the run's frames). */
export const CARS_LEAN_DEG = 15;

/**
 * Each line's shown second ("cars-leans" comes from the frames). A day's
 * joke starts with its day and goes with it (`captionDay`), so it never
 * names a day the clock has left, even fast forward.
 */
export const CAR_FIRE_MOMENT_T: Readonly<
  Record<Exclude<(typeof CAR_FIRE_MOMENT_KINDS)[number], "cars-leans">, number>
> = {
  "cars-alarms": at(felicityClock(1, 6, 45)),
  "cars-rescued": at(felicityClock(1, 14)),
  "cars-day-2": at(felicityClock(2, 0, 20)),
  "cars-day-3": at(felicityClock(3, 0, 20)),
  "cars-day-4": at(felicityClock(4, 0, 20)),
  "cars-day-5": at(felicityClock(5, 0, 20)),
  "cars-day-6": at(felicityClock(6, 0, 20)),
  "cars-tugs": FELICITY_TIMES.tugsArrive,
  "cars-flames-out": FELICITY_TIMES.fireDown,
  "cars-boarded": FELICITY_TIMES.boarded,
  "cars-tow": FELICITY_TIMES.towStarts + 20,
  "cars-day-12": at(felicityClock(12, 0, 20)),
  "cars-day-14": at(felicityClock(14, 7)),
};
export const CAR_CALM_MOMENT_T: Readonly<
  Record<(typeof CAR_CALM_MOMENT_KINDS)[number], number>
> = {
  "cars-calm-morning": calmAt(felicityClock(1, 10)),
  "cars-calm-night": calmAt(felicityClock(3, 22)),
  "cars-calm-coast": calmAt(felicityClock(5, 12)),
};

/** The day a line names ("Day 3: still on fire…"), or null: shown only
 *  while the clock is in that day. */
export function captionDay(text: string): number | null {
  const m = /\bDay (\d+):/.exec(text);
  return m ? Number(m[1]) : null;
}

/** The line for a moment; another ship in her story carries no cars. */
export function carFireMomentCaption(
  kind: CarFireMomentKind,
  ship: Pick<ShipSpec, "id">
): string {
  const own = ship.id === "felicity";
  switch (kind) {
    case "cars-alarms":
      return own
        ? "Beep beep! One car alarm goes off. Then another. Then all of them. HONK!"
        : "Smoke puffs out of her openings. Cough, cough!";
    case "cars-rescued":
      return "A helicopter flies the whole crew to the island of Faial. Everyone is safe and dry.";
    case "cars-day-2":
      return own
        ? "Day 2: on fire. 3,965 cars, and nobody can find the keys."
        : "Day 2: on fire.";
    case "cars-day-3":
      return own
        ? "Day 3: still on fire. The fanciest barbecue ever! Please do not eat the Bentleys."
        : "Day 3: still on fire.";
    case "cars-day-4":
      return own
        ? "Day 4: still on fire. Pop! Pop! There go the tyres."
        : "Day 4: yes, still on fire.";
    case "cars-day-5":
      return own
        ? "Day 5: still on fire. All 85 Lamborghinis are getting a very, very dark tan."
        : "Day 5: guess what? Still on fire.";
    case "cars-day-6":
      return own
        ? "Day 6: still on fire. The Porsches are now extra crispy."
        : "Day 6: still on fire!";
    case "cars-tugs":
      return "The tugboats are here! Toot toot! They spray her with sea water to cool her down.";
    case "cars-flames-out":
      return own
        ? "The flames are going out at last. All 3,965 cars are toast."
        : "The flames are going out at last.";
    case "cars-boarded":
      return own
        ? "The salvage team climb aboard to look. No more flames, but in the middle she is still as hot as an oven."
        : "The salvage team climb aboard to look. No more flames, but she is still very hot inside.";
    case "cars-tow":
      return own
        ? "The tug Bear pulls her toward calmer water. What she needs is a really big car wash."
        : "The tug Bear pulls her toward calmer water.";
    case "cars-day-12":
      return own
        ? "Day 12: nice and quiet. Not one single beep."
        : "Day 12: nice and quiet.";
    case "cars-day-14":
      return "Day 14: the waves are getting big, and the fire has made her side weak.";
    case "cars-leans":
      return own
        ? "Uh oh! She leans over, further and further. Hold on to your cup holders!"
        : "Uh oh! She leans over, further and further.";
    case "cars-calm-morning":
      return own
        ? "All 3,965 cars are fast asleep in their parking spaces. Not one beep."
        : "The sun is up, and all is well.";
    case "cars-calm-night":
      return "A quiet night in the middle of the Atlantic.";
    case "cars-calm-coast":
      return own
        ? "Nearly in America! Somebody will have to find 3,965 sets of keys."
        : "Nearly in America!";
  }
}

/** Big chapter words for the movie, and how much each matters. */
export function carFireMomentChapter(
  kind: CarFireMomentKind,
  ship: Pick<ShipSpec, "id">
): { words: string; rank: number } | null {
  const own = ship.id === "felicity";
  switch (kind) {
    case "cars-alarms":
      return own ? { words: "Beep beep! HONK!", rank: 7 } : null;
    case "cars-day-3":
      return own
        ? { words: "The fanciest barbecue ever", rank: 7 }
        : { words: "Still on fire", rank: 5 };
    case "cars-day-6":
      return own
        ? { words: "Extra crispy Porsches", rank: 7 }
        : { words: "Still on fire!", rank: 5 };
    case "cars-tugs":
      return { words: "Tugboats arrive!", rank: 8 };
    case "cars-tow":
      return { words: "On the tow", rank: 4 };
    case "cars-day-14":
      return { words: "Big waves", rank: 5 };
    case "cars-leans":
      return { words: "She leans over!", rank: 8 };
    case "cars-calm-morning":
      return own ? { words: "Not one beep", rank: 5 } : null;
    case "cars-calm-coast":
      return { words: "Nearly there", rank: 4 };
    default:
      return null;
  }
}
