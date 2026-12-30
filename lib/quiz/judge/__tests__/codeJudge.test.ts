import { QUESTIONS } from "../../curriculum";
import type { Ask } from "../../types";
import { codeJudge, judgeTap } from "../codeJudge";

const num = (value: number, say = "How many seats are empty?"): Ask => ({
  say,
  expected: { kind: "number", value },
});
const phrase = (accept: string[], kind: "phrase" | "open" = "phrase"): Ask => ({
  say: "What is it?",
  expected: { kind, accept, mustInclude: "", commonMistakes: [] },
});
const reading = (passage: string): Ask => ({
  say: "Read it.",
  passage,
  expected: { kind: "readAloud" },
});
const ANY = [num(4), phrase(["the sun"]), reading("The cat sat down")];

describe("a tapped answer", () => {
  const tap: Ask = {
    say: "Which word says ship?",
    choices: [{ label: "sip" }, { label: "ship" }, { label: "shop" }],
    expected: { kind: "tap", answer: "ship" },
  };

  it("is right or wrong and nothing else", () => {
    expect(judgeTap(tap, "ship")).toBe("right");
    expect(judgeTap(tap, "sip")).toBe("wrong");
  });

  it("must be one of the choices, of a tapped question", () => {
    expect(() => judgeTap(tap, "chip")).toThrow();
    expect(() => judgeTap(num(4), "4")).toThrow();
  });

  it("is never judged from words", () => {
    expect(() => codeJudge(tap, "ship")).toThrow();
  });
});

it("holds a reading to the words it practises", () => {
  const ask: Ask = {
    say: "Read it.",
    passage: "A fish can shop on a ship.",
    expected: { kind: "readAloud", targets: ["ship"] },
  };
  expect(codeJudge(ask, "a fish can shop on a sip")).toBe("close");
  expect(codeJudge(ask, "a fish can sop on a ship")).toBe("right");
});

describe("I don't know", () => {
  it.each([
    "I dunno",
    "um, I don't know",
    "I do not know.",
    "no idea",
    "I have no idea",
    "not sure",
    "I'm not sure",
    "no clue",
    "I forget",
    "idk",
    "um I don't know, sorry",
    "I don't know. I don't know.",
    "I don't really know",
    "I don't know this one",
    "I don't know that word",
    "I don't remember",
    "I can't remember",
    "I give up",
    "I can't read this",
    "I can't read it",
    "I can't",
    "I cannot",
  ])("hears %p", (said) => {
    for (const ask of ANY) expect(codeJudge(ask, said)).toBe("dont_know");
  });

  it("doesn't fire when more is said", () => {
    for (const ask of ANY) {
      expect(codeJudge(ask, "I don't know why but forty two")).not.toBe(
        "dont_know"
      );
    }
    expect(codeJudge(num(4), "I don't know, four?")).toBeNull();
  });

  it("doesn't fire when the answer is that phrase", () => {
    expect(codeJudge(phrase(["not sure"]), "not sure")).toBe("right");
    expect(codeJudge(reading("I don't know."), "I don't know")).toBe("right");
  });

  it.each([
    ["he was not sure", "I'm not sure"],
    ["she forgot her hat", "I forgot"],
    ["he can't swim", "I can't"],
    ["she doesn't know the way", "I don't know"],
  ])("leaves it to Claude when %p is accepted and %p is said", (a, said) => {
    expect(codeJudge(phrase([a]), said)).toBeNull();
    expect(codeJudge(phrase([a], "open"), said)).toBeNull();
  });
});

