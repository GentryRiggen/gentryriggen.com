import {
  camper,
  careless,
  clockStander,
  decoy,
  nudger,
  score,
  shuffler,
  small,
  streak,
  swapper,
  tidy,
} from "../testing/bots";

/**
 * Better ideas must score better: bots with plans of every kind play the
 * nights. A guard for the balance, and no proof that it is fun.
 */
const N = 120;
const away = (bot: Parameters<typeof score>[0], night: number): number =>
  score(bot, night, N).away;

describe("the nights", () => {
  it("lets a small child win the first two", () => {
    expect(away(small, 1)).toBeGreaterThanOrEqual(95);
    expect(away(small, 2)).toBeGreaterThanOrEqual(90);
  });

  it("pays for a plan on night 4", () => {
    const plain = away(tidy, 4);
    const swapped = away(swapper(), 4);
    const nudged = away(nudger, 4);
    expect(plain).toBeGreaterThanOrEqual(38);
    expect(plain).toBeLessThanOrEqual(65);
    expect(swapped).toBeGreaterThanOrEqual(75);
    expect(away(decoy, 4)).toBeGreaterThan(plain);
    // Carrying the real one right out of the room beats only shifting it.
    expect(nudged).toBeGreaterThan(plain + 8);
    expect(swapped).toBeGreaterThan(nudged);
    expect(away(careless, 4)).toBeLessThanOrEqual(plain - 8);
  });

  it("gets harder, and never hopeless", () => {
    expect(away(tidy, 6)).toBeLessThan(away(tidy, 3));
    expect(away(swapper(), 6)).toBeGreaterThanOrEqual(60);
  });

  it("wears out the same trick", () => {
    const five = streak(swapper("chair"), 4, 5, 80);
    expect(five[4]).toBeLessThan(five[0] - 25);
    expect(five[4]).toBeLessThan(55);
  });

  it("gives nothing away for nothing", () => {
    for (const night of [1, 4, 6]) {
      // Standing at the clock isn't hide and seek, and a lamp that dances
      // is no lamp.
      expect(away(clockStander, night)).toBeLessThanOrEqual(5);
      expect(away(shuffler, night)).toBeLessThanOrEqual(20);
    }
    // Hiding at home's own door is no better than hiding well.
    expect(away(camper, 4)).toBeLessThanOrEqual(away(tidy, 4) + 10);
  });
});
