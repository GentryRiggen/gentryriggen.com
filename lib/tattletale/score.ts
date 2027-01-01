import type { Save } from "./save";
import { NO_MARKS } from "./story";

/** What a save has to show for itself. Counts whatever marks there are. */

/** Marks a night can give. */
export const MARKS_A_NIGHT = Object.keys(NO_MARKS).length;

const wonOn = (marks: object): number =>
  Object.values(marks).filter((isWon) => isWon === true).length;

export const marksWon = (save: Save): number =>
  Object.values(save.marks).reduce((n, marks) => n + wonOn(marks), 0);

/** Nights with a mark to show for them. */
export const nightsMarked = (save: Save): number =>
  Object.values(save.marks).filter((marks) => wonOn(marks) > 0).length;
