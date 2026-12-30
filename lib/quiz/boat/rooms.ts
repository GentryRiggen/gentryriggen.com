import type { Page } from "../curriculum/pages";
import { SKILLS } from "../curriculum/skills";
import type { Nap } from "../levels/view";
import type { Result } from "../round/machine";
import type { Level, Levels, SkillId } from "../types";
import { freshIn, pathOf, type Step } from "./path";
import type {
  Day,
  GrownBoat,
  GrownSkill,
  KidBoat,
  KidRoom,
  Mark,
  Sheet,
} from "./view";

// What a child's past makes of the boat, with no database. It is worked out
// afresh every time, and every rule only ever adds: a right answer that
// counted once always will, so ink never comes off.

export type Decided = Exclude<Result, "needs_parent">;

/** How one question went, one time. */
export interface Went {
  questionId: string;
  result: Decided;
  /** When. null: it is only known that it did. */
  at: number | null;
  /** When its round was sent, to put them in order. */
  sentAt: number;
}

/** Dunno's own work was checked. */
export interface Checked {
  questionId: string;
  /** They told him what was wrong. Else they only had a go. */
  isExplained: boolean;
  at: number | null;
}

export interface Past {
  /** From rounds a grown-up has approved, and no others. */
  went: Went[];
  /** This counts from the moment it is over, as it does on Today. */
  checked: Checked[];
  /** In rounds nobody has approved yet: put to them, and no more is said. */
  asked: string[];
  /** Questions whose answer they may see: nobody will ask them soon. */
  mayShow: ReadonlySet<string>;
}

export interface BoatInput extends Past {
  levels: Levels;
  focus: readonly SkillId[];
  /** The ones that rest, or would. */
  naps: Partial<Record<SkillId, Nap>>;
  /** They asked for one about this. */
  wanted: SkillId | null;
  /** What there is to learn in each, the easiest first. */
  steps: Record<SkillId, readonly Step[]>;
  /** When the newest round that a grown-up has approved was sent. */
  approvedLast: number | null;
  /** The newest one to go up, while that is news. */
  up: SkillId | null;
  /** Whether there is anything to ask about it, at that level. */
  hasAny: (skill: SkillId, level: Level) => boolean;
  /** Whether one of those is new to them, or due to come back. */
  hasFresh: (skill: SkillId, level: Level) => boolean;
  /** Which day that was where they are. */
  dayOf: (at: number) => Day;
  pageOf: (questionId: string) => Page | undefined;
}

export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

const LATELY = 5;
const MOST_NAMED = 3;
/** Fewer than this say nothing about a skill, either way. */
const ENOUGH_FOR_HELP = 2;
const ENOUGH_FOR_FLYING = 3;
const WORTH: Record<Decided, number> = { knew: 1, learned: 0.5, not_yet: 0 };

/**
 * A question's skill and level are in its id, so one that has left the
 * curriculum still counts. null: not one of ours, but a set of a grown-up's.
 */
export function placeOf(
  questionId: string
): { skill: SkillId; level: Level } | null {
  const [, skill, level] = /^([a-z-]+)-([1-6])-\d{3}$/.exec(questionId) ?? [];
  return skill && Object.prototype.hasOwnProperty.call(SKILLS, skill)
    ? { skill: skill as SkillId, level: Number(level) as Level }
    : null;
}

interface OfDay {
  questionId: string;
  result: Decided;
  day: Day | null;
}

const isRight = ({ result }: OfDay) => result !== "not_yet";

/** The first and the second day with a right answer. */
function rightDays(went: readonly OfDay[]): Day[] {
  const days = went.flatMap((one) => (isRight(one) && one.day) || []);
  return Array.from(new Set(days)).sort();
}

const isInkedIn = (went: readonly OfDay[]) => rightDays(went).length >= 2;

const levelOf = (questionId: string): number => placeOf(questionId)!.level;
const gradeOf = (questionId: string) => Math.ceil(levelOf(questionId) / 2);

function moreIn(went: readonly OfDay[]): 0 | 1 | 2 {
  const grades = [1, 2, 3].filter((grade) =>
    isInkedIn(went.filter(({ questionId }) => gradeOf(questionId) === grade))
  );
  return Math.max(0, grades.length - 1) as 0 | 1 | 2;
}

/** The newest go at each question, the newest question last. */
function newestOfEach(went: readonly OfDay[]): OfDay[] {
  const newest = new Map<string, OfDay>();
  for (const one of went) {
    newest.delete(one.questionId);
    newest.set(one.questionId, one);
  }
  return Array.from(newest.values());
}

