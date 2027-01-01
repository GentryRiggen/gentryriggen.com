import type { ClueKind, KindId, Place, Round, SpotId, Target } from "./types";

/**
 * "The house tells": a round told again in up to four beats. What gave you
 * away, what you made the house say, and what she never noticed.
 */

export type Verdict =
  /** It told on you. */
  | "told"
  /** It lied for you, and she believed it. */
  | "lied"
  /** She used you, and never knew. */
  | "used"
  /** She smelled a lie that was the truth. */
  | "doubted"
  /** Right past you. */
  | "close"
  /** You ran for it. */
  | "home";

export interface Beat {
  /** Seconds into the round: the moment itself. */
  t: number;
  verdict: Verdict;
  clue: ClueKind | null;
  thing: KindId | null;
  spot: SpotId | null;
  at: Place;
}

const MOST = 4;
/** What matters most, when there is more than fits. */
const WEIGHT: Record<Verdict, number> = {
  told: 5,
  used: 4,
  lied: 3,
  home: 3.5,
  doubted: 2,
  close: 1,
};

export function tell(r: Round): Beat[] {
  const beats: Beat[] = [];
  const kindOf = (target: Target, t: number): KindId | null =>
    typeof target === "string"
      ? null
      : (r.things.find((o) => o.key === target)?.kind ?? guiseAt(r, t));
  const spotOf = (target: Target): SpotId | null =>
    typeof target === "string" ? target : null;
  let isFound = false;
  for (let i = 0; i < r.log.length; i += 1) {
    const { t, event } = r.log[i];
    if (event.is === "gasp" && !isFound) {
      isFound = true;
      const clue =
        event.how === "saw" || event.how === "spot" ? null : event.how;
      // The moment she noticed, rather than the moment she pounced.
      const told = clue
        ? before(r, i, (e) => e.is === "clue" && e.clue.kind === clue)
        : null;
      const noticed = told?.event.is === "clue" ? told.event.clue : null;
      beats.push({
        t: told?.t ?? t,
        verdict: "told",
        clue,
        thing: noticed?.thing ?? guiseAt(r, t),
        spot: spotAt(r, t),
        at: event.at,
      });
    } else if (event.is === "oops" && event.isLie)
      beats.push({
        t: t - 0.6,
        verdict: "lied",
        clue: event.clue,
        thing: kindOf(event.target, t),
        spot: spotOf(event.target),
        at: event.at,
      });
    else if (event.is === "used" && event.isKid)
      beats.push({
        t: t - 1.4,
        verdict: "used",
        clue: null,
        thing: guiseAt(r, t),
        spot: null,
        at: event.at,
      });
    else if (event.is === "doubt" && event.target === r.things.length)
      beats.push({
        t,
        verdict: "doubted",
        clue: null,
        thing: guiseAt(r, t),
        spot: null,
        at: event.at,
      });
    else if (event.is === "over" && event.how === "home")
      beats.push({
        t: t - 0.5,
        verdict: "home",
        clue: null,
        thing: null,
        spot: null,
        at: r.house.clock,
      });
  }
  if (beats.length < 2 && !isFound && r.nearest.gap < 4)
    beats.push({
      t: r.nearest.t,
      verdict: "close",
      clue: null,
      thing: guiseAt(r, r.nearest.t),
      spot: spotAt(r, r.nearest.t),
      at: { f: r.kid.at.f, x: r.kid.at.x },
    });
  return beats
    .map((b, i) => ({ b, w: WEIGHT[b.verdict] - i * 0.01 }))
    .sort((p, q) => q.w - p.w)
    .slice(0, MOST)
    .map(({ b }) => b)
    .sort((p, q) => p.t - q.t);
}

function before(
  r: Round,
  i: number,
  is: (e: Round["log"][number]["event"]) => boolean
): Round["log"][number] | null {
  for (let j = i - 1; j >= 0; j -= 1) if (is(r.log[j].event)) return r.log[j];
  return null;
}

/** What you were, then. */
function guiseAt(r: Round, t: number): KindId | null {
  let kind: KindId | null = null;
  for (const l of r.log) {
    if (l.t > t) break;
    if (l.event.is === "fold" && l.event.kind) kind = l.event.kind;
    else if (l.event.is === "hid") kind = null;
  }
  return kind;
}

function spotAt(r: Round, t: number): SpotId | null {
  let spot: SpotId | null = null;
  for (const l of r.log) {
    if (l.t > t) break;
    if (l.event.is === "fold") spot = null;
    else if (l.event.is === "hid") spot = l.event.spot;
  }
  return spot;
}

/** The three marks of a night. */
export interface Marks {
  /** Never found. */
  never: boolean;
  /** Fooled her. */
  fooled: boolean;
  /** Home free. */
  home: boolean;
}

export const NO_MARKS: Marks = { never: false, fooled: false, home: false };

export const marksOf = (r: Round): Marks => ({
  never: r.ending !== "caught" && !r.wasFound,
  fooled: r.fooledHer,
  home: r.ending === "home",
});

export const isWon = (r: Round): boolean =>
  r.ending !== null && r.ending !== "caught";
