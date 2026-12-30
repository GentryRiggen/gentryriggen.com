import { QUESTIONS } from "../../curriculum";
import { SKILLS } from "../../curriculum/skills";
import type { Level, Levels, Question, SkillId, Subject } from "../../types";
import type { Item } from "../machine";
import { hasFresh, nextSeen, planRound } from "../plan";
import type { Seen } from "../plan";

const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_800_000_000_000;
const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

function seeded(seed: number): () => number {
  let state = seed * 7919 + 1;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

const levelsAt = (level: Level | null, more: Partial<Levels> = {}): Levels => ({
  ...(Object.fromEntries(SKILL_IDS.map((id) => [id, level])) as Levels),
  ...more,
});

/** Only its id, skill, level and whether it is tapped matter to the plan. */
const made = (
  skill: SkillId,
  level: Level,
  n: number,
  kind: "open" | "tap" = "open"
): Question =>
  ({
    id: `${skill}-${level}-${n}`,
    skill,
    level,
    expected: { kind },
  }) as Question;

const tapped = (skill: SkillId, level: Level, n: number) =>
  made(skill, level, 100 + n, "tap");

const many = (skills: SkillId[], level: Level, count: number): Question[] =>
  skills.flatMap((skill) =>
    Array.from({ length: count }, (_, i) => made(skill, level, i))
  );

const BANK = many(SKILL_IDS, 1, 4);

const seen = (
  questionId: string,
  more: Partial<Omit<Seen, "questionId">> = {}
): Seen => ({
  questionId,
  result: "knew",
  at: NOW - DAY,
  dueAt: NOW + DAY,
  wording: 0,
  ...more,
});

/** One that didn't go well, or not at the first go. */
const missed: typeof seen = (questionId, more) =>
  seen(questionId, { result: "learned", ...more });

function plan(
  input: {
    levels?: Levels;
    seen?: Seen[];
    seed?: number;
  },
  questions: readonly Question[] = BANK
): Item[] {
  return planRound(
    {
      levels: input.levels ?? levelsAt(1),
      seen: input.seen ?? [],
      now: NOW,
      random: seeded(input.seed ?? 1),
    },
    questions
  );
}

const find = (item: Item, questions: readonly Question[]) =>
  questions.find((q) => q.id === item.questionId)!;
const skillsOf = (items: Item[], questions: readonly Question[] = BANK) =>
  items.map((item) => find(item, questions).skill);
const subjects = (items: Item[], questions: readonly Question[] = BANK) => {
  const count: Record<Subject, number> = { reading: 0, math: 0, world: 0 };
  for (const skill of skillsOf(items, questions)) {
    count[SKILLS[skill].subject] += 1;
  }
  return count;
};
const taps = (items: Item[], questions: readonly Question[]) =>
  items.filter((i) => find(i, questions).expected.kind === "tap").length;
const ids = (items: Item[]) => items.map((item) => item.questionId);
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);

