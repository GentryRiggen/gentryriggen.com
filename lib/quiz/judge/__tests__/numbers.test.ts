import { spokenNumber } from "../numbers";

describe("spokenNumber", () => {
  it.each([
    ["um forty two", 42],
    ["a hundred and five", 105],
    ["one hundred and 5", 105],
    ["2 hundred", 200],
    ["twelve hundred", 1200],
    ["nine thousand nine hundred and ninety nine", 9999],
    ["a thousand", 1000],
    ["1,000", 1000],
    ["105", 105],
    ["$3", 3],
    ["3 seats", 3],
    ["three, three seats", 3],
    ["twenty four", 24],
    ["twenty-four", 24],
    ["20 4", 24],
    ["twenty 4", 24],
    ["zero", 0],
    ["ate", 8],
    ["um tree", 3],
    ["won", 1],
    ["for", 4],
  ])("hears %p as %p", (said, value) => {
    expect(spokenNumber(said)).toBe(value);
  });

  it.each([
    "is it 6 or 7",
    "",
    "the sun",
    "i want to",
    "a tree",
    "3.5",
    "1/2",
    "six twelve",
    "to hundred",
    "for hundred and five",
    "won thousand",
  ])("hears no single number in %p", (said) => {
    expect(spokenNumber(said)).toBeNull();
  });
});
