import type { ParentKid } from "../../api";
import type { LevelMove } from "../../levels/view";
import type { Levels } from "../../types";
import {
  movedLately,
  moveWords,
  undoneWords,
  untilWords,
  whyWords,
  type Moved,
} from "../parentLevels";

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = new Date(2026, 11, 28, 18).getTime();

const up: LevelMove = {
  skill: "main-idea",
  from: 2,
  to: 3,
  at: NOW - DAY_MS,
  by: "rule",
  days: ["2026-12-13", "2026-12-20", "2026-12-27"],
};
const down: LevelMove = {
  skill: "science",
  from: 5,
  to: 4,
  at: NOW - 2 * DAY_MS,
  by: "rule",
  days: ["2026-12-20", "2026-12-27"],
};
const kid = (moves?: LevelMove[], change: Partial<ParentKid> = {}) =>
  ({
    id: "robin",
    name: "Robin",
    levels: { "main-idea": 3, science: 4 } as Partial<Levels>,
    isDeleting: false,
    ...(moves && { moves }),
    ...change,
  }) as ParentKid;
const skills = (kids: ParentKid[]) =>
  movedLately(kids, NOW).map(({ move }) => move.skill);

describe("what moved lately", () => {
  it("is every child's, the newest first", () => {
    const wren = kid([{ ...up, at: NOW - 5 }], { id: "wren", name: "Wren" });
    expect(
      movedLately([kid([down, up]), wren], NOW).map(
        ({ kid: { name }, move }) => `${name} ${move.skill}`
      )
    ).toEqual(["Wren main-idea", "Robin main-idea", "Robin science"]);
  });

  it("is nothing from a function that doesn't send any", () => {
    expect(skills([kid()])).toEqual([]);
  });

  it("is over after a week, and once a grown-up has set it", () => {
    expect(skills([kid([{ ...up, at: NOW - 8 * DAY_MS }])])).toEqual([]);
    const undone: LevelMove = {
      ...up,
      from: 3,
      to: 2,
      at: NOW,
      by: "grown_up",
    };
    expect(
      skills([kid([up, undone], { levels: { "main-idea": 2 } as Levels })])
    ).toEqual([]);
    // Set to the very same level by hand: theirs now, so not news.
    expect(skills([kid([up, { ...undone, to: 3 }])])).toEqual([]);
  });

  it("says one line for a skill that moved twice", () => {
    const again = { ...up, from: 3, to: 4, at: NOW } as LevelMove;
    const levels = { "main-idea": 4 } as Levels;
    expect(
      movedLately([kid([up, again], { levels })], NOW).map(
        ({ move }) => move.to
      )
    ).toEqual([4]);
  });

  it("leaves out a child who is being deleted", () => {
    expect(skills([kid([up], { isDeleting: true })])).toEqual([]);
  });
});

it("says up and down in the same words, with the reason in numbers", () => {
  const [first, second] = movedLately([kid([up, down])], NOW);
  expect(moveWords(first.move)).toBe("Main idea: up to grade 2");
  expect(whyWords(first.move, new Date(NOW))).toBe(
    "Was grade 1, harder. “Knew it” on the last 3 days it came up: Dec 13, Dec 20 and Dec 27."
  );
  expect(moveWords(second.move)).toBe("Science: down to grade 2, harder");
  expect(whyWords(second.move, new Date(NOW))).toBe(
    "Was grade 3. “Not yet” on the last 2 days it came up: Dec 20 and Dec 27."
  );
  expect(undoneWords(first as Moved)).toBe(
    "Main idea is back at grade 1, harder for Robin."
  );
});

it("says when a skill that was woken rests again", () => {
  const until = new Date(2027, 0, 12, 9);
  expect(untilWords(until.getTime())).toBe("Jan 12");
});