describe("planRound", () => {
  it.each(SEEDS)(
    "splits 3, 1 and 1 with no question twice (seed %i)",
    (seed) => {
      const items = plan({ seed });
      expect(items).toHaveLength(5);
      expect(subjects(items)).toEqual({ reading: 3, math: 1, world: 1 });
      expect(new Set(ids(items)).size).toBe(5);
      // Three different reading skills.
      expect(new Set(skillsOf(items)).size).toBe(5);
      for (const item of items) {
        expect(item).toEqual({
          questionId: item.questionId,
          wording: 0,
          stage: { at: "ask", tries: 0 },
          unclear: 0,
          failures: 0,
          listen: false,
          isRedo: false,
        });
      }
    }
  );

  it.each([
    ["grade 1", [1, 2] as Level[]],
    ["grade 2", [3, 4] as Level[]],
    ["grade 3", [5, 6] as Level[]],
  ])("makes a full round from the real questions for %s", (_, band) => {
    for (const level of band) {
      for (const seed of SEEDS) {
        const items = plan({ levels: levelsAt(level), seed }, QUESTIONS);
        expect(items).toHaveLength(5);
        expect(new Set(ids(items)).size).toBe(5);
        expect(subjects(items, QUESTIONS)).toEqual({
          reading: 3,
          math: 1,
          world: 1,
        });
        expect([1, 2]).toContain(taps(items, QUESTIONS));
        for (const item of items) {
          expect(band).toContain(find(item, QUESTIONS).level);
        }
      }
    }
  });

  describe("tapped questions", () => {
    const SPLIT = { reading: 3, math: 1, world: 1 };
    const READING: SkillId[] = ["word-reading", "main-idea", "vocabulary"];

    it("are at most two, however many there are", () => {
      const bank = SKILL_IDS.flatMap((skill) => [
        made(skill, 1, 0),
        ...[0, 1, 2, 3].map((n) => tapped(skill, 1, n)),
      ]);
      for (const seed of SEEDS) {
        const items = plan({ seed }, bank);
        expect(items).toHaveLength(5);
        expect(taps(items, bank)).toBe(2);
        expect(subjects(items, bank)).toEqual(SPLIT);
      }
    });

    it("are at least one, though spoken ones are fresher", () => {
      const two = [tapped("main-idea", 1, 0), tapped("time-money", 1, 0)];
      const bank = [...BANK, ...two];
      const history = two.map((q) => seen(q.id, { at: NOW - 8 * DAY }));
      for (const seed of SEEDS) {
        for (const before of [[], history]) {
          const items = plan({ seed, seen: before }, bank);
          expect(taps(items, bank)).toBe(1);
          expect(subjects(items, bank)).toEqual(SPLIT);
          expect(new Set(ids(items)).size).toBe(5);
        }
      }
    });

    it("don't come back within a week just to make up the one", () => {
      const two = [tapped("main-idea", 1, 0), tapped("time-money", 1, 0)];
      const bank = [...BANK, ...two];
      const ago = (days: number, more: Partial<Seen> = {}) =>
        two.map((q) => seen(q.id, { at: NOW - days * DAY, ...more }));
      for (const seed of SEEDS) {
        expect(taps(plan({ seed, seen: ago(6) }, bank), bank)).toBe(0);
        expect(taps(plan({ seed, seen: ago(7) }, bank), bank)).toBe(1);
        // Due for review, they still go first.
        const due = ago(3, { result: "learned", dueAt: NOW - DAY });
        expect(taps(plan({ seed, seen: due }, bank), bank)).toBe(2);
      }
    });

    it("may come back when everything was asked this week", () => {
      const two = [tapped("main-idea", 1, 0), tapped("time-money", 1, 0)];
      const bank = [...many(SKILL_IDS, 1, 1), ...two];
      const history = bank.map((q) => seen(q.id));
      for (const seed of SEEDS) {
        expect(
          taps(plan({ seed, seen: history }, bank), bank)
        ).toBeGreaterThanOrEqual(1);
      }
    });

    it("are only as many as the child's skills have", () => {
      const bank = [
        ...BANK,
        tapped("main-idea", 1, 0),
        tapped("fractions", 5, 0),
        tapped("science", 1, 0),
      ];
      const levels = levelsAt(1, { science: null });
      for (const seed of SEEDS) {
        const items = plan({ seed, levels }, bank);
        expect(items).toHaveLength(5);
        expect(taps(items, bank)).toBe(1);
      }
    });

    it("never leave a round short, or its subjects out of step", () => {
      const only = Array.from({ length: 9 }, (_, n) =>
        tapped("main-idea", 1, n)
      );
      expect(plan({}, only)).toHaveLength(5);
      // Reading has nothing spoken, so its three places stay tapped.
      const bank = [...only, ...many(["add-subtract", "science"], 1, 9)];
      for (const seed of SEEDS) {
        const items = plan({ seed }, bank);
        expect(subjects(items, bank)).toEqual(SPLIT);
        expect(taps(items, bank)).toBe(3);
      }
    });

    it("give up places that were only being filled", () => {
      const bank = [
        ...Array.from({ length: 9 }, (_, n) => tapped("science", 1, n)),
        ...many(["add-subtract", "fractions"], 1, 9),
      ];
      for (const seed of SEEDS) {
        const items = plan({ seed }, bank);
        expect(items).toHaveLength(5);
        expect(taps(items, bank)).toBeLessThanOrEqual(2);
      }
    });

    it("due for review stay, and the new ones make room", () => {
      const due = [tapped("time-money", 1, 0), tapped("science", 1, 0)];
      const bank = [
        ...BANK,
        ...due,
        ...READING.flatMap((s) => [0, 1, 2].map((n) => tapped(s, 1, n))),
      ];
      const history = due.map((q) => missed(q.id, { dueAt: NOW - DAY }));
      for (const seed of SEEDS) {
        const items = plan({ seed, seen: history }, bank);
        expect(ids(items)).toEqual(
          expect.arrayContaining(due.map((q) => q.id))
        );
        expect(taps(items, bank)).toBeLessThanOrEqual(2);
      }
    });

    it("take a new question's place before a due one's", () => {
      const bank = [
        ...BANK,
        tapped("main-idea", 1, 0),
        tapped("main-idea", 1, 1),
      ];
      const due = ["word-reading-1-0", "vocabulary-1-0"];
      const history = due.map((id) => missed(id, { dueAt: NOW - DAY }));
      for (const seed of SEEDS) {
        const items = plan({ seed, seen: history }, bank);
        expect(ids(items)).toEqual(expect.arrayContaining(due));
        expect(taps(items, bank)).toBe(1);
      }
    });
  });

  it("has nothing for a band with no questions", () => {
    // Grade 2 taken out of the real ones.
    const bank = QUESTIONS.filter((q) => q.level < 3 || q.level > 4);
    expect(plan({ levels: levelsAt(3) }, bank)).toEqual([]);
    expect(plan({ levels: levelsAt(null) })).toEqual([]);
  });

  it("never asks a skill that is off", () => {
    const off: SkillId[] = ["read-aloud", "add-subtract", "science"];
    const levels = levelsAt(1, {
      "read-aloud": null,
      "add-subtract": null,
      science: null,
    });
    for (const seed of SEEDS) {
      for (const skill of skillsOf(plan({ levels, seed }))) {
        expect(off).not.toContain(skill);
      }
    }
  });

  it("keeps to the child's level while it has fresh questions", () => {
    const bank = [...BANK, ...many(SKILL_IDS, 2, 4)];
    for (const seed of SEEDS) {
      for (const item of plan({ seed }, bank)) {
        expect(find(item, bank).level).toBe(1);
      }
    }
  });

  it("fills a round from the whole band before it comes up short", () => {
    const skills: SkillId[] = [
      "word-reading",
      "vocabulary",
      "key-details",
      "add-subtract",
      "science",
    ];
    const bank = [...many(skills, 1, 1), ...many(skills, 2, 2)];
    for (const seed of SEEDS) {
      const items = plan({ seed }, bank);
      expect(items).toHaveLength(5);
      // Each skill's own level goes first, as far as its subject has places.
      const own = items.filter((i) => find(i, bank).level === 1);
      expect(own).toHaveLength(5);
    }
  });

  it("leaves yesterday's question while new ones in the band wait", () => {
    const bank = [made("science", 1, 0), ...many(["science"], 2, 8)];
    const history = [seen("science-1-0")];
    for (const seed of SEEDS) {
      const items = plan({ seen: history, seed }, bank);
      expect(items).toHaveLength(5);
      expect(ids(items)).not.toContain("science-1-0");
    }
  });

  it("brings back a due review from the other level of the band", () => {
    const bank = [
      ...many(["word-reading"], 1, 9),
      ...many(["science"], 1, 3),
      made("science", 2, 0),
    ];
    const history = [seen("science-2-0", { dueAt: NOW - DAY })];
    expect(ids(plan({ seen: history }, bank))).toContain("science-2-0");
  });

  it("borrows from the same band and no further", () => {
    const bank = [
      made("science", 1, 0),
      made("science", 2, 0),
      made("science", 3, 0),
    ];
    const history = [seen("science-1-0")];
    expect(ids(plan({ seen: history }, bank)).sort()).toEqual([
      "science-1-0",
      "science-2-0",
    ]);
  });

  it("borrows up a band too", () => {
    const bank = [made("science", 5, 0), made("science", 6, 0)];
    expect(ids(plan({ levels: levelsAt(6) }, bank)).sort()).toEqual([
      "science-5-0",
      "science-6-0",
    ]);
  });

  it("brings what they missed back first, oldest first, worded the other way", () => {
    const bank = many(["science"], 1, 4);
    const history = [
      missed("science-1-0", { dueAt: NOW - DAY, wording: 0 }),
      missed("science-1-1", { dueAt: NOW - 3 * DAY, wording: 1 }),
      missed("science-1-2", { dueAt: NOW, wording: 0 }),
    ];
    // World's one place goes to the oldest due; the rest fill the round.
    const two = [
      ...many(["word-reading"], 1, 9),
      ...many(["add-subtract"], 1, 4),
      ...bank,
    ];
    for (const seed of SEEDS) {
      const items = plan({ seen: history, seed }, two);
      const world = items.filter((i) => i.questionId.startsWith("science"));
      expect(world).toEqual([
        expect.objectContaining({ questionId: "science-1-1", wording: 0 }),
      ]);
    }
    const all = plan({ seen: history }, bank);
    expect(all).toHaveLength(4);
    expect(all.map((i) => [i.questionId, i.wording]).sort()).toEqual([
      ["science-1-0", 1],
      ["science-1-1", 0],
      ["science-1-2", 1],
      ["science-1-3", 0],
    ]);
  });

  it("goes by the latest time a question was seen", () => {
    const bank = [made("science", 1, 0), made("science", 1, 1)];
    const questions = [...many(["word-reading"], 1, 9), ...bank];
    const history = [
      seen("science-1-0", { at: NOW - 9 * DAY, dueAt: NOW - 8 * DAY }),
      seen("science-1-0", { at: NOW - DAY, dueAt: NOW + 20 * DAY }),
      seen("science-1-1", { at: NOW - 2 * DAY, wording: 1 }),
    ];
    const items = plan({ seen: history }, questions);
    expect(ids(items)).toContain("science-1-1");
    expect(ids(items)).not.toContain("science-1-0");
  });

  it("takes a new question before repeating, then the longest unseen", () => {
    const filler = many(["word-reading"], 1, 9);
    const questions = [...filler, ...many(["science"], 1, 3)];
    const history = [
      seen("science-1-0", { at: NOW - 2 * DAY }),
      seen("science-1-1", { at: NOW - 30 * DAY }),
    ];
    expect(ids(plan({ seen: history }, questions))).toContain("science-1-2");
    const all = [...history, seen("science-1-2", { at: NOW - DAY })];
    const items = plan({ seen: all }, questions);
    expect(items.find((i) => i.questionId === "science-1-1")?.wording).toBe(1);
    expect(ids(items)).not.toContain("science-1-0");
  });

  it("leaves extra due reviews to wait rather than break the split", () => {
    const history = many(["science", "places-people"], 1, 4).map((q) =>
      seen(q.id, { dueAt: NOW - DAY })
    );
    expect(subjects(plan({ seen: history }))).toEqual({
      reading: 3,
      math: 1,
      world: 1,
    });
  });

  it("spreads across a subject's skills before repeating one", () => {
    const questions = [
      ...many(["add-subtract", "fractions"], 1, 6),
      ...many(["word-reading", "vocabulary"], 1, 6),
    ];
    for (const seed of SEEDS) {
      const items = plan({ seed }, questions);
      const skills = skillsOf(items, questions);
      const count = (id: SkillId) => skills.filter((s) => s === id).length;
      // No world questions, so reading or math takes its place.
      expect(items).toHaveLength(5);
      expect(count("add-subtract")).toBeGreaterThanOrEqual(1);
      expect(count("fractions")).toBeGreaterThanOrEqual(1);
      expect(
        Math.abs(count("word-reading") - count("vocabulary"))
      ).toBeLessThanOrEqual(1);
    }
  });

  it("fills a thin subject from the others, or returns fewer", () => {
    const questions = [
      ...many(["word-reading"], 1, 2),
      ...many(["science"], 1, 20),
    ];
    const items = plan({}, questions);
    expect(items).toHaveLength(5);
    expect(subjects(items, questions)).toEqual({
      reading: 2,
      math: 0,
      world: 3,
    });
    expect(plan({}, many(["science"], 1, 3))).toHaveLength(3);
  });

  it("opens with math when there is no history", () => {
    for (const seed of SEEDS) {
      const skills = skillsOf(plan({ seed }));
      expect(SKILLS[skills[0]].subject).toBe("math");
    }
  });

  it("opens and closes with what goes best", () => {
    const history: Seen[] = [
      seen("science-1-3", { result: "knew" }),
      seen("vocabulary-1-3", { result: "knew" }),
      seen("vocabulary-1-2", { result: "knew" }),
      seen("add-subtract-1-3", { result: "not_yet" }),
      seen("fractions-1-3", { result: "knew" }),
      seen("fractions-1-2", { result: "learned" }),
    ];
    const levels = levelsAt(1, {
      "place-value": null,
      "multiply-divide": null,
      "word-problems": null,
      "time-money": null,
      "places-people": null,
      "word-reading": null,
      "main-idea": null,
      inference: null,
    });
    for (const seed of SEEDS) {
      const skills = skillsOf(plan({ levels, seen: history, seed }));
      expect([skills[0], skills[4]].sort()).toEqual(["science", "vocabulary"]);
    }
  });

  it("opens with a skill never seen before one that never went well", () => {
    const history = [
      seen("add-subtract-1-3", { result: "not_yet" }),
      seen("fractions-1-3", { result: "learned" }),
    ];
    const levels = levelsAt(1, {
      "place-value": null,
      "multiply-divide": null,
      "word-problems": null,
      "time-money": null,
    });
    for (const seed of SEEDS) {
      const skills = skillsOf(plan({ levels, seen: history, seed }));
      for (const skill of [skills[0], skills[4]]) {
        expect(SKILLS[skill].subject).not.toBe("math");
      }
    }
  });

  it("avoids the same skill twice in a row when it can", () => {
    const questions = [
      ...many(["word-reading", "vocabulary"], 1, 6),
      ...many(["add-subtract", "science"], 1, 6),
    ];
    for (const seed of SEEDS) {
      const skills = skillsOf(plan({ seed }, questions), questions);
      skills.slice(1).forEach((skill, i) => {
        expect([seed, i, skill === skills[i]]).toEqual([seed, i, false]);
      });
    }
    expect(plan({}, many(["science"], 1, 8))).toHaveLength(5);
  });

  describe("with one that rests", () => {
    const skillsOf = (items: Item[]) =>
      items.map(
        ({ questionId }) => BANK.find((q) => q.id === questionId)!.skill
      );
    const levels = levelsAt(1);
    // Everything was asked lately, so nothing has waited too long.
    const lately = SKILL_IDS.map((id) => seen(`${id}-1-0`));

    it("asks nothing new about it", () => {
      for (let seed = 1; seed < 20; seed += 1) {
        const items = planRound(
          {
            levels,
            seen: lately,
            resting: ["main-idea", "science"],
            now: NOW,
            random: seeded(seed),
          },
          BANK
        );
        expect(items).toHaveLength(5);
        expect(skillsOf(items)).not.toContain("main-idea");
        expect(skillsOf(items)).not.toContain("science");
      }
    });

    it("asks nothing new about it either when it was quiet for weeks", () => {
      const rested = lately.map((one) =>
        one.questionId.startsWith("main-idea")
          ? { ...one, at: NOW - 60 * DAY, dueAt: NOW + DAY }
          : one
      );
      for (let seed = 1; seed < 20; seed += 1) {
        const input = { levels, seen: rested, now: NOW, random: seeded(seed) };
        const with_ = (resting: SkillId[]) =>
          skillsOf(planRound({ ...input, resting }, BANK));
        expect(with_(["main-idea"])).not.toContain("main-idea");
        expect(with_([])).toContain("main-idea");
      }
    });

    it("still brings what is due", () => {
      const due = seen("main-idea-1-1", { dueAt: NOW - DAY });
      const items = planRound(
        {
          levels,
          seen: [...lately, due],
          resting: ["main-idea"],
          now: NOW,
          random: seeded(1),
        },
        BANK
      );
      expect(items.map((item) => item.questionId)).toContain("main-idea-1-1");
    });

    it("asks about it sooner than leave a round short", () => {
      const few = many(["main-idea", "vocabulary"], 1, 3);
      const items = planRound(
        {
          levels,
          seen: [],
          resting: ["main-idea"],
          now: NOW,
          random: seeded(1),
        },
        few
      );
      expect(items).toHaveLength(5);
    });
  });

  describe("with one they asked for", () => {
    const round = (own: Partial<Parameters<typeof planRound>[0]>) =>
      planRound(
        { levels: levelsAt(1), seen: [], now: NOW, random: seeded(3), ...own },
        BANK
      ).map(({ questionId }) => BANK.find((q) => q.id === questionId)!.skill);

    it("has one about it, with the subjects' shares as they are", () => {
      SKILL_IDS.forEach((ask) => {
        const skills = round({ ask });
        expect(skills).toHaveLength(5);
        expect(skills).toContain(ask);
        const subjects = skills.map((id) => SKILLS[id].subject);
        expect(subjects.filter((one) => one === "math")).toHaveLength(1);
        expect(subjects.filter((one) => one === "world")).toHaveLength(1);
      });
    });

    it("takes it from the two places of what they work on", () => {
      const focus: SkillId[] = ["vocabulary", "inference"];
      const skills = round({ ask: "main-idea", focus });
      expect(skills).toContain("main-idea");
      expect(skills.some((id) => focus.includes(id))).toBe(true);
    });

    it("never brings one again that isn't due, but one that is", () => {
      const only = many(["science"], 1, 1).concat(
        many(["vocabulary", "inference", "places-people"], 1, 4)
      );
      const ids = (science: Partial<Seen>) =>
        planRound(
          {
            levels: levelsAt(1),
            seen: [seen("science-1-0", science)],
            ask: "science",
            now: NOW,
            random: seeded(1),
          },
          only
        ).map(({ questionId }) => questionId);
      expect(ids({})).not.toContain("science-1-0");
      expect(ids({ dueAt: NOW - DAY })).toContain("science-1-0");
    });

    it("knows beforehand whether there is one", () => {
      const only = many(["science"], 1, 2);
      const has = (level: Level, ...past: Seen[]) =>
        hasFresh("science", level, past, NOW, only);
      expect(has(1)).toBe(true);
      expect(has(2, seen("science-1-0"))).toBe(true);
      expect(has(1, seen("science-1-0"), seen("science-1-1"))).toBe(false);
      // The last time counts, and that one isn't due.
      const old = { at: NOW - 9 * DAY, dueAt: NOW - DAY };
      expect(has(1, seen("science-1-0", old), seen("science-1-1"))).toBe(true);
      expect(
        has(
          1,
          seen("science-1-1"),
          seen("science-1-0"),
          seen("science-1-0", old)
        )
      ).toBe(false);
      expect(has(3)).toBe(false);
    });

    it("does without when it is left out, or has no questions", () => {
      const skills = round({
        ask: "science",
        levels: levelsAt(1, { science: null }),
      });
      expect(skills).toHaveLength(5);
      expect(skills).not.toContain("science");
    });
  });

  it("asks about a skill nobody asked about for three weeks before a review", () => {
    const math = SKILL_IDS.filter((id) => SKILLS[id].subject === "math");
    const [left, ...others] = math;
    const history = others.map((id) =>
      seen(`${id}-1-0`, { at: NOW - 2 * DAY, dueAt: NOW - DAY })
    );
    const first = seen("vocabulary-1-0", { at: NOW - 40 * DAY });
    const ask = (more: Seen[]) =>
      planRound(
        {
          levels: levelsAt(1),
          seen: [...history, ...more],
          now: NOW,
          random: seeded(1),
        },
        BANK
      ).map(({ questionId }) => questionId.split("-1-")[0]);
    expect(ask([first])).toContain(left);
    // Not in their first weeks: then that would be every skill.
    expect(ask([])).not.toContain(left);
    expect(
      ask([first, seen(`${left}-1-0`, { at: NOW - 20 * DAY })])
    ).not.toContain(left);
  });

  it("shuffles with the random it is given", () => {
    expect(ids(plan({ seed: 3 }))).toEqual(ids(plan({ seed: 3 })));
    const orders = new Set(SEEDS.map((seed) => ids(plan({ seed })).join()));
    expect(orders.size).toBeGreaterThan(20);
  });

  it("never repeats a question over weeks of rounds", () => {
    let history: Seen[] = [];
    for (let day = 0; day < 30; day += 1) {
      const items = planRound({
        levels: levelsAt(1),
        seen: history,
        now: NOW + day * DAY,
        random: seeded(day),
      });
      expect(items).toHaveLength(5);
      expect(new Set(ids(items)).size).toBe(5);
      expect([1, 2]).toContain(taps(items, QUESTIONS));
      history = history.concat(
        items.map((i) =>
          nextSeen(i.questionId, "learned", i.wording, NOW + day * DAY)
        )
      );
    }
  });
});

