// Server only, for the questions. Pages take their types from machine.ts,
// which never imports the curriculum.
import { QUESTIONS } from "../curriculum";
import { SKILLS } from "../curriculum/skills";
import { placeOfStep } from "../curriculum/steps";
import type { Level, Levels, Question, SkillId, Subject } from "../types";
import type { Item, Result } from "./machine";

export interface Seen {
  questionId: string;
  result: Result;
  at: number;
  dueAt: number;
  wording: 0 | 1;
}

const DAY = 24 * 60 * 60 * 1000;
const DAYS_UNTIL_REVIEW = { knew: 21, learned: 2, not_yet: 1 };

/** Ten minutes or so. With eight they were tired, and guessing, by the end. */
const ROUND_SIZE = 5;
const SHARES: [Subject, number][] = [
  ["reading", 3],
  ["math", 1],
  ["world", 1],
];

/** How many of them come from what a child is working on. */
const FROM_FOCUS = 2;

/** How many of a round's questions are tapped, when the skills have them. */
const TAPPED_LEAST = 1;
const TAPPED_MOST = 2;
/** A tapped question finished this lately isn't brought in to reach the least. */
const TAPPED_REST = 7 * DAY;

/** Nothing about a skill for so long, and one comes before the reviews. */
const NEGLECTED_AFTER = 21 * DAY;

/** Due for review, new at the skill's level, new in its grade, then the rest. */
const DUE = 0;
const NEW = 1;
const NEW_IN_BAND = 2;
const AGAIN = 3;

interface Candidate {
  question: Question;
  tier: typeof DUE | typeof NEW | typeof NEW_IN_BAND | typeof AGAIN;
  /**
   * Smaller goes first within a tier: when it fell due, or was last seen. One
   * that is new has the number of steps in its skill that come before it.
   */
  since: number;
  wording: 0 | 1;
  isRecent: boolean;
}

/** 1-2, 3-4 and 5-6 are a grade each. */
const band = (level: Level) => Math.ceil(level / 2);

function shuffled<T>(list: readonly T[], random: () => number): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Every question this child may be asked: all of each skill's grade. */
function candidatesFor(
  questions: readonly Question[],
  levels: Levels,
  latest: Map<string, Seen>,
  now: number
): Candidate[] {
  const all = questions
    .filter((q) => {
      const level = levels[q.skill];
      return level !== null && band(q.level) === band(level);
    })
    .map((question): Candidate => {
      const last = latest.get(question.id);
      if (!last) {
        const isOwnLevel = question.level === levels[question.skill];
        const tier = isOwnLevel ? NEW : NEW_IN_BAND;
        return { question, tier, since: 0, wording: 0, isRecent: false };
      }
      const isDue = last.dueAt <= now;
      return {
        question,
        tier: isDue ? DUE : AGAIN,
        since: isDue ? last.dueAt : last.at,
        wording: last.wording === 0 ? 1 : 0,
        isRecent: now - last.at < TAPPED_REST,
      };
    });
  return all.map((one) => {
    if (one.tier !== NEW && one.tier !== NEW_IN_BAND) return one;
    const { id, skill } = one.question;
    const place = placeOfStep(id);
    const before = all.filter(
      (c) =>
        c.tier === one.tier &&
        c.question.skill === skill &&
        placeOfStep(c.question.id) < place
    );
    return { ...one, since: before.length };
  });
}

/**
 * Below zero when `a` should be asked before `b`. Reviews go oldest first;
 * otherwise a skill not yet in the round comes before one that is.
 */
function compare(
  a: Candidate,
  b: Candidate,
  uses: (c: Candidate) => number
): number {
  if (a.tier !== b.tier) return a.tier - b.tier;
  const spread = uses(a) - uses(b);
  const age = a.since - b.since;
  return a.tier === DUE ? age || spread : spread || age;
}

/** Moves up to `count` of the best candidates that fit from `pool` to `picked`. */
function take(
  pool: Candidate[],
  picked: Candidate[],
  count: number,
  fits: (c: Candidate) => boolean
): void {
  const uses = (c: Candidate) =>
    picked.filter((p) => p.question.skill === c.question.skill).length;
  for (let n = 0; n < count; n += 1) {
    let best: Candidate | undefined;
    for (const c of pool) {
      if (fits(c) && (!best || compare(c, best, uses) < 0)) best = c;
    }
    if (!best) return;
    pool.splice(pool.indexOf(best), 1);
    picked.push(best);
  }
}

function remove(pool: Candidate[], picked: readonly Candidate[]): void {
  for (const c of picked) if (pool.includes(c)) pool.splice(pool.indexOf(c), 1);
}

const isTapped = (c: Candidate) => c.question.expected.kind === "tap";
const subjectOf = (c: Candidate) => SKILLS[c.question.skill].subject;

/** Below zero when swap `a` costs the round less than swap `b`. */
function compareCosts(a: number[], b: number[]): number {
  const differs = a.findIndex((cost, i) => cost !== b[i]);
  return differs === -1 ? 0 : a[differs] - b[differs];
}

