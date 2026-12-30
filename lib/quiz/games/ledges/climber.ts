import { isFact, LADDER, rungOf, TOP_RUNG } from "./facts";

// What the game knows about one child. It stays on their iPad.

export interface Known {
  /** Right first time, so many times in a row. */
  right: number;
  /** How long it takes them lately. */
  ms?: number;
  /** How long it took when they first got it, until they are told it is quick. */
  firstMs?: number;
  /** When it was last asked, counted in sums. */
  at: number;
}

export interface Climber {
  /** The highest they have been. 0: no line on the wall yet. */
  best: number;
  /** Where on the ladder they are. */
  rung: number;
  /** The first climb has found that out. */
  isFound: boolean;
  /** How long a small adding sum takes them. */
  pace: number;
  /** Sums asked, ever. */
  asked: number;
  /** The last few answers, 1 or 0, the newest at the end: of all of them, */
  recent: string;
  /** and of those from the rung they are on. */
  onRung: string;
  facts: Record<string, Known>;
  isQuiet: boolean;
  /** They have been told how the ledges work, and about the ink. */
  hasSeen: { hop: boolean; ink: boolean };
}

export const USUAL_PACE = 3_500;
const RECENT = 20;
const ON_RUNG = 8;

export const newClimber = (): Climber => ({
  best: 0,
  rung: 0,
  isFound: false,
  pace: USUAL_PACE,
  asked: 0,
  recent: "",
  onRung: "",
  facts: {},
  isQuiet: false,
  hasSeen: { hop: false, ink: false },
});

/**
 * Whether the clock may run on it. Right first time twice; once will do for
 * something from a rung they are already past.
 */
export function isKnown(climber: Climber, id: string): boolean {
  const right = climber.facts[id]?.right ?? 0;
  return right >= 2 || (right === 1 && rungOf(id) < climber.rung);
}

export const loadOf = (id: string) => LADDER[rungOf(id)].load;

const between = (low: number, n: number, high: number) =>
  Math.min(high, Math.max(low, n));
/** Halfway in how many times as long, not in seconds. */
const towards = (old: number, now: number, part: number) =>
  Math.exp(Math.log(old) * (1 - part) + Math.log(now) * part);

/** How long this one should take this child. */
export function expectedMs(climber: Climber, id: string): number {
  const usual = climber.pace * loadOf(id);
  const own = climber.facts[id]?.ms;
  return own ? towards(usual, own, 0.5) : usual;
}

const share = (marks: string) =>
  marks === "" ? null : marks.replace(/0/g, "").length / marks.length;
/** How many of the last twenty were right. null: too few to say. */
export const accuracy = ({ recent }: Climber) =>
  recent.length < 8 ? null : share(recent);

/** Nobody's thinking is timed for longer than this. */
const LONGEST_MS = 30_000;

/** After an answer: what they know, how quick they are, and where that puts them. */
export function learn(
  climber: Climber,
  id: string,
  isRight: boolean,
  ms: number
): Climber {
  const { facts } = climber;
  const old = facts[id];
  const took = between(400, ms, LONGEST_MS);
  const asked = climber.asked + 1;
  const now: Known = isRight
    ? {
        right: Math.min(9, (old?.right ?? 0) + 1),
        ms: old?.ms ? towards(old.ms, took, 0.5) : took,
        firstMs: old?.firstMs ?? took,
        at: asked,
      }
    : { ...old, right: 0, at: asked };
  const mark = isRight ? "1" : "0";
  const next: Climber = {
    ...climber,
    asked,
    pace: isRight
      ? between(700, towards(climber.pace, took / loadOf(id), 0.12), 12_000)
      : climber.pace,
    recent: (climber.recent + mark).slice(-RECENT),
    onRung:
      climber.isFound && rungOf(id) === climber.rung
        ? (climber.onRung + mark).slice(-ON_RUNG)
        : climber.onRung,
    facts: { ...facts, [id]: now },
  };
  return next.isFound ? settle(next) : next;
}

/** Up or down a rung, by itself, when the last few on it say so. */
function settle(climber: Climber): Climber {
  const { rung, onRung, recent } = climber;
  const right = share(onRung) ?? 0;
  const isDone =
    onRung.length >= ON_RUNG &&
    right >= 0.85 &&
    (accuracy(climber) ?? 1) >= 0.85;
  const isBeyond =
    (onRung.length >= ON_RUNG && right <= 0.5) ||
    (recent.length >= RECENT && (share(recent) ?? 1) < 0.62);
  const to = between(0, rung + (isDone ? 1 : isBeyond ? -1 : 0), TOP_RUNG);
  if (to === rung) return climber;
  // Counted afresh, or one bad run would take them all the way down.
  return { ...climber, rung: to, onRung: "", recent: isDone ? recent : "" };
}

/** The ink ran out: they need longer for this one than we thought. */
export function wasTooSlow(climber: Climber, id: string, ms: number): Climber {
  const old = climber.facts[id];
  if (!old) return climber;
  const took = between(400, ms * 1.4, LONGEST_MS);
  return {
    ...climber,
    pace: towards(climber.pace, Math.max(climber.pace, took / loadOf(id)), 0.2),
    facts: {
      ...climber.facts,
      [id]: { ...old, ms: old.ms ? towards(old.ms, took, 0.5) : took },
    },
  };
}

/** Whatever was kept, as far as it makes sense. */
export function mend(kept: unknown): Climber {
  const fresh = newClimber();
  if (!kept || typeof kept !== "object") return fresh;
  const from = kept as Partial<Record<keyof Climber, unknown>>;
  const number = (
    value: unknown,
    low: number,
    high: number,
    otherwise: number
  ) =>
    typeof value === "number" && Number.isFinite(value)
      ? between(low, value, high)
      : otherwise;
  const marks = (value: unknown, most: number) =>
    typeof value === "string" && /^[01]*$/.test(value)
      ? value.slice(-most)
      : "";
  const seen = (from.hasSeen ?? {}) as Partial<Climber["hasSeen"]>;
  const facts: Climber["facts"] = {};
  if (from.facts && typeof from.facts === "object") {
    for (const [id, value] of Object.entries(from.facts)) {
      if (!isFact(id) || !value || typeof value !== "object") continue;
      const one = value as Partial<Record<keyof Known, unknown>>;
      const ms = number(one.ms, 400, LONGEST_MS, 0);
      const firstMs = number(one.firstMs, 400, LONGEST_MS, 0);
      facts[id] = {
        right: Math.round(number(one.right, 0, 9, 0)),
        at: Math.round(number(one.at, 0, 1e9, 0)),
        ...(ms && { ms }),
        ...(firstMs && { firstMs }),
      };
    }
  }
  return {
    best: Math.round(number(from.best, 0, 999, 0)),
    rung: Math.round(number(from.rung, 0, TOP_RUNG, 0)),
    isFound: from.isFound === true,
    pace: number(from.pace, 700, 12_000, USUAL_PACE),
    asked: Math.round(number(from.asked, 0, 1e9, 0)),
    recent: marks(from.recent, RECENT),
    onRung: marks(from.onRung, ON_RUNG),
    facts,
    isQuiet: from.isQuiet === true,
    hasSeen: { hop: seen?.hop === true, ink: seen?.ink === true },
  };
}
