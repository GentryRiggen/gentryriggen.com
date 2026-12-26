import { BUG_IDS } from "../bugs";
import { RACERS, RACE_WORDS, RIBBONS, rivals } from "../race";

test("a race has four different bugs, whoever is picked", () => {
  for (const mine of BUG_IDS) {
    const all = [mine, ...rivals(mine, BUG_IDS)];
    expect(new Set(all).size).toBe(RACERS);
  }
  expect(RIBBONS).toHaveLength(RACERS);
});

test("every line is short enough to read aloud", () => {
  const { dawdle, ...rest } = RACE_WORDS;
  for (const line of [...Object.values(rest), ...Object.values(dawdle).flat()])
    expect(line.length).toBeLessThanOrEqual(90);
});