/**
 * Trades one picked candidate for one in the pool, the pair that costs least:
 * a due review is the last to go and the first to come. Subjects keep their
 * shares. Only a place that was being filled may change subject, and what is in
 * `kept` stays.
 */
function swap(
  pool: Candidate[],
  picked: Candidate[],
  kept: readonly Candidate[],
  mayGo: (c: Candidate) => boolean,
  fits: (from: Candidate, to: Candidate) => boolean = () => true
): boolean {
  const uses = (skill: SkillId) =>
    picked.filter((c) => c.question.skill === skill).length;
  const isFilling = (c: Candidate) => {
    const share = SHARES.find(([subject]) => subject === subjectOf(c))![1];
    return picked.filter((p) => subjectOf(p) === subjectOf(c)).length > share;
  };
  let best: { from: Candidate; to: Candidate; costs: number[] } | undefined;
  for (const from of picked.filter((c) => mayGo(c) && !kept.includes(c))) {
    for (const to of pool) {
      if (mayGo(to) || !fits(from, to)) continue;
      if (subjectOf(from) !== subjectOf(to) && !isFilling(from)) continue;
      const isSameSkill = from.question.skill === to.question.skill;
      const spread = isSameSkill
        ? 0
        : uses(to.question.skill) + 1 - uses(from.question.skill);
      const costs = [to.tier - from.tier, spread, to.since, -from.since];
      if (!best || compareCosts(costs, best.costs) < 0) {
        best = { from, to, costs };
      }
    }
  }
  if (!best) return false;
  pool.splice(pool.indexOf(best.to), 1, best.from);
  picked.splice(picked.indexOf(best.from), 1, best.to);
  return true;
}

/**
 * Brings the tapped questions to 1 or 2, as far as the others allow. One that
 * was finished lately only comes in for a spoken one just as fresh in mind.
 */
function balanceTapped(
  pool: Candidate[],
  picked: Candidate[],
  kept: readonly Candidate[]
): void {
  const count = () => picked.filter(isTapped).length;
  while (count() > TAPPED_MOST && swap(pool, picked, kept, isTapped));
  const isRested = (from: Candidate, to: Candidate) =>
    !to.isRecent || from.isRecent;
  while (
    count() < TAPPED_LEAST &&
    swap(pool, picked, kept, (c) => !isTapped(c), isRested)
  );
}

/**
 * How many each subject still needs. What they work on counts, and a place too
 * many for one of the others is reading's: never more than one, so reading
 * keeps two.
 */
function sharesLeft(picked: readonly Candidate[]): [Subject, number][] {
  const left = SHARES.map(([subject, share]): [Subject, number] => [
    subject,
    share - picked.filter((c) => subjectOf(c) === subject).length,
  ]);
  const over = left.reduce((sum, [, n]) => sum + Math.max(0, -n), 0);
  return left.map(([subject, n]) => [
    subject,
    Math.max(0, subject === "reading" ? n - over : n),
  ]);
}

/**
 * Skills that nothing was asked about for three weeks. Reviews that fall due
 * could fill a subject's one place for months, and leave them out. In a child's
 * first three weeks there are none: until then they have never been asked about
 * most skills, and the reviews matter more.
 */
function neglected(
  questions: readonly Question[],
  seen: Seen[],
  now: number
): (c: Candidate) => boolean {
  const skills = new Map(questions.map((q) => [q.id, q.skill]));
  const lately = new Set(
    seen
      .filter(({ at }) => now - at < NEGLECTED_AFTER)
      .map(({ questionId }) => skills.get(questionId))
  );
  const isNew = seen.every(({ at }) => now - at < NEGLECTED_AFTER);
  return (c) => !isNew && !lately.has(c.question.skill);
}

/** The share of each skill's answers that were known outright. */
function knownShares(
  questions: readonly Question[],
  seen: Seen[]
): Map<SkillId, number> {
  const skills = new Map(questions.map((q) => [q.id, q.skill]));
  const counts = new Map<SkillId, { knew: number; all: number }>();
  for (const one of seen) {
    const skill = skills.get(one.questionId);
    if (!skill) continue;
    const count = counts.get(skill) ?? { knew: 0, all: 0 };
    count.all += 1;
    if (one.result === "knew") count.knew += 1;
    counts.set(skill, count);
  }
  return new Map(
    Array.from(counts, ([skill, c]) => [skill, c.knew / c.all] as const)
  );
}

/**
 * An order for `left` with no more than `repeats` places where a skill follows
 * itself, counting the joins with what comes before and after. null: none.
 */
function arrange(
  left: Candidate[],
  before: SkillId,
  after: SkillId,
  repeats: number
): Candidate[] | null {
  if (left.length === 0) {
    return Number(before === after) <= repeats ? [] : null;
  }
  for (let i = 0; i < left.length; i += 1) {
    const { skill } = left[i].question;
    const rest = left.filter((_, j) => j !== i);
    const spare = repeats - Number(skill === before);
    if (spare < 0) continue;
    const order = arrange(rest, skill, after, spare);
    if (order) return [left[i], ...order];
  }
  return null;
}

