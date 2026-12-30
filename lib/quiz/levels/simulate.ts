import { QUESTIONS } from "../curriculum";
import { SKILLS } from "../curriculum/skills";
import { nextSeen, planRound, type Seen } from "../round/plan";
import type { Level, Levels, Question, SkillId, Subject } from "../types";
import {
  afterRound,
  firstPaces,
  gradeOf,
  restingOf,
  SKILL_IDS,
  type CountIn,
  type Decided,
  type LevelState,
} from "./rules";

// Made-up children playing hundreds of rounds, to see what the rules do to
// them. Only the tests use it.

const DAY = 24 * 60 * 60 * 1000;
/** In rounds, at five a week. */
const EIGHT_WEEKS = 40;
const START = Date.UTC(2030, 0, 7, 18);
export const SUBJECTS: Subject[] = ["reading", "math", "world"];

export interface Pretend {
  /** What they can do, as a level: at their own they know half of it. */
  starts: number;
  /** How much one skill differs from another. */
  spread: number;
  /** What they learn from one question. */
  learns: number;
  /** The level a grown-up chose for all of them. */
  level: Level;
}

export const CHILDREN: Record<string, Pretend> = {
  strong: { starts: 4.5, spread: 0.6, learns: 0.05, level: 1 },
  average: { starts: 2, spread: 0.6, learns: 0.04, level: 1 },
  struggling: { starts: 0.2, spread: 0.5, learns: 0.02, level: 1 },
  /** Everything is far too hard at first: a grown-up guessed wrong. */
  overrated: { starts: 1, spread: 0.5, learns: 0.03, level: 4 },
  /** Good at all of it but one skill in each subject. */
  lopsided: { starts: 4, spread: 0, learns: 0.03, level: 1 },
};
const WEAK: readonly SkillId[] = ["main-idea", "time-money", "science"];

/** mulberry32: the same children every time. */
export function randomFrom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Every grade of every skill with so many questions, for what is to come. */
export function fullBank(each: number): Question[] {
  return SKILL_IDS.flatMap((skill) => {
    const own = QUESTIONS.filter((one) => one.skill === skill);
    return ([1, 2, 3, 4, 5, 6] as Level[]).flatMap((level) =>
      Array.from({ length: each / 2 }, (_, i): Question => {
        const like = own[(level + i) % own.length];
        const id = `${skill}-${level}-${String(i + 1).padStart(3, "0")}`;
        return { ...like, id, level };
      })
    );
  });
}

export interface Life {
  levels: Levels;
  ability: Record<SkillId, number>;
  ups: number;
  downs: number;
  /** Went one way and then back, all skills together. */
  turns: number;
  /** The same, into a grade and out of it again or the other way. */
  gradeTurns: number;
  /** The most any one skill did that. */
  mostTurns: number;
  /** The most rounds in a row with nothing from a subject. */
  silence: Record<Subject, number>;
  /** Of the answers in the second half, by when the levels have settled. */
  knew: number;
  notYet: number;
  /** The most rounds in a row with nothing about a skill that is awake. */
  skillSilence: number;
  /** The most rounds in a row that a skill rested. */
  longestNap: number;
  /** The most rounds in a row, all in one nap, with nothing about it. */
  napSilence: number;
  /** Naps with nothing asked for over eight weeks, and naps in all. */
  silentNaps: number;
  naps: number;
  /** Of all skills in all rounds. */
  restingShare: number;
  /** Of all questions, those they had had before. */
  repeats: number;
  firstUp: number | null;
  /** How many rounds had fewer than five questions. */
  shortRounds: number;
  /** Could do it, was let, and still sat below it for so many rounds. */
  longestStuck: number;
}

