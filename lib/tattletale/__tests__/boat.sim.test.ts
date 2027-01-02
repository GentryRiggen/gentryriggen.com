import { quietly, SURE } from "../fingers";
import { BOAT } from "../house/boat";
import {
  clever,
  dumper,
  giggler,
  hider,
  natural,
  score,
  swapper,
  type BotMaker,
} from "../testing/bots";
import type { Sort } from "../types";

/** The boat's nights, held to what Gran's are (nights.sim.test.ts). */
const N = 100;
const nights = (bot: BotMaker, sort: Sort = "things"): number[] =>
  [1, 2, 3, 4, 5, 6].map((n) => score(bot, n, N, 1, sort, BOAT).away);

describe("the nights aboard", () => {
  it("is kind at first, and harder every other night", () => {
    for (const bot of [natural, hider]) {
      const won = nights(bot);
      expect(won[0]).toBeGreaterThanOrEqual(92);
      expect(won[1]).toBeGreaterThanOrEqual(85);
      expect(won[0]).toBeGreaterThan(won[3]);
      expect(won[2]).toBeGreaterThan(won[5]);
      expect(won[5]).toBeGreaterThanOrEqual(36);
    }
  });

  it("pays for a good place, and for keeping quiet", () => {
    const careless = nights(dumper);
    const sensible = nights(natural);
    const giggling = nights(giggler);
    for (const n of [3, 4, 5]) {
      expect(sensible[n]).toBeGreaterThanOrEqual(careless[n] + 22);
      expect(sensible[n]).toBeGreaterThanOrEqual(giggling[n] + 25);
    }
    expect(nights(clever)[5]).toBeGreaterThanOrEqual(58);
    expect(nights(swapper())[3]).toBeGreaterThanOrEqual(62);
  });

  it("is a whole game with only hiding places", () => {
    const won = nights(hider, "hiding");
    expect(won[2]).toBeGreaterThanOrEqual(75);
    expect(won[5]).toBeGreaterThanOrEqual(34);
  });

  it("has no place that is safe on the last night, nor a hard one on the first", () => {
    for (const { id } of BOAT.spots) {
      const sitter: BotMaker = () => {
        const quiet = quietly(SURE);
        return (r, rng) => [
          ...quiet(r, rng),
          ...(r.tick === 0
            ? [{ do: "hide" as const, spot: id, isRun: false }]
            : []),
        ];
      };
      const last = score(sitter, 6, N, 1, "hiding", BOAT).found;
      const first = score(sitter, 1, N, 1, "hiding", BOAT).found;
      expect([id, last >= 33, first <= 55]).toEqual([id, true, true]);
    }
  });
});
