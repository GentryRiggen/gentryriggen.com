import { QUESTIONS } from "../../curriculum";
import { SKILLS } from "../../curriculum/skills";
import type { Level, Levels, SkillId } from "../../types";
import type { Seen } from "../plan";
import { pickTricky } from "../tricky";

const DAY = 86_400_000;
const NOW = Date.UTC(2030, 0, 20);
const levels = (level: Level | null = 1) =>
  Object.fromEntries(Object.keys(SKILLS).map((id) => [id, level])) as Levels;
const seen = (
  questionId: string,
  result: Seen["result"] = "knew",
  days = 1
): Seen => ({ questionId, result, at: NOW - days * DAY, dueAt: 0, wording: 0 });
const of = (skill: SkillId, level: Level) =>
  QUESTIONS.filter((q) => q.skill === skill && q.level === level);
const known = (skill: SkillId) =>
  of(skill, 1)
    .slice(0, 3)
    .map(({ id }) => seen(id));
const pick = (change: Partial<Parameters<typeof pickTricky>[0]> = {}) =>
  pickTricky({
    levels: levels(),
    seen: known("add-subtract"),
    planned: [],
    past: null,
    now: NOW,
    random: () => 0.5,
    ...change,
  });

it("is from the level above, in what goes well", () => {
  expect(pick()).toMatch(/^add-subtract-2-/);
  expect(pick({ seen: [] })).toBeNull();
  expect(pick({ seen: known("add-subtract").slice(1) })).toBeNull();
});

it("isn't there for what went wrong lately, is left out, or has no level above", () => {
  const all = known("add-subtract");
  const wrong = seen("add-subtract-1-004", "not_yet", 0);
  expect(pick({ seen: [...all, wrong] })).toBeNull();
  expect(pick({ levels: levels(null) })).toBeNull();
  expect(pick({ levels: levels(6) })).toBeNull();
});

it("is new to them, and never one that got away", () => {
  const above = of("add-subtract", 2).map(({ id }) => id);
  const first = pick()!;
  expect(pick({ planned: [first] })).not.toBe(first);
  expect(pick({ past: { at: 0, missed: [first] } })).not.toBe(first);
  expect(pick({ past: { at: 0, missed: above } })).toBeNull();
});

it("comes once a day", () => {
  const past = (hours: number) => ({
    at: NOW - (hours * DAY) / 24,
    missed: [],
  });
  expect(pick({ past: past(5) })).toBeNull();
  expect(pick({ past: past(20) })).not.toBeNull();
});

it("is said in their own words: a lucky tap proves nothing", () => {
  for (const skill of Object.keys(SKILLS) as SkillId[]) {
    for (let level = 1; level < 6; level += 1) {
      const some = of(skill, level as Level).slice(0, 1);
      const id = pick({
        levels: levels(level as Level),
        seen: [1, 2, 3].flatMap((days) =>
          some.map(({ id }) => seen(id, "knew", days))
        ),
      });
      const question = QUESTIONS.find((q) => q.id === id);
      expect(["tap", "readAloud"]).not.toContain(question?.expected.kind);
    }
  }
});
