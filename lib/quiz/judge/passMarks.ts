/**
 * Every mark for reading aloud, in one place. Lenient starting points, to be
 * set from real rounds.
 */

/** Percent of a passage's words heard, in order, for "right". */
export const RIGHT_PERCENT = 80;

/** From here up to "right" is a near miss, never called wrong. Below is wrong. */
export const CLOSE_PERCENT = 50;

/**
 * A line of this many words may lose one and still be right, wherever the mark
 * for "right" is. Never a word the line practises: missing one of those is a
 * near miss, however well the rest was read.
 */
export const SHORT_LINE = { min: 5, max: 9 };

/** This few words, none of them in the passage, is noise and not a try. */
export const NOISE_WORDS = 3;