describe("what is in every round", () => {
  const READING = SKILL_IDS.filter((id) => SKILLS[id].subject === "reading");
  const long = { at: NOW - 9 * DAY, dueAt: NOW - 2 * DAY };

  it("is some reading of words, as long as any is new or due", () => {
    for (const seed of SEEDS) {
      expect(skillsOf(plan({ seed }))).toContain("word-reading");
    }
    const words = BANK.filter(({ skill }) => skill === "word-reading");
    const had = words.map(({ id }) => seen(id));
    for (const seed of SEEDS) {
      const skills = skillsOf(plan({ seed, seen: had }));
      expect(skills).not.toContain("word-reading");
    }
  });

  it("is something new to read, however much is due", () => {
    const due = BANK.filter(({ id }) => !id.endsWith("3")).map(({ id }, n) =>
      n % 2 ? seen(id, long) : missed(id, long)
    );
    for (const seed of SEEDS) {
      const items = plan({ seed, seen: due });
      expect(subjects(items)).toEqual({ reading: 3, math: 1, world: 1 });
      const isNew = ({ questionId }: Item) =>
        questionId.endsWith("3") &&
        READING.some((id) => questionId.startsWith(id));
      expect(items.filter(isNew)).toHaveLength(1);
    }
  });

  it("is both day after day, with the real questions and one or two to tap", () => {
    const byId = new Map(QUESTIONS.map((q) => [q.id, q]));
    for (const level of [1, 3, 5] as const) {
      for (let seed = 1; seed <= 6; seed += 1) {
        const random = seeded(seed * 31 + level);
        const known = new Map<string, Seen>();
        for (let day = 0; day < 40; day += 1) {
          const now = NOW + day * DAY;
          const items = planRound({
            levels: levelsAt(level),
            seen: Array.from(known.values()),
            now,
            random,
          });
          const isIn = ({ level: at }: Question) =>
            Math.ceil(at / 2) === Math.ceil(level / 2);
          const isStory = ({ skill }: Question) =>
            READING.includes(skill) && skill !== "word-reading";
          const stories = QUESTIONS.filter(
            (q) => isIn(q) && isStory(q) && !known.has(q.id)
          );
          const words = QUESTIONS.filter(
            (q) =>
              isIn(q) &&
              q.skill === "word-reading" &&
              (known.get(q.id)?.dueAt ?? 0) <= now
          );
          const asked = ids(items);
          const has = (some: Question[]) =>
            some.length === 0 || some.some(({ id }) => asked.includes(id));
          expect([level, seed, day, has(stories), has(words)]).toEqual([
            level,
            seed,
            day,
            true,
            true,
          ]);
          expect([1, 2]).toContain(taps(items, QUESTIONS));
          for (const { questionId, wording } of items) {
            expect(byId.has(questionId)).toBe(true);
            const result = random() < 0.75 ? "knew" : "learned";
            const last = known.get(questionId);
            known.set(
              questionId,
              nextSeen(questionId, result, wording, now, last)
            );
          }
        }
      }
    }
  });

  it("has what they knew take turns with what is new", () => {
    const known = BANK.filter(
      ({ id, skill }) => SKILLS[skill].subject === "math" && !id.endsWith("3")
    ).map(({ id }) => seen(id, long));
    const news = SEEDS.filter((seed) =>
      plan({ seed, seen: known }).some(
        (item) =>
          SKILLS[find(item, BANK).skill].subject === "math" &&
          item.questionId.endsWith("3")
      )
    ).length;
    expect(news).toBeGreaterThan(15);
    expect(news).toBeLessThan(45);
  });
});

