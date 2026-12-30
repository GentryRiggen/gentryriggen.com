import { JOB_IDS, SEA_IDS } from "../ids";
import { kindOf, seaOf } from "../jobs";
import { play } from "../testing/bot";

/** Parts a player has bought by each sea, more or less. */
const LEVEL = { coral: 0, wrecks: 1, smokers: 2, ice: 2, trench: 3 } as const;
const SEEDS = [0.13, 0.4, 0.77];

// A bot that drives well, and one that only points the stick.
describe.each(SEA_IDS.map((id) => [id]))("the jobs of %s", (sea) => {
  const jobs = JOB_IDS.filter((id) => seaOf(id) === sea);
  it.each(jobs.map((id) => [id]))("%s can be won", (id) => {
    const best = Math.max(
      ...SEEDS.map((seed) => play(id, { seed, level: LEVEL[sea] }).end.stars)
    );
    // The bot is no flyer: it takes a child a minute to beat it.
    expect(best).toBeGreaterThanOrEqual(kindOf(id) === "air" ? 1 : 2);
  });
});

describe("somebody of six, who never touches turbo", () => {
  it.each(
    JOB_IDS.filter((id) => seaOf(id) === "coral" && kindOf(id) !== "air").map(
      (id) => [id]
    )
  )("wins a star in %s", (id) => {
    const best = Math.max(
      ...SEEDS.map((seed) => play(id, { seed, skill: 0.5 }).end.stars)
    );
    expect(best).toBeGreaterThanOrEqual(1);
  });
  it("catches every thief in the end", () => {
    for (const id of JOB_IDS.filter((j) => kindOf(j) === "chase"))
      expect(play(id, { skill: 0.5 }).end.stars).toBeGreaterThanOrEqual(1);
  });
});
