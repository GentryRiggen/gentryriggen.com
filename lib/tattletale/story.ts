import { hasKin } from "./eye";
import type {
  ClueKind,
  KindId,
  Looks,
  Odd,
  Place,
  Round,
  Seat,
  Target,
  Why,
} from "./types";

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
  /** She stood right there, and never noticed. */
  | "never"
  /** You ran for it. */
  | "home";

export interface Beat {
  /** Seconds into the round: the moment itself. */
  t: number;
  verdict: Verdict;
  clue: ClueKind | "spot" | null;
  odd: Odd | null;
  clever: Clever;
  thing: KindId | null;
  at: Place;
  /** How good a place it was, when that is what it was about. */
  looks: Looks | null;
}

const MOST = 4;
/** Why she never did: what was clever about the place. */
export type Clever = "swap" | "shelf" | "cover" | "kin" | "sea" | null;

/** What matters most, when there is more than fits. */
const WEIGHT: Record<Verdict, number> = {
  told: 5,
  used: 4,
  lied: 3,
  home: 3.5,
  doubted: 2,
  never: 4.5,
};

const NOTHING = {
  clue: null,
  odd: null,
  clever: null,
  thing: null,
  looks: null,
};

/** These are about where you stood; the rest about what you did. */
const PLACED: readonly (ClueKind | "spot" | null)[] = [
  "wrong",
  "place",
  "hunch",
];

/** What there is a line for, of all that may be wrong with a place. */
const ODD: Partial<Record<Why["is"], Odd>> = {
  way: "way",
  squash: "way",
  floor: "floor",
  alone: "alone",
};
const CLEVER: Partial<Record<Why["is"], Clever>> = {
  kin: "kin",
  table: "shelf",
  cover: "cover",
};

export function tell(r: Round): Beat[] {
  const beats: Beat[] = [];
  const kindOf = (target: Target, t: number): KindId | null =>
    typeof target === "string"
      ? null
      : (r.things.find((o) => o.key === target)?.kind ??
        guiseAt(r, t)?.kind ??
        null);
  for (let i = 0; i < r.log.length; i += 1) {
    const { t, event } = r.log[i];
    if (event.is === "gasp" || event.is === "tag") {
      const clue = event.is === "tag" || event.how === "saw" ? null : event.how;
      // The moment she noticed, rather than the moment she pounced.
      const told =
        clue && clue !== "spot"
          ? before(r, i, (e) => e.is === "clue" && e.clue.kind === clue)
          : null;
      const noticed = told?.event.is === "clue" ? told.event.clue : null;
      const looks =
        event.is === "gasp" && PLACED.includes(clue)
          ? (event.looks ?? null)
          : null;
      const odd = noticed?.odd ?? ODD[looks?.bad?.is ?? "gap"] ?? null;
      beats.push({
        ...NOTHING,
        t: told?.t ?? t,
        verdict: "told",
        // Nothing that there is a word for: then it was a feeling.
        clue: clue === "place" && !odd ? "hunch" : clue,
        odd,
        looks,
        thing: noticed?.thing ?? guiseAt(r, t - 0.05)?.kind ?? null,
        at: event.at,
      });
    } else if (event.is === "oops" && event.isLie)
      beats.push({
        ...NOTHING,
        t: t - 0.6,
        verdict: "lied",
        clue: event.clue,
        thing: kindOf(event.target, t),
        at: event.at,
      });
    else if (event.is === "used" && event.isKid)
      beats.push({
        ...NOTHING,
        t: t - 1.4,
        verdict: "used",
        thing: guiseAt(r, t)?.kind ?? null,
        at: event.at,
      });
    else if (event.is === "sea" && event.isKid)
      beats.push({
        ...NOTHING,
        t,
        verdict: "never",
        clever: "sea",
        thing: guiseAt(r, t)?.kind ?? null,
        at: event.at,
      });
    else if (event.is === "doubt" && event.target === r.things.length)
      beats.push({
        ...NOTHING,
        t,
        verdict: "doubted",
        thing: guiseAt(r, t)?.kind ?? null,
        at: event.at,
      });
    else if (event.is === "over" && event.how === "home")
      beats.push({
        ...NOTHING,
        t: t - 0.5,
        verdict: "home",
        at: r.house.clock,
      });
  }
  const close = passed(r);
  if (close) beats.push(close);
  return beats
    .map((b, i) => ({ b, w: WEIGHT[b.verdict] - i * 0.01 }))
    .sort((p, q) => q.w - p.w)
    .slice(0, MOST)
    .map(({ b }) => b)
    .sort((p, q) => p.t - q.t);
}

