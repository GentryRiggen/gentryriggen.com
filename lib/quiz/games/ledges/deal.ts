import { accuracy, isKnown, type Climber } from "./climber";
import { LADDER, rungOf, TOP_RUNG, type Random } from "./facts";

// Which fact comes next: mostly ones they know, a few that are new, and what
// they missed a little while ago.

/** A missed one comes back after so many others. */
export const COMES_BACK = 4;
/** No fact twice within so many. */
const APART = 5;
/** Past this there is nothing new: the climb is nearly over. */
const NOTHING_NEW_MS = 65_000;

export interface Dealt {
  /** The last few facts asked, the newest at the end. */
  lately: string[];
  /** What was missed, and how many sums from now it comes back. */
  missed: { id: string; in: number }[];
  playedMs: number;
}

export function nextFact(
  climber: Climber,
  { lately, missed, playedMs }: Dealt,
  random: Random
): string {
  const due = missed.find((one) => one.in <= 0);
  if (due) return due.id;

  const last = lately.slice(-APART);
  const isFree = (id: string) =>
    !last.includes(id) && !missed.some((one) => one.id === id);
  const asked = Object.keys(climber.facts).filter(isFree);
  const known = asked.filter((id) => isKnown(climber, id));
  const isNew = random() < newShare(climber) && playedMs < NOTHING_NEW_MS;
  if (known.length >= 3 && !isNew) return stalest(climber, known, random);

  const own = LADDER[climber.rung].ids.filter(
    (id) => isFree(id) && !isKnown(climber, id)
  );
  // Something begun is finished first, so that there are never too many.
  const begun = own.filter((id) => climber.facts[id]);
  const fresh = own.filter((id) => !climber.facts[id]);
  if (begun.length > 0 && (begun.length >= 4 || random() < 0.6)) {
    return stalest(climber, begun, random);
  }
  if (known.length < 12 || fresh.length === 0) {
    // Not much to run on yet: easy ones, that will be known in one go.
    const below = LADDER.slice(Math.max(0, climber.rung - 3), climber.rung)
      .flatMap(({ ids }) => ids)
      .filter((id) => isFree(id) && !climber.facts[id]);
    if (below.length > 0 && (fresh.length === 0 || random() < 0.6)) {
      return one(below, random);
    }
  }
  if (fresh.length > 0) return one(fresh, random);
  return stalest(
    climber,
    asked.length > 0 ? asked : LADDER[climber.rung].ids,
    random
  );
}

/** More that is new when it goes well, and less when it doesn't. */
function newShare(climber: Climber): number {
  const right = accuracy(climber) ?? 0.85;
  return Math.min(0.4, Math.max(0.08, 0.25 + (right - 0.85) * 1.6));
}

const one = <T>(from: T[], random: Random) =>
  from[Math.floor(random() * from.length)];

/** One of those not asked for longest, the nearer to their rung the likelier. */
function stalest(climber: Climber, ids: string[], random: Random): string {
  const wait = (id: string) => {
    const { at = 0 } = climber.facts[id] ?? {};
    const below = Math.max(0, climber.rung - rungOf(id));
    return (climber.asked - at + 1) * 0.72 ** below;
  };
  const longest = [...ids].sort((a, b) => wait(b) - wait(a));
  return one(longest.slice(0, Math.max(3, longest.length / 3)), random);
}

/**
 * The first climb feels its way up the ladder: in big steps until something is
 * missed, and then two right for each step up, so that most of it goes well.
 */
export interface Finding {
  rung: number;
  isSettling: boolean;
  /** Right in a row on this rung. */
  row: number;
  asked: number;
  /** The rung of each right answer. */
  held: number[];
  ms: number;
}

export const startFinding = (): Finding => ({
  rung: 0,
  isSettling: false,
  row: 0,
  asked: 0,
  held: [],
  ms: 0,
});

const FIND_ASKS = 13;
const FIND_MS = 40_000;
/** Longer than this is working it out: right, but far enough up. */
const WORKED_OUT_MS = 8_000;

export function find(
  { rung, isSettling: was, row, asked, held, ms: before }: Finding,
  isRight: boolean,
  ms: number
): Finding & { isOver: boolean } {
  const isSlow = ms > WORKED_OUT_MS * LADDER[rung].load;
  const now = asked + 1;
  // A slip on the very first one is only a slip.
  const isSettling = was || isSlow || (!isRight && now > 1);
  const inRow = isRight ? row + 1 : 0;
  let go = 0;
  if (!isRight) go = was ? -1 : -2;
  else if (!isSettling) go = asked === 0 ? 1 : 2;
  else if (inRow >= 2 && !isSlow) go = 1;
  const ran = before + ms;
  return {
    rung: Math.min(TOP_RUNG, Math.max(0, rung + go)),
    isSettling,
    row: go === 0 ? inRow : 0,
    asked: now,
    held: isRight ? [...held, rung] : held,
    ms: ran,
    isOver: now >= FIND_ASKS || ran >= FIND_MS,
  };
}

/** Where they belong: the highest they did more than once, or near enough. */
export function foundRung({ held }: Finding): number {
  const best = [...held].sort((a, b) => b - a);
  return best[2] ?? best[best.length - 1] ?? 0;
}
