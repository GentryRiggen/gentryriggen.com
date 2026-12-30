import { QUESTIONS } from "../../curriculum";
import { SKILLS } from "../../curriculum/skills";
import type { Level, Levels, Question, SkillId } from "../../types";
import { planRound, type Seen } from "../plan";

// A round for a child who is working on something.

const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_800_000_000_000;
const SKILL_IDS = Object.keys(SKILLS) as SkillId[];
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);

function seeded(seed: number): () => number {
  let state = seed * 7919 + 1;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

const levelsAt = (level: Level, more: Partial<Levels> = {}): Levels => ({
  ...(Object.fromEntries(SKILL_IDS.map((id) => [id, level])) as Levels),
  ...more,
});

const made = (skill: SkillId, n: number, kind: "open" | "tap" = "open") =>
  ({ id: `${skill}-1-${n}`, skill, level: 1, expected: { kind } }) as Question;
const BANK = SKILL_IDS.flatMap((skill) =>
  [0, 1, 2, 3].map((n) => made(skill, n))
);

const seen = (questionId: string, more: Partial<Seen> = {}): Seen => ({
  questionId,
  result: "knew",
  at: NOW - DAY,
  dueAt: NOW + DAY,
  wording: 0,
  ...more,
});

interface Input {
  focus?: SkillId[];
  seen?: Seen[];
  levels?: Levels;
}

/** What is asked, over many rolls of the dice. */
const plans = (input: Input, bank: readonly Question[] = BANK) =>
  SEEDS.map((seed) =>
    planRound(
      {
        levels: levelsAt(1),
        seen: [],
        now: NOW,
        random: seeded(seed),
        ...input,
      },
      bank
    ).map(({ questionId }) => bank.find(({ id }) => id === questionId)!)
  );
const count = (round: Question[], ...skills: SkillId[]) =>
  round.filter(({ skill }) => skills.includes(skill)).length;
const reading = (round: Question[]) =>
  round.filter(({ skill }) => SKILLS[skill].subject === "reading").length;

describe("working on", () => {
  it.each<SkillId[][]>([
    [["fractions"]],
    [["science"]],
    [["main-idea"]],
    [["fractions", "time-money"]],
    [["fractions", "science"]],
    [["fractions", "time-money", "science"]],
    [["main-idea", "fractions", "science"]],
  ])("takes two of five from %j, and keeps two of reading", (focus) => {
    for (const round of plans({ focus })) {
      expect(round).toHaveLength(5);
      expect(new Set(round.map(({ id }) => id)).size).toBe(5);
      expect(count(round, ...focus)).toBeGreaterThanOrEqual(2);
      expect(reading(round)).toBeGreaterThanOrEqual(2);
      const subjects = new Set(round.map(({ skill }) => SKILLS[skill].subject));
      expect(subjects.size).toBe(3);
    }
  });

  it("changes nothing for a child who isn't, or whose skill is off", () => {
    const plain = plans({});
    expect(plans({ focus: [] })).toEqual(plain);
    const levels = levelsAt(1, { fractions: null });
    expect(plans({ levels, focus: ["fractions"] })).toEqual(plans({ levels }));
  });

  it("takes two different ones when they work on more than one", () => {
    for (const round of plans({ focus: ["fractions", "time-money"] })) {
      expect(count(round, "fractions")).toBe(1);
      expect(count(round, "time-money")).toBe(1);
    }
  });

  it("takes a due one first, then a new one, and never a mere repeat", () => {
    const all = [0, 1, 2, 3].map((n) => seen(`fractions-1-${n}`));
    const focus: SkillId[] = ["fractions"];
    // Everything was just asked, so it is a round like any other.
    for (const round of plans({ focus, seen: all })) {
      expect(count(round, "fractions")).toBe(0);
      expect(reading(round)).toBe(3);
    }
    const due = all.map((one, n) =>
      n === 2 ? { ...one, dueAt: NOW - DAY } : one
    );
    for (const round of plans({ focus, seen: due })) {
      const ids = round.map(({ id }) => id);
      expect(ids.filter((id) => id.startsWith("fractions"))).toEqual([
        "fractions-1-2",
      ]);
    }
  });

  it("isn't traded away to have more or fewer to tap", () => {
    const taps = SKILL_IDS.flatMap((skill) =>
      [10, 11, 12].map((n) => made(skill, n, "tap"))
    );
    const spoken = [0, 1].map((n) => made("fractions", n));
    const focus: SkillId[] = ["fractions"];
    const others = taps.filter(({ skill }) => skill !== "fractions");
    for (const round of plans({ focus }, [...spoken, ...others])) {
      expect(count(round, "fractions")).toBe(2);
    }
    const tapped = taps.filter(({ skill }) => skill === "fractions");
    for (const round of plans({ focus }, [...BANK, ...tapped])) {
      expect(count(round, "fractions")).toBe(2);
      expect(reading(round)).toBe(2);
    }
  });

  it("works with the real questions", () => {
    for (const round of plans({ focus: ["time-money"] }, QUESTIONS)) {
      expect(count(round, "time-money")).toBe(2);
      expect(reading(round)).toBe(2);
      expect(round).toHaveLength(5);
    }
  });

  it("goes without reading when there is none", () => {
    const bank = BANK.filter(({ skill }) => SKILLS[skill].subject === "math");
    for (const round of plans({ focus: ["fractions"] }, bank)) {
      expect(round).toHaveLength(5);
    }
  });
});
