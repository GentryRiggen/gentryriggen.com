import { QUESTIONS } from "../../curriculum";
import type { Ask } from "../../types";
import { CLOSE_PERCENT, RIGHT_PERCENT } from "../passMarks";
import { judgeReading, scoreReading } from "../readAloud";

const TEN = "one two three four five six seven eight nine ten";
const LONG = "a b c d e f g h i j k l m n o p q r s t";
const first = (text: string, n: number) =>
  text.split(" ").slice(0, n).join(" ");

describe("scoreReading", () => {
  it("doesn't count repeats against a reader", () => {
    expect(
      scoreReading("The cat sat down", "the cat the cat sat down")
    ).toEqual({ matched: 4, total: 4, missed: 0 });
  });

  it("wants the words in order", () => {
    expect(scoreReading("The cat sat down", "down sat cat the").matched).toBe(
      1
    );
  });

  it.each([
    ["I have 10 red hats.", "i have ten red hats"],
    ["I have ten red hats.", "i have 10 red hats"],
    ["The jelly-fish can't swim.", "the jellyfish cant swim"],
    ["The jellyfish can swim.", "the jelly fish can swim"],
    ["We have company today.", "we have co today"],
    ["The captain’s hat is red.", "the captains hat is red"],
    ["We went to the two of them, too.", "we went too the 2 of them to"],
    ["He went to, to see twenty two.", "he went to see 20 to"],
    ["Four cats ate for a while.", "for cats 8 four a while"],
    ["She won one.", "she 1 won"],
    ["They're over there by their sea.", "there over their buy they're see"],
    ["My son can see the sun.", "my sun can sea the son"],
    [
      "Mr. Fox met Mrs. Hen and Dr. Owl.",
      "mister fox met missus hen and doctor owl",
    ],
    ["The 1st and 2nd and 21st.", "the first and second and twenty-first"],
    ["The twentieth of May.", "the 20th of may"],
    ["OK, go!", "okay go"],
    ["In 1999 it sank.", "in nineteen ninety nine it sank"],
    ["In nineteen oh five it sank.", "in 1905 it sank"],
    ["In 2026 it sank.", "in twenty twenty six it sank"],
    ["We ate at 7:05.", "we ate at seven oh five"],
    ["We ate at seven o'clock.", "we ate at 7:00"],
    ["It costs $5.", "it costs five dollars"],
    ["A merry-go-round!", "a merrygoround"],
    ["A merrygoround!", "a merry go round"],
    ["Someone went into the sunset.", "some one went in to the sun set"],
    ["Some one went in to town.", "someone went into town"],
  ])("doesn't cost a word: %p as %p", (passage, said) => {
    for (const [a, b] of [
      [passage, said],
      [said, passage],
    ]) {
      const { matched, total } = scoreReading(a, b);
      // "to, to" is said twice on one side only.
      if (!/to, to/.test(a)) expect([a, matched]).toEqual([a, total]);
    }
  });
});

