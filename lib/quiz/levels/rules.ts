import type { Day } from "../boat/view";
import { SKILLS } from "../curriculum/skills";
import type { Level, Levels, SkillId } from "../types";
import { AWAKE_DAYS, type LevelMove, type Nap, type UndoMove } from "./view";

// When a level moves by itself, and which skills rest while others catch up.
// Nothing here reads or writes anything: what is known comes in, and what is
// known after that goes out.

const DAY_MS = 24 * 60 * 60 * 1000;

/** Known at once, on so many days in a row: one level up. */
export const UP_DAYS = 2;
/** The same, into the next grade. */
export const UP_GRADE_DAYS = 3;
/** And then none of the last few may be one they didn't get. */
export const CLEAN_LAST = 4;
/** Nothing but "not yet" on so many days in a row: one level down. */
export const DOWN_DAYS = 2;
/** Skills that may go up with one round. The others go with the next. */
export const UPS_A_ROUND = 2;
/**
 * One that went down stays there for so long before it may go up again. Without
 * it the same skill goes up and down all year: simulate.ts shows it.
 */
export const SETTLE_DAYS = 28;
/** For so long a level that a grown-up chose doesn't go down. */
export const HELD_DAYS = 14;
/** A grade has to have so many questions about a skill to move into it. */
export const ENOUGH_QUESTIONS = 3;
/** So many levels ahead of the lowest in its subject, and it rests. */
export const AHEAD = 2;
/** Until so much was asked about the lowest, nobody knows that it is. */
export const ENOUGH_ANSWERS = 3;
/** In every subject so many stay awake, whatever happens. */
export const LEAST_AWAKE = 2;

/** No rule looks further back. */
const KEPT = 12;
const MOVES_KEPT = 40;

export type Decided = "knew" | "learned" | "not_yet";

/** How one question went, in a round a grown-up has approved. */
export interface Counted {
  roundId: string;
  day: Day;
  result: Decided;
}

/** What is counted for one skill, from `since` on. */
export interface Pace {
  /**
   * When counting began: the last move, or the first approval there ever was
   * with these rules. A round begun before that says nothing.
   */
  since: number;
  went: Counted[];
  /** The last move was down, by the rule. */
  isSettling: boolean;
  /** Questions answered in all, moves or not. */
  answers: number;
  /** The grades they have had a question from, so that one can fall due. */
  grades: number[];
  /** When a grown-up last chose the level. null: nobody knows. */
  setAt: number | null;
  /** Somebody woke it up. It isn't put to rest again before that. */
  awakeUntil: number | null;
}

export interface LevelState {
  levels: Levels;
  paces: Partial<Record<SkillId, Pace>>;
  /** The newest last. */
  moves: LevelMove[];
  focus: readonly SkillId[];
}

/** How many questions there are about a skill in a grade. */
export type CountIn = (skill: SkillId, grade: number) => number;

export interface PlayedRound {
  id: string;
  createdAt: number;
  /** Which day it was at home when it was played. */
  day: Day;
  results: { skill: SkillId; grade: number; result: Decided }[];
}

export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];
const SUBJECT_SKILLS = (["reading", "math", "world"] as const).map((subject) =>
  SKILL_IDS.filter((id) => SKILLS[id].subject === subject)
);

/** 1-2, 3-4 and 5-6 are a grade each. */
export const gradeOf = (level: Level): number => Math.ceil(level / 2);

const newPace = (since: number, setAt: number | null): Pace => ({
  since,
  went: [],
  isSettling: false,
  answers: 0,
  grades: [],
  setAt,
  awakeUntil: null,
});

/** From one level to the next, there have to be questions to go to. */
const mayEnter = (
  skill: SkillId,
  from: Level,
  to: Level,
  countIn: CountIn
): boolean =>
  gradeOf(from) === gradeOf(to) ||
  countIn(skill, gradeOf(to)) >= ENOUGH_QUESTIONS;

const mayRise = (skill: SkillId, level: Level, countIn: CountIn): boolean =>
  level < 6 && mayEnter(skill, level, (level + 1) as Level, countIn);

/** One entry for each day, in order. */
function byDay(went: readonly Counted[]): { day: Day; results: Decided[] }[] {
  const days = new Map<Day, Decided[]>();
  for (const { day, result } of went) {
    days.set(day, [...(days.get(day) ?? []), result]);
  }
  return Array.from(days, ([day, results]) => ({ day, results })).sort(
    (a, b) => (a.day < b.day ? -1 : 1)
  );
}