const lastOf = <T>(list: readonly T[]): T | undefined => list[list.length - 1];

/** One that stumped them, and that they got on a later day and still have. */
function changeIn(
  went: readonly OfDay[],
  newest: readonly OfDay[]
): { then: OfDay; now: OfDay } | null {
  const pairs = newest.filter(isRight).flatMap((now) => {
    const then = went.find(
      (one) =>
        one.questionId === now.questionId &&
        !isRight(one) &&
        one.day !== null &&
        now.day !== null &&
        one.day < now.day
    );
    return then ? [{ then, now }] : [];
  });
  return lastOf(pairs) ?? null;
}

interface SkillPast {
  went: OfDay[];
  checked: { questionId: string; isExplained: boolean; day: Day | null }[];
  isAsked: boolean;
}

function bySkill(input: BoatInput): Record<SkillId, SkillPast> {
  const { dayOf } = input;
  const all = Object.fromEntries(
    SKILL_IDS.map((id): [SkillId, SkillPast] => [
      id,
      { went: [], checked: [], isAsked: false },
    ])
  ) as Record<SkillId, SkillPast>;
  const ofDay = (at: number | null) => (at === null ? null : dayOf(at));
  const went = input.went
    .slice()
    .sort((a, b) => (a.at ?? a.sentAt) - (b.at ?? b.sentAt));
  for (const { questionId, result, at } of went) {
    const place = placeOf(questionId);
    if (!place) continue;
    all[place.skill].went.push({ questionId, result, day: ofDay(at) });
    all[place.skill].isAsked = true;
  }
  for (const questionId of input.asked) {
    const place = placeOf(questionId);
    if (place) all[place.skill].isAsked = true;
  }
  for (const { questionId, isExplained, at } of input.checked) {
    const place = placeOf(questionId);
    if (!place) continue;
    all[place.skill].checked.push({ questionId, isExplained, day: ofDay(at) });
    all[place.skill].isAsked = true;
  }
  return all;
}

function roomOf(
  { went, checked, isAsked }: SkillPast,
  { pageOf, mayShow }: BoatInput
): KidRoom {
  const sheet = (one: { questionId: string; day: Day | null } | undefined) => {
    const page = one && pageOf(one.questionId);
    if (!one || !page) return undefined;
    const { about, doodle } = page;
    return { about, doodle, ...(one.day && { day: one.day }) };
  };
  const nowSheet = (one: OfDay | undefined): Sheet | undefined => {
    const seen = sheet(one);
    return seen && one && mayShow.has(one.questionId)
      ? { ...seen, page: pageOf(one.questionId)!.page }
      : seen;
  };
  const isFull = isInkedIn(went);
  const newest = newestOfEach(went);
  const change = changeIn(went, newest);
  const stump = isFull ? undefined : lastOf(newest.filter((o) => !isRight(o)));
  const told = checked.find(({ isExplained }) => isExplained);
  const then = sheet(change?.then ?? stump);
  // Beside one that still stumps them there is nothing to show for it yet.
  const now = nowSheet(
    change?.now ?? (stump ? undefined : lastOf(newest.filter(isRight)))
  );
  const rightOn = isFull ? undefined : lastOf(rightDays(went));
  const toldSheet = sheet(told);
  return {
    ink: isFull ? "full" : isAsked ? "line" : "none",
    isTold: told !== undefined,
    more: moreIn(went),
    ...(rightOn && { rightOn }),
    ...(then && { then }),
    ...(now && { now }),
    ...(toldSheet && { told: toldSheet }),
  };
}

const hasNext = ({ path }: KidRoom) =>
  path?.some(({ is }) => is === "next") ?? false;

/**
 * What they asked for first, then what they work on, then what needs one more
 * day, then what is begun, and at last what is inked in but goes further.
 */
function nextOf(
  rooms: Record<SkillId, KidRoom>,
  { focus, naps }: BoatInput,
  mayCome: (id: SkillId) => boolean,
  /** What they asked for, when there is one. */
  wanted: SkillId | null
): SkillId | null {
  const rank = (id: SkillId) => {
    const { ink, rightOn } = rooms[id];
    if (id === wanted) return -1;
    if (focus.includes(id)) return 0;
    if (ink === "full") return 4;
    return ink === "none" ? 3 : rightOn ? 1 : 2;
  };
  // Never one that wouldn't come: he says that it is next.
  const open = SKILL_IDS.filter(
    (id) =>
      mayCome(id) &&
      (id === wanted ||
        ((rooms[id].ink !== "full" || hasNext(rooms[id])) &&
          naps[id]?.is !== "resting"))
  );
  // The sort keeps the order of the rooms, and a day longer ago goes first.
  const [next] = open.sort(
    (a, b) =>
      rank(a) - rank(b) ||
      (rooms[a].rightOn ?? "").localeCompare(rooms[b].rightOn ?? "")
  );
  return next ?? null;
}

