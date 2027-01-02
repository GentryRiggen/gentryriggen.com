import { hasKin } from "./eye";
import type {
  ClueKind,
  KindId,
  Odd,
  Place,
  Round,
  Seat,
  Target,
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

const NOTHING = { clue: null, odd: null, clever: null, thing: null };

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
      beats.push({
        ...NOTHING,
        t: told?.t ?? t,
        verdict: "told",
        clue,
        odd: noticed?.odd ?? null,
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
    : r.gran.mind.known.some(
          (k) =>
            k.kind === was.kind &&
            k.f === was.at.f &&
            Math.abs(k.x - was.at.x) < 0.4 &&
            r.things.some((o) => o.key === k.key && o.isTouched)
        )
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