/** The days a level up is from. null: it stays. */
function upDays(
  skill: SkillId,
  level: Level,
  pace: Pace,
  now: number,
  countIn: CountIn
): Day[] | null {
  const isSettling = pace.isSettling && now - pace.since < SETTLE_DAYS * DAY_MS;
  if (isSettling || !mayRise(skill, level, countIn)) return null;
  const isNewGrade = gradeOf((level + 1) as Level) !== gradeOf(level);
  const days = byDay(pace.went);
  const last = days.slice(-(isNewGrade ? UP_GRADE_DAYS : UP_DAYS));
  const isKnown =
    last.length === (isNewGrade ? UP_GRADE_DAYS : UP_DAYS) &&
    last.every(
      ({ results }) => results.includes("knew") && !results.includes("not_yet")
    );
  const lately = days.flatMap(({ results }) => results).slice(-CLEAN_LAST);
  if (!isKnown || (isNewGrade && lately.includes("not_yet"))) return null;
  return last.map(({ day }) => day);
}

/** The days a level down is from. null: it stays. */
function downDays(
  skill: SkillId,
  level: Level,
  pace: Pace,
  now: number,
  countIn: CountIn
): Day[] | null {
  const isHeld = pace.setAt !== null && now - pace.setAt < HELD_DAYS * DAY_MS;
  if (level === 1 || isHeld) return null;
  if (!mayEnter(skill, level, (level - 1) as Level, countIn)) return null;
  const last = byDay(pace.went).slice(-DOWN_DAYS);
  const isOver =
    last.length === DOWN_DAYS &&
    last.every(({ results }) => results.every((one) => one === "not_yet"));
  return isOver ? last.map(({ day }) => day) : null;
}

/**
 * The skills that rest: what is due from before is asked about them, and nothing
 * new, so that the lowest in the subject can catch up. Not before they have had
 * one of its grade: until then nothing falls due, and it would be silent.
 */
export function restingOf(
  { levels, paces, focus }: Omit<LevelState, "moves">,
  now: number,
  countIn: CountIn
): SkillId[] {
  return SUBJECT_SKILLS.flatMap((ids) => {
    const asked = ids.flatMap((id) => {
      const level = levels[id];
      return level !== null && countIn(id, gradeOf(level)) > 0
        ? [{ id, level }]
        : [];
    });
    // One that can't go up for want of questions would never catch up.
    const behind = asked.filter(
      ({ id, level }) =>
        (paces[id]?.answers ?? 0) >= ENOUGH_ANSWERS &&
        mayRise(id, level, countIn)
    );
    if (behind.length === 0) return [];
    const lowest = Math.min(...behind.map(({ level }) => level));
    return asked
      .filter(
        ({ id, level }) =>
          level - lowest >= AHEAD &&
          paces[id]?.grades.includes(gradeOf(level)) &&
          !focus.includes(id) &&
          (paces[id]?.awakeUntil ?? 0) <= now
      )
      .sort((a, b) => b.level - a.level)
      .slice(0, Math.max(0, asked.length - LEAST_AWAKE))
      .map(({ id }) => id);
  });
}

/** Whether a skill rests, or would if nobody had woken it. */
export function napOf(
  state: Omit<LevelState, "moves">,
  skill: SkillId,
  now: number,
  countIn: CountIn
): Nap | null {
  if (restingOf(state, now, countIn).includes(skill)) return { is: "resting" };
  const until = state.paces[skill]?.awakeUntil ?? 0;
  if (state.levels[skill] === null || until <= now) return null;
  return { is: "awake", until };
}

/**
 * The newest move up that still stands, from after the last round was begun.
 * null: there is none. For the child, so never one down.
 */
export function newsOf(
  { levels, moves }: Pick<LevelState, "levels" | "moves">,
  lastBegun: number
): SkillId | null {
  const newest = moves
    .slice()
    .reverse()
    .find(
      ({ skill, from, to, at, by }) =>
        by === "rule" &&
        at > lastBegun &&
        to === levels[skill] &&
        (to ?? 0) > (from ?? 0)
    );
  return newest?.skill ?? null;
}

const withMoves = (state: LevelState, moves: LevelMove[]): LevelMove[] =>
  [...state.moves, ...moves].slice(-MOVES_KEPT);

/**
 * What a round comes to that a grown-up has just approved. The same round again
 * changes nothing: it was begun before the last move, or it is counted already.
 */
