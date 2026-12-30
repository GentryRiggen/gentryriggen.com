import { QUESTIONS } from "..";
import { STEPS } from "../steps";

const all = Object.values(STEPS).flat();
const levelOf = (id: string) => Number(/-(\d)-\d{3}$/.exec(id)![1]);

it("has one step for every question, and none for what is gone", () => {
  expect(all.flatMap(({ of }) => of).sort()).toEqual(
    QUESTIONS.map(({ id }) => id).sort()
  );
});

it("goes from the easiest to the hardest, a grade at a time", () => {
  for (const steps of Object.values(STEPS)) {
    const grades = steps.map(({ of }) => {
      const [first, ...others] = of.map((id) => Math.ceil(levelOf(id) / 2));
      expect({ of, others }).toEqual({ of, others: others.map(() => first) });
      return first;
    });
    expect(grades).toEqual(grades.slice().sort());
    const levels = steps.map(({ of }) => Math.min(...of.map(levelOf)));
    expect(levels).toEqual(levels.slice().sort());
  }
});

it("says each in a few plain words, once", () => {
  for (const { can } of all) {
    expect(can).toMatch(/^[A-Z][a-z]/);
    expect(can).not.toMatch(/[.!?]$|grade|level|%/i);
    expect({ can, isShort: can.split(" ").length <= 9 }).toEqual({
      can,
      isShort: true,
    });
  }
  expect(new Set(all.map(({ can }) => can)).size).toBe(all.length);
});