describe("silence", () => {
  it.each([
    "",
    "um...",
    "[BLANK_AUDIO]",
    "(silence)",
    "*music*",
    "♪",
    "[BLANK_AUDIO] (dog barking) um",
    "(crying)",
    "[crying, screaming]",
    "*sobbing* [BLANK_AUDIO]",
    "(speaking in foreign language)",
    "(baby crying in the background)",
    "Thank you.",
    "Thanks for watching!",
    "[music] Thank you for watching.",
  ])("hears %p as unclear", (said) => {
    for (const ask of ANY) expect(codeJudge(ask, said)).toBe("unclear");
  });

  it("takes thank you when that is the answer", () => {
    expect(codeJudge(phrase(["thank you"]), "Thank you!")).toBe("right");
    expect(codeJudge(reading("Thank you."), "thank you")).toBe("right");
  });

  it("judges what is left without the tags", () => {
    expect(codeJudge(num(3), "[noise] three")).toBe("right");
    expect(codeJudge(phrase(["the sun"]), "(coughs) the sun")).toBe("right");
    expect(codeJudge(ANY[2], "*sniff* the cat sat down")).toBe("right");
    expect(codeJudge(num(3), "3 (or 4)")).toBeNull();
  });

  it("keeps the child's own words, brackets or not", () => {
    for (const said of ["three (or four)", "(not) three", "*not* three"]) {
      expect(codeJudge(num(3), said)).toBeNull();
    }
    for (const said of ["(three)", "[three]", "♪ three ♪"]) {
      expect(codeJudge(num(3), said)).toBe("right");
    }
    const sun = phrase(["the sun"]);
    expect(codeJudge(sun, "I don't know (the sun)")).toBeNull();
    expect(codeJudge(sun, "the sun (or the moon)")).toBeNull();
    expect(codeJudge(ANY[2], "(the cat sat down)")).toBe("right");
  });

  it("leaves it to Claude when some words were lost", () => {
    expect(codeJudge(num(3), "three [inaudible]")).toBeNull();
    expect(codeJudge(phrase(["wet"]), "[inaudible] wet")).toBeNull();
    expect(codeJudge(num(3), "[inaudible]")).toBe("unclear");
  });

  it("never passes a reading with nothing to read", () => {
    for (const said of ["", "the cat", "a much longer thing was said"]) {
      expect(codeJudge(reading(""), said)).toBe("unclear");
    }
  });
});

describe("numbers", () => {
  it.each([
    [42, "forty-two"],
    [42, "it's forty two"],
    [3, "tree"],
    [3, "three seats"],
    [3, "3 more"],
    [3, "I think it's 3"],
    [30, "thirty"],
    [3, "3 seats are empty"],
    [3, "three, um, three seats"],
    [3, "there are three left"],
    [3, "The answer is three."],
    [3, "maybe three altogether"],
    [3, "that's 3 in all"],
    [1, "one seat"],
    [200, "two hundred"],
    [1, "one"],
    [1, "um, it's one"],
    [1, "just 1"],
    [1, "won"],
    [8, "ate"],
    [105, "a hundred and five"],
  ])("takes %p said as %p", (value, said) => {
    expect(codeJudge(num(value), said)).toBe("right");
  });

  it.each([
    [13, "thirty"],
    [30, "thirteen"],
    [19, "ninety"],
    [15, "fifty"],
    [115, "a hundred and fifty"],
    [42, "forty"],
    [105, "a hundred"],
    [245, "two hundred"],
    [1005, "one thousand"],
  ])("asks again for %p heard as %p", (value, said) => {
    expect(codeJudge(num(value), said)).toBe("unclear");
  });

  it.each([
    [42, "fifty"],
    [13, "ten"],
    [4, "forty"],
    [3, "seventeen"],
    [3, "not three"],
    [3, "it isn't 3"],
    [3, "no, 3"],
    [3, "3 or so"],
    [3, "minus 3"],
    [3, "-3"],
    [3, "3 and a half"],
    [3, "third"],
    [3, "3rd"],
    [3, "3.5"],
    [3, "3/4"],
    [3, "3%"],
    [3, "3 percent"],
    [3, "3:00"],
    [30, "30:30"],
    [3, "three o'clock"],
    [3, "about 3"],
    [3, "more than 3"],
    [3, "3 plus"],
    [3, "three or four"],
    [13, "not thirty"],
    [1, "I don't want one"],
    [1, "that one"],
    [1, "this 1"],
    [1, "one of them"],
    [3, "the sun"],
    [3, "3 million"],
    [3, "double three"],
    [3, "three and three"],
    [3, "three - three"],
    [3, "three fours"],
    [3, "three hundreds"],
    [3, "3 fewer"],
    [3, "three and a bit"],
    [3, "take away three"],
    [3, "couldn't be three"],
    [3, "it cannot be three"],
    [3, "anything except three"],
    [3, "instead of three"],
    [3, "nah three"],
    [3, "uh-uh, three"],
    [3, "nuh-uh three"],
    [3, "I have three dogs"],
    [3, "3½"],
    [3, ".3"],
    [3, "3+"],
    [3, "3-3"],
    [6, "I'm six years old"],
    [20, "twenty something"],
    [200, "to hundred"],
    [100, "to hundred"],
    [100, "too hundred"],
    [100, "for hundred"],
    [100, "tree hundred"],
    [100, "free hundred"],
    [100, "won hundred"],
    [100, "ate hundred"],
    [1000, "to thousand"],
  ])("leaves %p heard as %p to Claude", (value, said) => {
    expect(codeJudge(num(value), said)).toBeNull();
  });
});

