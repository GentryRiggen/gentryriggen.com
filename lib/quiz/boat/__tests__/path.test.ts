import { freshIn, pathOf, type OnDay, type Step } from "../path";

// Two steps for each of the six levels, and the first has two questions.
const levelOf = (id: string) => Number(id[0]);
const STEPS: Step[] = [1, 2, 3, 4, 5, 6].flatMap((level) => [
  { can: `Easy ${level}`, of: [`${level}a`, `${level}b`] },
  { can: `Hard ${level}`, of: [`${level}c`] },
]);
const went = (
  questionId: string,
  day: string | null = "2030-01-01",
  result: OnDay["result"] = "knew"
): OnDay => ({ questionId, result, day });
const path = (all: OnDay[], level: number | null = 1) =>
  pathOf(STEPS, all, level, levelOf).map(({ is, can }) => `${is}: ${can}`);

it("begins with what is next, what comes then and where it goes", () => {
  expect(path([])).toEqual(["next: Easy 1", "later: Hard 1", "far: Hard 4"]);
  expect(path([], null)).toEqual([]);
});

it("keeps what they got, once and on two days, and never takes it back", () => {
  const once = [went("1a")];
  expect(path(once)[0]).toBe("got: Easy 1");
  const twice = [...once, went("1b", "2030-01-02", "learned")];
  expect(path(twice)[0]).toBe("done: Easy 1");
  expect(path([...twice, went("1a", "2030-02-01", "not_yet")])).toEqual(
    path(twice)
  );
  expect(pathOf(STEPS, twice, 1, levelOf)[0].day).toBe("2030-01-02");
});

it("says that one that stumped them is still the next", () => {
  expect(path([went("1a", "2030-01-01", "not_yet")])[0]).toBe("next: Easy 1");
});

it("goes on with their own level before the rest of the grade", () => {
  expect(path([], 2).slice(0, 2)).toEqual(["next: Easy 2", "later: Hard 2"]);
  const both = [went("2a"), went("2c")];
  expect(path(both, 2).slice(2)).toEqual([
    "next: Easy 1",
    "later: Hard 1",
    "far: Hard 4",
  ]);
});

it("is five long, and at the end it is all they can do", () => {
  const all = STEPS.flatMap(({ of }) => of).map((id) => went(id));
  expect(path(all, 6)).toHaveLength(5);
  expect(path(all, 6).every((one) => one.startsWith("got"))).toBe(true);
  // Nobody is told twice that the last one is ahead.
  expect(path(all.slice(0, -1), 6).at(-1)).toBe("next: Hard 6");
});

it("tells what a round has shown for the first time", () => {
  const round = (sentAt: number, ...ids: string[]) =>
    ids.map((questionId) => ({ questionId, result: "knew" as const, sentAt }));
  const missed = { questionId: "2c", result: "not_yet" as const, sentAt: 2 };
  const all = [...round(1, "1a"), ...round(2, "1b", "1c"), missed];
  expect(freshIn(STEPS, all, 2)).toEqual(["Hard 1"]);
  expect(freshIn(STEPS, all, 1)).toEqual(["Easy 1"]);
  expect(freshIn(STEPS, all, 3)).toEqual([]);
});
