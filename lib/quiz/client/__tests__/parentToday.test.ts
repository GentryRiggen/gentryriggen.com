import type { RoundItem } from "../../api";
import {
  askTonight,
  canCheer,
  checkWords,
  cleanCheer,
  checkedWords,
  lengthWords,
  putRightWords,
  workingOnWords,
} from "../parentToday";
import { item, round } from "./parentFixtures";

const about = (
  questionId: string,
  skill: RoundItem["skill"],
  result: RoundItem["result"],
  more: Partial<RoundItem> = {}
) =>
  item({
    questionId,
    skill,
    result,
    about: `about ${questionId}`,
    page: `Page of ${questionId}.`,
    ...more,
  });
const asked = (...items: RoundItem[]) =>
  askTonight(round({ items }))?.about ?? null;

describe("what to ask about tonight", () => {
  it("is what they worked out, then what they knew, then what is not yet", () => {
    const [no, knew, learned] = [
      about("no", "science", "not_yet"),
      about("knew", "science", "knew"),
      about("learned", "science", "learned"),
    ];
    expect(asked(no, knew, learned)).toBe("about learned");
    expect(asked(no, knew)).toBe("about knew");
    expect(asked(no)).toBe("about no");
    expect(askTonight(round({ items: [learned] }))).toEqual({
      about: "about learned",
      page: "Page of learned.",
    });
  });

  it("goes by what the grown-up decided", () => {
    expect(
      asked(
        about("one", "science", "learned", { changedTo: "not_yet" }),
        about("two", "science", "needs_parent", { changedTo: "knew" })
      )
    ).toBe("about two");
  });

  it.each(["science", "places-people", "vocabulary", "fractions"] as const)(
    "is %s before a story, which needs the story",
    (skill) => {
      const story = about("story", "inference", "learned");
      expect(asked(story, about("own", skill, "learned"))).toBe("about own");
      expect(asked(story, about("own", skill, "knew"))).toBe("about story");
    }
  );

  it("isn't the one they can hear, when there is another as good", () => {
    const items = [
      about("a", "science", "knew"),
      about("b", "science", "knew"),
    ];
    const best = { answerId: "x", about: "about a" };
    expect(askTonight(round({ items, best }))?.about).toBe("about b");
    expect(askTonight(round({ items: [items[0]], best }))?.about).toBe(
      "about a"
    );
  });

  it("may be from a set of their own", () => {
    const set = { id: "a", title: "Sharks" };
    const own = about("own", null, "learned", { set });
    expect(asked(about("a", "science", "knew"), own)).toBe("about own");
    expect(asked(about("story", "inference", "learned"), own)).toBe(
      "about own"
    );
    expect(lengthWords(round({ items: [own], tookMs: undefined }))).toBe(
      "Sharks · 1 question"
    );
  });

  it("is never how a word was read, nor what isn't settled or known", () => {
    expect(
      asked(
        about("a", "read-aloud", "learned"),
        about("b", "word-reading", "knew"),
        about("c", "science", "needs_parent"),
        about("d", "science", null),
        // From an older function, or gone from the curriculum.
        item({ questionId: "e", skill: "science" })
      )
    ).toBeNull();
  });
});

describe("the words of a card", () => {
  const nine = 9 * 60_000;
  it("say how long it was, when that is known", () => {
    const items = [item(), item({ questionId: "q2", result: null })];
    expect(lengthWords(round({ items, tookMs: nine }))).toBe(
      "1 question · 9 min"
    );
    expect(lengthWords(round({ tookMs: 5_000 }))).toBe("1 question · 1 min");
    // Put down in the middle, or nobody kept the time.
    for (const tookMs of [undefined, null, 3 * 3_600_000]) {
      expect(lengthWords(round({ tookMs }))).toBe("1 question");
    }
  });

  it("say how many there are to check, or only that there are", () => {
    expect(checkWords(round({ toCheck: 0 }))).toBeNull();
    const decide = [item({ result: "needs_parent" })];
    expect(checkWords(round({ items: decide, toCheck: 1 }))).toBe(
      "1 for you to check"
    );
    // An older function doesn't count them for us.
    expect(checkWords(round({ items: decide, toListen: 1 }))).toBe(
      "2 for you to check"
    );
    expect(checkWords(round({ items: decide, concerns: 1 }))).toBe(
      "Some for you to check"
    );
    expect(checkWords(round({ concerns: 1, toCheck: null }))).toBe(
      "Some for you to check"
    );
  });
});

describe("checking Dunno's work", () => {
  const check = { questionId: "q1", about: "why the dog barked" };
  it("is on the front page when they told him what went wrong", () => {
    const told = { ...check, result: "explained" } as const;
    expect(putRightWords(round({ check: told }))).toBe(
      "Put Dunno right about why the dog barked"
    );
    const best = { answerId: "a1", about: check.about };
    expect(putRightWords(round({ check: told, best }))).toBe(
      "Put Dunno right about it, too"
    );
  });

  it("isn't there otherwise", () => {
    expect(putRightWords(round())).toBeNull();
    for (const result of ["spotted", "missed"] as const) {
      expect(putRightWords(round({ check: { ...check, result } }))).toBeNull();
    }
  });

  it("is nothing to worry about when they went along with him", () => {
    const words = checkedWords("Robin", "missed");
    expect(words).toMatch(/nothing to worry about/);
    expect(words).not.toMatch(/wrong|miss|fail/i);
  });
});

it("keeps a note on one line", () => {
  expect(cleanCheer("  Well \n done!  ")).toBe("Well done!");
  expect(cleanCheer(" \n ")).toBe("");
});

it("only offers a note to a function that knows about them", () => {
  expect(canCheer(round())).toBe(false);
  expect(canCheer(round({ best: null }))).toBe(true);
});

it("names what they work on in a sentence", () => {
  expect(workingOnWords(["time-money", "main-idea"])).toBe(
    "time and money, main idea"
  );
});