it("takes a number with what the question counts", () => {
  const windows = "A ship has 4 rows of windows. How many windows is that?";
  expect(codeJudge(num(24, windows), "24 windows")).toBe("right");
  const dogs = "We saw 2 dogs, then 1 more. How many dogs is that?";
  expect(codeJudge(num(3, dogs), "I have three dogs")).toBe("right");
  const seats = "4 rows have 7 bugs. How many seats are empty?";
  expect(codeJudge(num(3, seats), "3 seats")).toBe("right");
  expect(codeJudge(num(3, seats), "3 bugs")).toBeNull();
  expect(codeJudge(num(3, "How many fewer seats?"), "3 fewer")).toBeNull();
});

describe("phrases and open answers", () => {
  const sun = phrase(["the sun"]);

  it.each(["um, the sun!", "sun", "It's the sun", "it is the sun"])(
    "takes %p",
    (said) => {
      expect(codeJudge(sun, said)).toBe("right");
    }
  );

  it.each([
    [["sun"], "because the sun"],
    [["sun"], "I think it's a sun"],
    [["because it's light out"], "it's light out"],
    [["7:30"], "seven thirty"],
    [["seven thirty"], "it's 7:30"],
    [["five eighths"], "5 eighths"],
    [["a"], "a"],
  ])("accepts %p said as %p", (accept, said) => {
    expect(codeJudge(phrase(accept), said)).toBe("right");
    expect(codeJudge(phrase(accept, "open"), said)).toBe("right");
  });

  it("doesn't hear a big number as a clock time", () => {
    const clock = phrase(["1:30", "130", "one thirty"]);
    expect(codeJudge(clock, "a hundred and thirty")).toBeNull();
    expect(codeJudge(clock, "one hundred thirty")).toBeNull();
    for (const said of ["130", "1:30", "one thirty"]) {
      expect(codeJudge(clock, said)).toBe("right");
    }
    const count = phrase(["130"]);
    expect(codeJudge(count, "a hundred and thirty")).toBe("right");
  });

  it("hears a sound for yes or no", () => {
    expect(codeJudge(phrase(["yes"]), "mm-hmm")).toBe("right");
    expect(codeJudge(phrase(["yes"]), "uh-uh")).toBeNull();
  });

  it.each(["the moon", "not the sun", "the sun is cold", "the", "it is"])(
    "leaves %p to Claude",
    (said) => {
      expect(codeJudge(sun, said)).toBeNull();
    }
  );
});

describe("the curriculum's samples and accepted answers", () => {
  const everyAsk = QUESTIONS.flatMap((q) => [
    { where: q.id, ask: q as Ask },
    ...q.lesson.steps.map((s, i) => ({ where: `${q.id} s${i}`, ask: s.ask })),
    ...(q.prove ? [{ where: `${q.id} prove`, ask: q.prove }] : []),
    ...q.checks.map((ask, i) => ({ where: `${q.id} c${i}`, ask })),
  ]);
  const asks = everyAsk.filter(({ ask }) => ask.expected.kind !== "tap");

  it("takes one choice of every tapped ask as right", () => {
    for (const { where, ask } of everyAsk) {
      if (ask.expected.kind !== "tap") continue;
      const right = ask.choices!.filter(
        ({ label }) => judgeTap(ask, label) === "right"
      );
      expect([where, right.length]).toEqual([where, 1]);
    }
  });

  it("takes every accepted phrase as right", () => {
    for (const { where, ask } of asks) {
      if (ask.expected.kind === "number") {
        const said = String(ask.expected.value);
        expect([where, codeJudge(ask, said)]).toEqual([where, "right"]);
      } else if (ask.expected.kind === "readAloud") {
        expect([where, codeJudge(ask, ask.passage!)]).toEqual([where, "right"]);
      } else if (ask.expected.kind !== "tap") {
        for (const said of ask.expected.accept) {
          expect([where, said, codeJudge(ask, said)]).toEqual([
            where,
            said,
            "right",
          ]);
        }
      }
    }
  });

  it("never takes the question read back as the answer", () => {
    for (const { where, ask } of asks) {
      if (ask.expected.kind !== "number") continue;
      const said = [ask.say, ...ask.say.split(/(?<=[.?!])/)];
      for (const one of said) {
        expect([where, one, codeJudge(ask, one)]).not.toEqual([
          where,
          one,
          "right",
        ]);
      }
    }
  });

  it("never counts a right sample against a child", () => {
    for (const q of QUESTIONS) {
      for (const said of q.samples?.right ?? []) {
        const verdict = codeJudge(q, said);
        const fine =
          q.expected.kind === "readAloud" ? ["right"] : ["right", null];
        expect([said, fine.includes(verdict)]).toEqual([said, true]);
      }
    }
  });

  it("never takes a wrong sample as right", () => {
    for (const q of QUESTIONS) {
      for (const said of q.samples?.wrong ?? []) {
        expect([said, codeJudge(q, said)]).not.toEqual([said, "right"]);
      }
    }
  });
});
