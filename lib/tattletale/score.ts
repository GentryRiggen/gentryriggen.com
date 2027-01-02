import type { Save } from "./save";
import { NO_MARKS, type Marks } from "./story";

/** What a save has to show for itself. Counts whatever marks there are. */

/** Marks a night can give. */
export const MARKS_A_NIGHT = Object.keys(NO_MARKS).length;

const wonOn = (marks: object): number =>
  Object.values(marks).filter((isWon) => isWon === true).length;

const nightsOf = (save: Save): Marks[] =>
  Object.values(save.houses).flatMap(({ marks }) => Object.values(marks));

/** In every house. */
export const marksWon = (save: Save): number =>
  nightsOf(save).reduce((n, marks) => n + wonOn(marks), 0);

/** Nights with a mark to show for them. */
export const nightsMarked = (save: Save): number =>
  nightsOf(save).filter((marks) => wonOn(marks) > 0).length;
