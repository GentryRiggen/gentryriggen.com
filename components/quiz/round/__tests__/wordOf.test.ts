import { COMEBACKS, TRICKY_GOT } from "@/lib/quiz/comeback";
import { splitLead, splitReason, wordsOf } from "../wordOf";

it("finds the word in each of what is read, one after the other", () => {
  const all = ["Yes!", "It says ship.", "", "It stuck!"];
  expect(wordsOf(0, ...all)).toEqual([0, -1, -1, -1]);
  expect(wordsOf(3, ...all)).toEqual([-1, 2, -1, -1]);
  expect(wordsOf(4, ...all)).toEqual([-1, -1, -1, 0]);
  expect(wordsOf(-1, ...all)).toEqual([-1, -1, -1, -1]);
});

it("takes what is said about the last time off the reason", () => {
  const { reason } = splitLead(`Yes! It says ship. ${COMEBACKS.got}`);
  const praise = COMEBACKS.got;
  expect(splitReason(reason, "got")).toEqual({
    reason: "It says ship.",
    praise,
  });
  expect(splitReason(COMEBACKS.still, "still").reason).toBe("");
  expect(splitReason("It says ship.").reason).toBe("It says ship.");
  expect(splitReason(`It says ship. ${TRICKY_GOT}`)).toEqual({
    reason: "It says ship.",
    praise: TRICKY_GOT,
  });
});