export function live(
  child: Pretend,
  rounds: number,
  random: () => number,
  questions: readonly Question[] = QUESTIONS,
  isLopsided = false
): Life {
  const countIn: CountIn = (skill, grade) =>
    questions.filter((q) => q.skill === skill && gradeOf(q.level) === grade)
      .length;
  const counts = new Map(
    SKILL_IDS.flatMap((id) =>
      [1, 2, 3, 4].map((g): [string, number] => [`${id}${g}`, countIn(id, g)])
    )
  );
  const count: CountIn = (skill, grade) => counts.get(`${skill}${grade}`) ?? 0;
  const byId = new Map(questions.map((q) => [q.id, q]));
  const ability = Object.fromEntries(
    SKILL_IDS.map((id) => [
      id,
      child.starts +
        (random() * 2 - 1) * child.spread -
        (isLopsided && WEAK.includes(id) ? 3.5 : 0),
    ])
  ) as Record<SkillId, number>;
  const levels = Object.fromEntries(
    SKILL_IDS.map((id) => [id, child.level])
  ) as Levels;
  let state: LevelState = {
    levels,
    paces: firstPaces(levels, START - 30 * DAY),
    moves: [],
    focus: [],
  };
  const seen = new Map<string, Seen>();
  const quiet = new Map<string, number>();
  const longest = new Map<string, number>();
  const hush = (key: string, isQuiet: boolean) => {
    const now = isQuiet ? (quiet.get(key) ?? 0) + 1 : 0;
    quiet.set(key, now);
    longest.set(key, Math.max(longest.get(key) ?? 0, now));
  };
  const moved: {
    skill: SkillId;
    by: number;
    round: number;
    isGrade: boolean;
  }[] = [];
  const late: Decided[] = [];
  let [naps, repeats, asked, shortRounds] = [0, 0, 0, 0];
  let [napCount, silentNaps] = [0, 0];

  for (let n = 0; n < rounds; n += 1) {
    // Five evenings a week, and approved an hour later.
    const now = START + (Math.floor(n / 5) * 7 + (n % 5)) * DAY;
    const resting = restingOf(state, now, count);
    naps += resting.length;
    const items = planRound(
      {
        levels: state.levels,
        focus: [],
        resting,
        seen: Array.from(seen.values()),
        now,
        random,
      },
      questions
    );
    if (items.length < 5) shortRounds += 1;
    const results = items.map(({ questionId, wording }) => {
      const { skill, level } = byId.get(questionId)!;
      const before = seen.get(questionId);
      if (before) repeats += 1;
      asked += 1;
      const p =
        1 /
        (1 + Math.exp(-1.4 * (ability[skill] + (before ? 0.6 : 0) - level)));
      const dice = random();
      const result: Decided =
        dice < p ? "knew" : dice < p + (1 - p) * 0.55 ? "learned" : "not_yet";
      ability[skill] = Math.min(8, ability[skill] + child.learns);
      if (n >= rounds / 2) late.push(result);
      seen.set(questionId, nextSeen(questionId, result, wording, now));
      return { skill, result };
    });
    const subjects = new Set(results.map(({ skill }) => SKILLS[skill].subject));
    SUBJECTS.forEach((one) => hush(one, !subjects.has(one)));
    const skills = new Set(results.map(({ skill }) => skill));
    for (const id of SKILL_IDS) {
      const level = state.levels[id]!;
      const isAsked = count(id, gradeOf(level)) > 0;
      const isResting = resting.includes(id);
      hush(`awake ${id}`, isAsked && !isResting && !skills.has(id));
      hush(`nap ${id}`, isResting);
      hush(`quiet nap ${id}`, isResting && !skills.has(id));
      if (quiet.get(`nap ${id}`) === 1) napCount += 1;
      if (quiet.get(`quiet nap ${id}`) === EIGHT_WEEKS + 1) silentNaps += 1;
      // Two levels under what they can do, with somewhere to go.
      const next = Math.min(6, level + 1) as Level;
      const isOpen =
        level < 6 &&
        (gradeOf(next) === gradeOf(level) || count(id, gradeOf(next)) >= 3);
      hush(
        `stuck ${id}`,
        isAsked && isOpen && ability[id] >= level + 2 && !isResting
      );
    }
    const day = new Date(now).toISOString().slice(0, 10);
    const after = afterRound(
      state,
      { id: `r${n}`, createdAt: now, day, results },
      now + DAY / 24,
      count
    );
    after.moves
      .filter((one) => !state.moves.includes(one))
      .forEach(({ skill, from, to }) =>
        moved.push({
          skill,
          by: to! - from!,
          round: n,
          isGrade: gradeOf(to!) !== gradeOf(from!),
        })
      );
    state = after;
  }

  const turnsOf = (list: typeof moved) =>
    SKILL_IDS.map((id) => {
      const own = list.filter(({ skill }) => skill === id);
      return own.filter((one, i) => i > 0 && one.by !== own[i - 1].by).length;
    });
  const sum = (list: number[]) => list.reduce((all, n) => all + n, 0);
  const turns = turnsOf(moved);
  const share = (result: Decided) =>
    late.filter((one) => one === result).length / late.length;
  const most = (start: string) =>
    Math.max(
      ...Array.from(longest)
        .filter(([key]) => key.startsWith(start))
        .map(([, n]) => n)
    );
  return {
    levels: state.levels,
    ability,
    ups: moved.filter(({ by }) => by > 0).length,
    downs: moved.filter(({ by }) => by < 0).length,
    turns: sum(turns),
    gradeTurns: sum(turnsOf(moved.filter(({ isGrade }) => isGrade))),
    mostTurns: Math.max(...turns),
    knew: share("knew"),
    notYet: share("not_yet"),
    silence: Object.fromEntries(
      SUBJECTS.map((one) => [one, longest.get(one) ?? 0])
    ) as Life["silence"],
    skillSilence: most("awake"),
    longestNap: most("nap"),
    napSilence: most("quiet nap"),
    silentNaps,
    naps: napCount,
    restingShare: naps / rounds / SKILL_IDS.length,
    repeats: repeats / asked,
    firstUp: moved.find(({ by }) => by > 0)?.round ?? null,
    shortRounds,
    longestStuck: most("stuck"),
  };
}