export function afterRound(
  state: LevelState,
  round: PlayedRound,
  now: number,
  countIn: CountIn
): LevelState {
  const levels = { ...state.levels };
  const paces = { ...state.paces };
  for (const skill of SKILL_IDS) {
    if (levels[skill] === null) continue;
    const pace = paces[skill] ?? newPace(now, null);
    const isCounted =
      round.createdAt <= pace.since ||
      pace.went.some(({ roundId }) => roundId === round.id);
    const own = round.results.filter((one) => one.skill === skill);
    const went = isCounted
      ? []
      : own.map(({ result }) => ({
          roundId: round.id,
          day: round.day,
          result,
        }));
    // Counted or not, they have had these.
    const grades = [...pace.grades, ...own.map(({ grade }) => grade)];
    paces[skill] = {
      ...pace,
      went: [...pace.went, ...went].slice(-KEPT),
      answers: pace.answers + went.length,
      grades: Array.from(new Set(grades)).sort(),
    };
  }

  const resting = restingOf({ ...state, levels, paces }, now, countIn);
  const moves: LevelMove[] = [];
  const move = (skill: SkillId, by: 1 | -1, days: Day[]) => {
    const from = levels[skill]!;
    const to = (from + by) as Level;
    levels[skill] = to;
    paces[skill] = {
      ...paces[skill]!,
      since: now,
      went: [],
      isSettling: by < 0,
    };
    moves.push({ skill, from, to, at: now, by: "rule", days });
  };
  const ups: { skill: SkillId; level: Level; since: number; days: Day[] }[] =
    [];
  for (const skill of SKILL_IDS) {
    const level = levels[skill];
    const pace = paces[skill];
    if (level === null || !pace) continue;
    const down = downDays(skill, level, pace, now, countIn);
    if (down) move(skill, -1, down);
    else if (!resting.includes(skill)) {
      const days = upDays(skill, level, pace, now, countIn);
      if (days) ups.push({ skill, level, since: pace.since, days });
    }
  }
  // The lowest first, then the one that has waited longest.
  ups
    .sort((a, b) => a.level - b.level || a.since - b.since)
    .slice(0, UPS_A_ROUND)
    .forEach(({ skill, days }) => move(skill, 1, days));
  return { ...state, levels, paces, moves: withMoves(state, moves) };
}

/**
 * Takes back one move, as a grown-up's choice. null: it was changed again since,
 * and what they saw is not how it is. Taken back already, it stays as it is.
 */
export function undo(
  state: LevelState,
  move: UndoMove,
  now: number
): LevelState | null {
  const { skill, at, from, to } = move;
  const own = state.moves.filter((one) => one.skill === skill);
  const place = own.findIndex(
    (one) =>
      one.by === "rule" && one.at === at && one.from === from && one.to === to
  );
  if (place === -1) return null;
  const since = own.slice(place + 1);
  const level = state.levels[skill];
  if (since.length === 0 && level === to) {
    return setByHand(state, { [skill]: from }, now);
  }
  const [back] = since;
  const isUndone =
    since.length === 1 &&
    back.by === "grown_up" &&
    back.to === from &&
    level === from;
  return isUndone ? state : null;
}

/** A grown-up's choice always counts, and the counting begins again. */
export function setByHand(
  state: LevelState,
  changes: Partial<Levels>,
  now: number
): LevelState {
  const paces = { ...state.paces };
  const moves: LevelMove[] = [];
  for (const skill of SKILL_IDS) {
    const from = state.levels[skill];
    const to = changes[skill];
    if (to === undefined || to === from) continue;
    const { answers = 0, grades = [] } = paces[skill] ?? {};
    paces[skill] = { ...newPace(now, now), answers, grades };
    moves.push({ skill, from, to, at: now, by: "grown_up" });
  }
  return {
    ...state,
    levels: { ...state.levels, ...changes },
    paces,
    moves: withMoves(state, moves),
  };
}

/** For a child who has just been added: each level is a grown-up's choice. */
export const firstPaces = (levels: Levels, now: number): LevelState["paces"] =>
  Object.fromEntries(
    SKILL_IDS.filter((id) => levels[id] !== null).map((id) => [
      id,
      newPace(now, now),
    ])
  );

/**
 * Wakes one that rests, or lets one rest again that was woken. null: there is
 * nothing to do.
 */
export function wake(
  state: Omit<LevelState, "moves">,
  skill: SkillId,
  isAwake: boolean,
  now: number,
  countIn: CountIn
): LevelState["paces"] | null {
  const nap = napOf(state, skill, now, countIn);
  if (nap?.is !== (isAwake ? "resting" : "awake")) return null;
  const pace = state.paces[skill] ?? newPace(now, null);
  const awakeUntil = isAwake ? now + AWAKE_DAYS * DAY_MS : null;
  return { ...state.paces, [skill]: { ...pace, awakeUntil } };
}