export function kidBoat(input: BoatInput): KidBoat {
  const past = bySkill(input);
  const { levels, naps, up, steps, approvedLast, hasAny, hasFresh } = input;
  // Only what will come, or he would promise the same one again.
  const mayCome = (id: SkillId) => {
    const level = levels[id];
    return level !== null && hasAny(id, level) && hasFresh(id, level);
  };
  const wanted = input.wanted && mayCome(input.wanted) ? input.wanted : null;
  const rooms = Object.fromEntries(
    SKILL_IDS.map((id): [SkillId, KidRoom] => {
      const room = roomOf(past[id], input);
      const isResting = naps[id]?.is === "resting";
      const isAsked = id === wanted;
      const mayAsk = !isResting && !isAsked && mayCome(id);
      const path = pathOf(steps[id], past[id].went, levels[id], levelOf);
      return [
        id,
        {
          ...room,
          ...(path.length > 0 && { path }),
          ...(isResting && { isResting }),
          ...(mayAsk && { mayAsk }),
          ...(isAsked && { isAsked }),
        },
      ];
    })
  ) as Record<SkillId, KidRoom>;
  const fresh =
    approvedLast === null
      ? []
      : SKILL_IDS.flatMap((id) => freshIn(steps[id], input.went, approvedLast));
  return {
    rooms,
    next: nextOf(rooms, input, mayCome, wanted),
    ...(fresh.length > 0 && { fresh }),
    ...(up && { up }),
  };
}

const yes = (day: Day | null | undefined): Mark =>
  day ? { is: "yes", day } : { is: "yes" };

function marksOf({
  went,
  checked,
  isAsked,
}: SkillPast): Pick<GrownSkill, "got" | "still" | "told"> {
  const right = went.filter(isRight);
  const [first, second] = rightDays(went);
  const isAgain =
    first !== undefined && went.some(({ day }) => day !== null && day > first);
  const told = checked.find(({ isExplained }) => isExplained);
  return {
    got:
      right.length > 0
        ? yes(first)
        : { is: isAsked && went.length > 0 ? "not_yet" : "not_asked" },
    still: second ? yes(second) : { is: isAgain ? "not_yet" : "not_asked" },
    told: told
      ? yes(told.day)
      : { is: checked.length > 0 ? "not_yet" : "not_asked" },
  };
}

export function grownBoat(input: BoatInput): GrownBoat {
  const { levels, pageOf, hasAny, naps } = input;
  const past = bySkill(input);
  const skills = Object.fromEntries(
    SKILL_IDS.map((id): [SkillId, GrownSkill] => {
      const { went } = past[id];
      const level = levels[id];
      const stumps = newestOfEach(went)
        .filter((one) => !isRight(one))
        .flatMap(({ questionId }) => pageOf(questionId)?.about ?? [])
        .reverse();
      return [
        id,
        {
          level,
          ...marksOf(past[id]),
          lately: went.slice(-LATELY).map(({ result }) => result),
          stumps: stumps.slice(0, MOST_NAMED),
          isEmpty: level !== null && !hasAny(id, level),
          ...(naps[id] && { nap: naps[id] }),
        },
      ];
    })
  ) as Record<SkillId, GrownSkill>;

  /** How well the last few went, 0 to 1. */
  const share = (id: SkillId) => {
    const { lately } = skills[id];
    return lately.reduce((sum, one) => sum + WORTH[one], 0) / lately.length;
  };
  const asked = (enough: number) =>
    SKILL_IDS.filter(
      (id) => levels[id] !== null && skills[id].lately.length >= enough
    );
  return {
    sees: kidBoat(input),
    skills,
    help: asked(ENOUGH_FOR_HELP)
      .filter((id) => share(id) < 0.5)
      .sort((a, b) => share(a) - share(b))
      .slice(0, MOST_NAMED),
    flying: asked(ENOUGH_FOR_FLYING)
      .filter(
        (id) =>
          share(id) >= 0.8 &&
          !skills[id].lately.includes("not_yet") &&
          skills[id].still.is === "yes"
      )
      .sort((a, b) => share(b) - share(a))
      .slice(0, MOST_NAMED),
  };
}
