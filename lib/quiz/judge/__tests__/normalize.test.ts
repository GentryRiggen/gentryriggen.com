import { normalize } from "../normalize";
import { canonical } from "../numbers";

describe("normalize", () => {
  it.each([
    ["The Sun!", "the sun"],
    ["  um,   the   sun?  ", "the sun"],
    ["Uh, er, hmm... the sun", "the sun"],
    ["It's the dog’s “tummy”", "its the dogs tummy"],
    ["like when you eat", "when you eat"],
    ["um like when you eat", "when you eat"],
    ["I like it", "i like it"],
    ["7:30", "7 30"],
    ["5/8", "5/8"],
    ["3.5", "3.5"],
    ["1,000", "1000"],
    ["half-way", "half way"],
    ["um", ""],
    ["Mm-hmm.", "yes"],
    ["mhm", "yes"],
    ["uh-huh, the sun", "yes the sun"],
    ["uh-uh", "no"],
    ["Nuh-uh!", "no"],
    ["uh, uh, the sun", "the sun"],
    ["it`s the dog´s", "its the dogs"],
    ["donʼt", "dont"],
    ["a café", "a cafe"],
    ["¾", "3/4"],
    ["?!.", ""],
  ])("turns %p into %p", (said, expected) => {
    expect(normalize(said)).toBe(expected);
  });
});

describe("canonical", () => {
  it.each([
    ["seven thirty", "7:30"],
    ["7 thirty", "seven thirty"],
    ["twenty four", "24"],
    ["five eighths", "5 eighths"],
    ["a hundred and five cents", "105 cents"],
  ])("makes %p and %p the same", (one, other) => {
    expect(canonical(one)).toBe(canonical(other));
  });
});