describe("nextSeen", () => {
  it("leaves longer and longer before it checks what they know", () => {
    let last = nextSeen("q", "knew", 0, NOW);
    const days = [7];
    for (let n = 0; n < 4; n += 1) {
      last = nextSeen("q", "knew", 0, last.dueAt + DAY / 2, last);
      days.push((last.dueAt - last.at) / DAY);
    }
    expect(days).toEqual([7, 21, 35, 35, 35]);
    const slipped = nextSeen("q", "learned", 0, last.dueAt, last);
    const again = nextSeen("q", "knew", 0, slipped.dueAt, slipped);
    expect(again.dueAt - again.at).toBe(7 * DAY);
  });

  it("doesn't take asking it again too early for a check", () => {
    const first = nextSeen("q", "knew", 0, NOW);
    const early = nextSeen("q", "knew", 0, NOW + DAY, first);
    expect(early.dueAt - early.at).toBe(7 * DAY);
  });

  it.each([
    ["knew", 7],
    ["learned", 2],
    ["not_yet", 1],
  ] as const)("brings %s back after %i days", (result, days) => {
    expect(nextSeen("q", result, 1, NOW)).toEqual({
      questionId: "q",
      result,
      wording: 1,
      at: NOW,
      dueAt: NOW + days * DAY,
    });
  });

  it("is never told about one the parent has yet to check", () => {
    expect(() => nextSeen("q", "needs_parent", 0, NOW)).toThrow();
  });
});
