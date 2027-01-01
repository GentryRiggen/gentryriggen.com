import {
  camper,
  clever,
  clockStander,
  dumper,
  giggler,
  hider,
  homebird,
  middler,
  natural,
  score,
  shuffler,
  streak,
  swapper,
} from "../testing/bots";

/**
 * Better ideas must score better: bots with plans of every kind play the
 * nights. A guard for the balance, and no proof that it is fun.
 */
const N = 150;
const away = (bot: Parameters<typeof score>[0], night: number): number =>
  score(bot, night, N).away;

describe("the nights", () => {
  it("lets a small child win the first two", () => {
    expect(away(natural, 1)).toBeGreaterThanOrEqual(95);
    expect(away(natural, 2)).toBeGreaterThanOrEqual(90);
    expect(away(dumper, 1)).toBeGreaterThanOrEqual(85);
  });

  it("pays for a good place on night 4, whatever the ten things are", () => {
    const anywhere = away(dumper, 4);
    const plain = away(natural, 4);
    const tucked = away(clever, 4);
    expect(anywhere).toBeLessThanOrEqual(48);
    expect(away(middler, 4)).toBeLessThanOrEqual(42);
    expect(plain).toBeGreaterThanOrEqual(anywhere + 25);
    expect(plain).toBeLessThanOrEqual(88);
    expect(tucked).toBeGreaterThanOrEqual(78);
    expect(tucked).toBeGreaterThan(plain - 2);
    expect(away(swapper(), 4)).toBeGreaterThanOrEqual(72);
    // Being found at all tells them apart more sharply still.
    expect(score(dumper, 4, N).found).toBeGreaterThanOrEqual(75);
    expect(score(clever, 4, N).found).toBeLessThanOrEqual(45);
  });

  it("is as good a game for somebody who only hides", () => {
    const nights = [1, 2, 3, 4, 5, 6].map((n) => away(hider, n));
    for (const n of [0, 1, 2]) expect(nights[n]).toBeGreaterThanOrEqual(80);
    expect(nights[2]).toBeGreaterThan(nights[3]);
    expect(nights[3]).toBeGreaterThan(nights[5]);
    expect(nights[5]).toBeGreaterThanOrEqual(42);
  });

  it("gets harder, and never hopeless", () => {
    expect(away(natural, 6)).toBeLessThan(away(natural, 3));
    expect(away(clever, 6)).toBeGreaterThanOrEqual(55);
  });

  it("wears out the same place", () => {
    const five = streak(homebird(0, 13.6), 4, 5, 80);
    expect(five[4]).toBeLessThan(five[0] - 12);
  });

  it("gives nothing away for nothing", () => {
    for (const night of [1, 4, 6]) {
      // Standing at the clock isn't hide and seek, and a lamp that dances
      // is no lamp.
      expect(away(clockStander, night)).toBeLessThanOrEqual(5);
      expect(away(shuffler, night)).toBeLessThanOrEqual(20);
    }
    // Hiding at home's own door is no better than hiding well.
    expect(away(camper, 4)).toBeLessThanOrEqual(away(natural, 4) + 10);
    // And keeping a giggle in is worth it.
    expect(away(giggler, 4)).toBeLessThan(away(natural, 4) - 15);
  });
});