/** Opens and closes with what goes best, math when nothing stands out. */
function inOrder(
  picked: Candidate[],
  shares: Map<SkillId, number>,
  random: () => number
): Candidate[] {
  const mixed = shuffled(picked, random);
  if (mixed.length < 3) return mixed;
  // A skill never seen is a better bet than one that has never gone well.
  const share = (c: Candidate) => {
    const known = shares.get(c.question.skill);
    return known === 0 ? -1 : (known ?? 0);
  };
  const isMath = (c: Candidate) => Number(subjectOf(c) === "math");
  const [first, last] = mixed
    .slice()
    .sort((a, b) => share(b) - share(a) || isMath(b) - isMath(a));
  const rest = mixed.filter((c) => c !== first && c !== last);
  for (let repeats = 0; repeats <= rest.length; repeats += 1) {
    const middle = arrange(
      rest,
      first.question.skill,
      last.question.skill,
      repeats
    );
    if (middle) return [first, ...middle, last];
  }
  // Every place repeats: one skill is all there is.
  return mixed;
}

/**
 * The questions of a new round, or fewer when there aren't enough this child
 * may be asked.
 */
export function planRound(
  input: {
    levels: Levels;
    seen: Seen[];
    /** The skills they are working on. */
    focus?: readonly SkillId[];
    /** The ones that rest: only what is due to come back is asked. */
    resting?: readonly SkillId[];
    /** They asked for one about this: one that is new, or due. */
    ask?: SkillId | null;
    now: number;
    random: () => number;
  },
  questions: readonly Question[] = QUESTIONS
): Item[] {
  const { levels, seen, focus = [], resting = [], ask, now, random } = input;
  const latest = new Map(
    seen
      .slice()
      .sort((a, b) => a.at - b.at)
      .map((one) => [one.questionId, one])
  );
  const all = shuffled(candidatesFor(questions, levels, latest, now), random);
  const isAsleep = (c: Candidate) =>
    c.tier !== DUE && resting.includes(c.question.skill);
  const pool = all.filter((c) => !isAsleep(c));
  const picked: Candidate[] = [];
  // Ahead of the reviews, as they are waiting for it, and whether it rests or not.
  const asked = all.filter((c) => c.question.skill === ask);
  take(asked, picked, 1, (c) => c.tier !== AGAIN);
  remove(pool, picked);
  // Not one they had lately: that would only be the same again.
  take(
    pool,
    picked,
    FROM_FOCUS - picked.length,
    (c) => c.tier !== AGAIN && focus.includes(c.question.skill)
  );
  const kept = picked.slice();
  const isNeglected = neglected(questions, seen, now);
  for (const [subject, count] of sharesLeft(picked)) {
    const before = picked.length;
    const isOwn = (c: Candidate) => subjectOf(c) === subject;
    const waiting = pool.filter(
      (c) => isNeglected(c) && !resting.includes(c.question.skill)
    );
    take(waiting, picked, Math.min(1, count), isOwn);
    remove(pool, picked);
    kept.push(...picked.slice(before));
    take(pool, picked, count - (picked.length - before), isOwn);
  }
  // A thin subject's places go to the others.
  take(pool, picked, ROUND_SIZE - picked.length, () => true);
  // Sooner one from a skill that rests than a round that is too short.
  const asleep = all.filter((c) => isAsleep(c) && !picked.includes(c));
  take(asleep, picked, ROUND_SIZE - picked.length, () => true);
  balanceTapped(pool, picked, kept);

  return inOrder(picked, knownShares(questions, seen), random).map((c) => ({
    questionId: c.question.id,
    wording: c.wording,
    stage: { at: "ask", tries: 0 },
    unclear: 0,
    failures: 0,
    listen: false,
    isRedo: false,
  }));
}

/**
 * Whether there is a question about a skill that they haven't had, or that is
 * due to come back. Without one, asking for it would only bring the same again.
 */
export function hasFresh(
  skill: SkillId,
  level: Level,
  seen: readonly Seen[],
  now: number,
  questions: readonly Question[] = QUESTIONS
): boolean {
  const latest = new Map<string, Seen>();
  for (const one of seen) {
    const last = latest.get(one.questionId);
    if (!last || last.at <= one.at) latest.set(one.questionId, one);
  }
  return questions.some(
    (q) =>
      q.skill === skill &&
      band(q.level) === band(level) &&
      (latest.get(q.id)?.dueAt ?? 0) <= now
  );
}

/** When a finished question comes back. */
export function nextSeen(
  questionId: string,
  result: Result,
  wording: 0 | 1,
  now: number
): Seen {
  if (result === "needs_parent") {
    throw new Error("The parent decides before this one is remembered");
  }
  const dueAt = now + DAYS_UNTIL_REVIEW[result] * DAY;
  return { questionId, result, wording, at: now, dueAt };
}
