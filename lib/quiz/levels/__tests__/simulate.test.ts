import { SKILL_IDS } from "../rules";
import {
  CHILDREN,
  fullBank,
  live,
  randomFrom,
  SUBJECTS,
  type Life,
} from "../simulate";

// Forty weeks of five rounds, for eight of each kind of child. The numbers are
// a little wider than what came out, so that they fail when a rule goes wrong
// and not when a question is added.

const LIVES = Object.fromEntries(
  Object.entries(CHILDREN).map(([name, child]) => [
    name,
    Array.from({ length: 8 }, (_, i) =>
      live(child, 200, randomFrom(i + 1), undefined, name === "lopsided")
    ),
  ])
);
const mean = (lives: Life[], of: (life: Life) => number) =>
  lives.reduce((sum, life) => sum + of(life), 0) / lives.length;
const most = (lives: Life[], of: (life: Life) => number) =>
  Math.max(...lives.map(of));

describe.each(Object.keys(CHILDREN))("a %s child", (name) => {
  const lives = LIVES[name];

  it("always has five questions, some from each subject", () => {
    expect(most(lives, ({ shortRounds }) => shortRounds)).toBe(0);
    SUBJECTS.forEach((subject) =>
      expect(most(lives, ({ silence }) => silence[subject])).toBe(0)
    );
  });

  it("never waits more than seven weeks for a skill, resting or not", () => {
    expect(most(lives, ({ skillSilence }) => skillSilence)).toBeLessThan(35);
  });

  it("isn't stuck in reading or the world for long", () => {
    // Five weeks as a rule. The world has one place in a round, and one life
    // in thirty waits for nine.
    (["reading", "world"] as const).forEach((subject) => {
      const stuck = lives.map((one) => one.longestStuck[subject]);
      expect(Math.max(...stuck)).toBeLessThan(45);
      expect(stuck.sort((a, b) => a - b)[4]).toBeLessThan(28);
    });
  });

  it("climbs slowly in math, but climbs", () => {
    // Six skills share the one math question of a round, as reading comes first.
    // Each is asked about every sixth round, and going up takes two or three
    // days. A grown-up who knows better sets the level.
    expect(most(lives, (one) => one.longestStuck.math)).toBeLessThan(125);
  });

  it("doesn't go up and down all the time", () => {
    // A skill turns round four times or so in the forty weeks.
    expect(mean(lives, ({ turns }) => turns) / SKILL_IDS.length).toBeLessThan(
      4.5
    );
    expect(most(lives, ({ mostTurns }) => mostTurns)).toBeLessThan(13);
  });

  it("isn't asked what is mostly too hard", () => {
    expect(mean(lives, ({ knew }) => knew)).toBeGreaterThan(0.42);
    expect(mean(lives, ({ notYet }) => notYet)).toBeLessThan(0.27);
  });
});

it("is as good with the questions there will be, resting or not", () => {
  const all = fullBank(12);
  Object.entries(CHILDREN).forEach(([name, child]) => {
    const { shortRounds, skillSilence } = live(
      child,
      200,
      randomFrom(1),
      all,
      name === "lopsided"
    );
    expect([name, shortRounds]).toEqual([name, 0]);
    expect(skillSilence).toBeLessThan(35);
  });
});

it("goes further with a strong child than with a struggling one", () => {
  const reading = (lives: Life[]) =>
    mean(lives, ({ levels }) => levels.inference!);
  expect(reading(LIVES.strong)).toBeGreaterThan(5.5);
  expect(reading(LIVES.struggling)).toBeLessThan(4);
});
