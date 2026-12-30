import {
  countsAs,
  lineProblem,
  LONGEST,
  oneLine,
  ownCard,
  setIdOf,
} from "../sets";

it.each([
  ["Why is the light up so high?", null],
  ["It’s 1,000 °C, isn’t it? “Yes” — ½ of it…", null],
  ["Où est le phare?", null],
  ["  ", "empty"],
  ["x".repeat(61), "long"],
  ["Look at https://a.test", "link"],
  ["Look at www.a", "link"],
  ["See planets.com", "link"],
  ["me@home", "link"],
  ["Well done 🎉", "picture"],
  ["Sunny ☀", "picture"],
  ["Flag 🇫🇷", "picture"],
  ["two\nlines", "sign"],
  ["<b>bold</b>", "sign"],
  ["hidden\u200bsign", "sign"],
  ["back\u202ewards", "sign"],
])("%j is %s", (text, problem) => {
  expect(lineProblem(text, 60)).toBe(problem);
});

it("tidies what was typed onto one line", () => {
  expect(oneLine("  two\n lines ")).toBe("two lines");
  expect(lineProblem(oneLine("Cafe\u0301\u00a0noir"), 40)).toBeNull();
});

it("makes a question of a question and an answer", () => {
  const card = ownCard("Who kept the light?", "A keeper.");
  expect(card).toMatchObject({
    id: null,
    otherWay: "Who kept the light?",
    page: "A keeper.",
    about: "“Who kept the light?”",
    expected: {
      kind: "phrase",
      accept: ["A keeper"],
      mustInclude: "Means the same as: A keeper.",
    },
  });
  expect(countsAs("12")).toEqual({ kind: "number", value: 12 });
  expect(countsAs("12 steps").kind).toBe("phrase");
  // The longest there may be still fits everywhere it goes.
  const long = ownCard("q".repeat(LONGEST.say), "a".repeat(LONGEST.answer));
  expect(long.about.length).toBeLessThanOrEqual(LONGEST.about);
  expect(long.expected).toMatchObject({
    mustInclude: expect.stringMatching(/^.{1,300}$/),
  });
});

it("knows a set's question by its id", () => {
  expect(setIdOf("set-abcdefabcdef1234-12")).toBe("abcdefabcdef1234");
  for (const id of ["science-2-001", "set-short-1", "set-abcdefabcdef1234"]) {
    expect(setIdOf(id)).toBeNull();
  }
});
