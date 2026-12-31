import {
  isBetter,
  joinProgress,
  newProgress,
  type Progress,
} from "../progress";

it("knows that for a time, less is better", () => {
  expect(isBetter("coral-race", 50, 60)).toBe(true);
  expect(isBetter("coral-treasure", 50, 60)).toBe(false);
});

it("joins two saves without losing anything, old stars and all", () => {
  const a: Progress = {
    ...newProgress(),
    earned: 40,
    stars: { "coral-race": 3 },
    best: { "coral-race": 50 },
    secrets: ["sock"],
  };
  const b: Progress = {
    ...newProgress(),
    earned: 90,
    stars: { "coral-race": 1, "coral-air": 2 },
    best: { "coral-race": 45 },
    secrets: ["tooth"],
    flips: 4,
  };
  expect(joinProgress(a, b)).toMatchObject({
    earned: 90,
    stars: { "coral-race": 3, "coral-air": 2 },
    best: { "coral-race": 45 },
    secrets: ["sock", "tooth"],
    flips: 4,
  });
});