/** The nearest she came to what you were at the end, and why she went on. */
function passed(r: Round): Beat | null {
  // Looked right at, and not found as that afterwards.
  for (const { t, event } of [...r.log].reverse()) {
    if (event.is === "gasp" || event.is === "tag") break;
    if (event.is !== "pass" || !event.looks) continue;
    const { good } = event.looks;
    const was = guiseAt(r, t);
    return {
      ...NOTHING,
      // While she is still looking.
      t: Math.max(0, t - 0.6),
      verdict: "never",
      clever:
        (isSwapped(r, was) && "swap") || CLEVER[good?.is ?? "dim"] || null,
      thing: was?.kind ?? null,
      at: event.at,
      looks: event.looks,
    };
  }
  const { gap, t, at } = r.nearest;
  const was = guiseAt(r, t);
  const isOver = r.log.some(
    (l) =>
      l.t > t &&
      (l.event.is === "gasp" || l.event.is === "tag") &&
      guiseAt(r, l.t - 0.05)?.t === was?.t
  );
  if (!was || isOver || gap > 4) return null;
  const { kind } = was;
  const clever: Clever = !kind
    ? "cover"
    : isSwapped(r, was)
      ? "swap"
      : was.at.spot
        ? "cover"
        : hasKin(r.house, r.things, { kind, ...was.at })
          ? "kin"
          : was.at.isUp
            ? "shelf"
            : null;
  return { ...NOTHING, t, verdict: "never", clever, thing: was.kind, at };
}

/** You stood in for one that you had taken away. */
const isSwapped = (r: Round, was: Guise | null): boolean =>
  was !== null &&
  r.gran.mind.known.some(
    (k) =>
      k.kind === was.kind &&
      k.f === was.at.f &&
      Math.abs(k.x - was.at.x) < 0.4 &&
      r.things.some((o) => o.key === k.key && o.isTouched)
  );

function before(
  r: Round,
  i: number,
  is: (e: Round["log"][number]["event"]) => boolean
): Round["log"][number] | null {
  for (let j = i - 1; j >= 0; j -= 1) if (is(r.log[j].event)) return r.log[j];
  return null;
}

/** What you were, then, and where you had put yourself (null: as you). */
function guiseAt(r: Round, t: number): Guise | null {
  let was: Guise | null = null;
  for (const l of r.log) {
    if (l.t > t) break;
    if (l.event.is === "hid") was = { kind: null, at: l.event.at, t: l.t };
    else if (l.event.is === "fold")
      was = l.event.kind && { kind: l.event.kind, at: l.event.at, t: l.t };
  }
  return was;
}

/**
 * The one thing to be said of your place: what gave it away, if it was the
 * place; or else why she never knew. Found somewhere with nothing wrong with
 * it is luck, and is said to be: that place is worth another go.
 */
export function placeOf(
  beats: readonly Beat[]
): { t: number; how: "good" | "luck" | "bad"; why: Why } | null {
  const last = [...beats].reverse();
  const told = last.find((b) => b.verdict === "told");
  if (told) {
    if (told.looks?.bad) return { t: told.t, how: "bad", why: told.looks.bad };
    return told.looks?.good
      ? { t: told.t, how: "luck", why: told.looks.good }
      : null;
  }
  const never = last.find((b) => b.verdict === "never" && b.looks?.good);
  return never ? { t: never.t, how: "good", why: never.looks!.good! } : null;
}

interface Guise {
  kind: KindId | null;
  at: Seat;
  t: number;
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
