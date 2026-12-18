/**
 * A rushed arrival (0.65.3): played on to its end in short slices of a
 * frame's time, never in one long loop inside the tap, so an old iPad keeps
 * drawing. The first slice runs in the tap; each frame after runs another
 * until every film is there.
 */

export interface Rushing {
  /** Plays it on this many seconds. */
  advance: (seconds: number) => void;
  /** It has got where a rush takes it. */
  isThere: () => boolean;
  /** Seconds it has been played on by the rush so far. */
  rushed: number;
}

/** Each slice of film: big enough to get there in a few frames. */
export const RUSH_CHUNK_S = 1 / 10;
/** The most work a rush does in one frame (or in the tap). */
export const RUSH_BUDGET_MS = 6;
/** The longest a rush plays a film on: one that never gets there stops. */
export const RUSH_MAX_S = 30;

/**
 * Plays each film on toward its end until `budgetMs` has gone by on `now`.
 * Returns the ones still short of it. At least one slice is played each
 * call, so a slow device still gets there.
 */
export function rushSome<T extends Rushing>(
  films: readonly T[],
  budgetMs = RUSH_BUDGET_MS,
  now: () => number = () => performance.now()
): T[] {
  const until = now() + budgetMs;
  const left = films.filter((film) => !isDone(film));
  let isFirst = true;
  for (const film of left) {
    while (!isDone(film) && (isFirst || now() < until)) {
      film.advance(RUSH_CHUNK_S);
      film.rushed += RUSH_CHUNK_S;
      isFirst = false;
    }
  }
  return left.filter((film) => !isDone(film));
}

const isDone = (film: Rushing) => film.isThere() || film.rushed >= RUSH_MAX_S;