describe("the curriculum's passages", () => {
  const SPELLINGS = [
    "to too two 2",
    "for four 4",
    "ate eight 8",
    "won one 1",
    "see sea",
    "their there they're",
    "son sun",
    "past passed",
    "by buy bye",
    "be bee",
    "not knot",
    "red read",
    "some sum",
    "way weigh",
    "whole hole",
    "straight strait",
    "would wood",
    "hear here",
    "new knew",
    "no know",
    "ok okay",
  ].map((group) => group.split(" "));
  const passages = QUESTIONS.flatMap((q): Ask[] => [
    q,
    ...q.lesson.steps.map((s) => s.ask),
    ...q.checks,
  ]).flatMap((ask) => ask.passage ?? []);

  it("lose nothing to a spelling, and are right read exactly", () => {
    expect(passages.length).toBeGreaterThan(30);
    for (const passage of passages) {
      expect([passage, judgeReading(passage, passage)]).toEqual([
        passage,
        "right",
      ]);
      const readings = SPELLINGS.flatMap((group) =>
        group.map((as) =>
          passage.replace(/[a-z0-9']+/gi, (word) =>
            group.includes(word.toLowerCase()) ? as : word
          )
        )
      );
      readings.push(
        passage.replace(/\b(jelly|sun|sub|flash)(?=[a-z])/g, "$1 ")
      );
      for (const said of readings) {
        const { matched, total } = scoreReading(passage, said);
        expect([said, matched]).toEqual([said, total]);
      }
    }
  });
});

it("tells contractions from the words they look like", () => {
  expect(scoreReading("The shell is red", "the she'll is red").matched).toBe(3);
  expect(scoreReading("We're here", "were here").matched).toBe(1);
  expect(scoreReading("We’re here. It's fun!", "we're here its fun")).toEqual({
    matched: 4,
    total: 4,
    missed: 0,
  });
});

describe("judgeReading", () => {
  it.each([
    [LONG, first(LONG, 20), "right"],
    [LONG, first(LONG, 16), "right"],
    [LONG, first(LONG, 15), "close"],
    [LONG, first(LONG, 10), "close"],
    [LONG, first(LONG, 9), "wrong"],
    [TEN, first(TEN, 8), "right"],
    [TEN, first(TEN, 7), "close"],
    [TEN, first(TEN, 5), "close"],
    [TEN, first(TEN, 4), "wrong"],
    ["a b c d e", "a b c d", "right"],
    ["a b c d e", "a b c", "close"],
    ["a b c d e f g h i", "a b c d e f g h", "right"],
    ["a b c d", "a b c", "close"],
    [TEN, "", "unclear"],
    [TEN, "um", "unclear"],
    [TEN, "the big dog", "unclear"],
    [TEN, "the big dog barked", "wrong"],
    [TEN, "one big dog", "wrong"],
    ["", "the cat sat on the mat", "unclear"],
  ])("judges %p read as %p: %s", (passage, said, verdict) => {
    expect(judgeReading(passage, said)).toBe(verdict);
  });

  const SHELL = "The shell is in a dish.";
  it.each([
    [SHELL, ["shell", "dish"], "the shell's in a dish"],
    [SHELL, ["shell", "dish"], "the shell’s in a dish"],
    [SHELL, ["shell", "dish"], "the shells in a dish"],
    ["It's in a red shed.", ["shed"], "it is in a red she'd"],
    ["I wish I had a red shed.", ["wish", "shed"], "i whish i had a red she'd"],
    ["A fish can shop on a ship.", ["fish"], "a phish can shoppe on a ship"],
  ])("hears %p practising %p in %p", (passage, targets, said) => {
    expect(judgeReading(passage, said, targets)).toBe("right");
  });

  it("doesn't hear a missing is where there was none", () => {
    expect(judgeReading(SHELL, "the shells is in a dish", ["shell"])).toBe(
      "close"
    );
    expect(judgeReading("The shell fell in.", "the shell's fell in")).toBe(
      "close"
    );
  });

  const SHIP = "A fish can shop on a ship.";
  const TARGETS = ["fish", "shop", "ship"];

  it.each([
    [SHIP, TARGETS, "a fish can shop on a ship", "right"],
    // The rest of a short line may lose a word. What it practises may not.
    [SHIP, TARGETS, "a fish can shop on ship", "right"],
    [SHIP, TARGETS, "a fish can shop on a sip", "close"],
    [SHIP, TARGETS, "a fish can sop on a ship", "close"],
    [SHIP, [], "a fish can shop on a sip", "right"],
    // Said somewhere, but not where it belongs.
    [SHIP, TARGETS, "a ship can shop on a ship", "close"],
    [SHIP, TARGETS, "a sip a fish can shop on a sh ship", "right"],
    // A target never makes a bad reading better.
    [SHIP, TARGETS, "fish shop ship", "wrong"],
    [SHIP, TARGETS, "the big dog", "unclear"],
    // The same sound rules as every other word.
    [
      "We ate by the sea today.",
      ["ate", "sea"],
      "we 8 by the see today",
      "right",
    ],
    [
      "The jellyfish can glow.",
      ["jellyfish"],
      "the jelly fish can glow",
      "right",
    ],
    ["We’re on the ship now.", ["we're"], "we're on the ship now", "right"],
    ["We're on the ship now.", ["we're"], "were on the ship now", "close"],
  ])("%p practising %p, read as %p: %s", (passage, targets, said, verdict) => {
    expect(judgeReading(passage, said, targets)).toBe(verdict);
  });

  it("holds each place a target has in the passage", () => {
    const passage = "The ship met a ship by the old red dock.";
    expect(
      judgeReading(passage, "the ship met a sip by the old red dock", ["ship"])
    ).toBe("close");
  });

  it("is lenient until real rounds say otherwise", () => {
    expect([RIGHT_PERCENT, CLOSE_PERCENT]).toEqual([80, 50]);
  });
});
