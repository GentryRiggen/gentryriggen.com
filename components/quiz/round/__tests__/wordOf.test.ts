import { COMEBACKS } from "@/lib/quiz/comeback";
import { splitLead, withoutBack, wordsOf } from "../wordOf";

it("finds the word in each of what is read, one after the other", () => {
  const all = ["Yes!", "It says ship.", "", "It stuck!"];
  expect(wordsOf(0, ...all)).toEqual([0, -1, -1, -1]);
  expect(wordsOf(3, ...all)).toEqual([-1, 2, -1, -1]);
  expect(wordsOf(4, ...all)).toEqual([-1, -1, -1, 0]);
  expect(wordsOf(-1, ...all)).toEqual([-1, -1, -1, -1]);
});

it("takes what is said about the last time off the reason", () => {
  const { reason } = splitLead(`Yes! It says ship. ${COMEBACKS.got}`);
  expect(withoutBack(reason, "got")).toBe("It says ship.");
  expect(withoutBack(COMEBACKS.still, "still")).toBe("");
  expect(withoutBack("It says ship.")).toBe("It says ship.");
});
