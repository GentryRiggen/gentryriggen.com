import { JOB_IDS } from "../ids";
import {
  buy,
  finishJob,
  isBetter,
  isOpen,
  joinProgress,
  newProgress,
  nextSea,
  PART_COST,
  purse,
  SEA_STARS,
  STAR_PEARLS,
  starsOf,
  type Progress,
} from "../progress";

const withStars = (n: number): Progress => ({
  ...newProgress(),
  stars: Object.fromEntries(JOB_IDS.slice(0, n).map((id) => [id, 1])),
});

it("opens seas as stars add up", () => {
  expect(isOpen(newProgress(), "coral")).toBe(true);
  expect(nextSea(newProgress())).toBe("wrecks");
  expect(isOpen(withStars(SEA_STARS.wrecks - 1), "wrecks")).toBe(false);
  expect(isOpen(withStars(SEA_STARS.wrecks), "wrecks")).toBe(true);
});

it("pays for a go, and for each star only once", () => {
  const first = finishJob(newProgress(), {
    id: "coral-race",
    stars: 2,
    score: 60,
    pearls: 10,
  });
  expect(first.bonus).toBe(2 * STAR_PEARLS);
  expect(first.progress.earned).toBe(10 + 2 * STAR_PEARLS);
  expect(first.isBest).toBe(true);
  const worse = finishJob(first.progress, {
    id: "coral-race",
    stars: 1,
    score: 70,
    pearls: 5,
  });
  expect(worse.newStars).toBe(0);
  expect(worse.isBest).toBe(false);
  expect(starsOf(worse.progress)).toBe(2);
  expect(worse.progress.best["coral-race"]).toBe(60);
});

it("says which sea a go opened", () => {
  const end = finishJob(withStars(SEA_STARS.wrecks - 1), {
    id: "coral-wave",
    stars: 3,
    score: 1,
    pearls: 0,
  });
  expect(end.opened).toBe("wrecks");
});

it("knows that for a time, less is better", () => {
  expect(isBetter("coral-race", 50, 60)).toBe(true);
  expect(isBetter("coral-treasure", 50, 60)).toBe(false);
});

it("sells a part only to a full enough purse", () => {
  expect(buy(newProgress(), "engine")).toBeNull();
  const bought = buy({ ...newProgress(), earned: PART_COST[0] }, "engine")!;
  expect(bought.parts.engine).toBe(1);
  expect(purse(bought)).toBe(0);
});

it("joins two goes without losing anything", () => {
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
