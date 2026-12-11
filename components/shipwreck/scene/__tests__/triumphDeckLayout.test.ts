import { getShip } from "@/lib/shipwreck/ships";
import { TRIUMPH_TIMES, triumph } from "@/lib/shipwreck/ships/triumph";
import {
  TRIUMPH_DECK_TIMES,
  WAVE_SPREAD_S,
  adriftLanternLevel,
  deckShownAt,
  fireGlowAt,
  fireSmokeAt,
  mistAt,
  shownOnDay,
  triumphDeckLayout,
} from "../triumphDeckLayout";

const T = TRIUMPH_TIMES;
const D = TRIUMPH_DECK_TIMES;
const layout = triumphDeckLayout(triumph);
const shown = (t: number) => deckShownAt(layout, t);

describe("the silly bits on her decks (the Carnival Triumph, spec R8)", () => {
  it("has none before their times, only the POOP DECK sign", () => {
    const s = shown(T.toilets - 1);
    expect(s).toEqual({
      tents: 0,
      mattresses: 0,
      bags: 0,
      stink: 0,
      flies: 0,
      hearts: 0,
      outOfOrder: false,
    });
    expect(layout.poopSign.width).toBeGreaterThan(3);
  });

  it("puts the sign on the door when the toilets stop", () => {
    expect(shown(T.toilets).outOfOrder).toBe(true);
  });

  it("brings the stink lines, bags, tents and flies at their times, more later", () => {
    expect(shown(T.stink + WAVE_SPREAD_S).stink).toBeGreaterThan(0);
    expect(shown(T.bags + WAVE_SPREAD_S).bags).toBeGreaterThan(0);
    expect(shown(T.tents - 1).tents).toBe(0);
    const day1 = shown(T.tents + WAVE_SPREAD_S);
    expect(day1.tents).toBeGreaterThan(5);
    expect(day1.flies).toBe(0);
    // Day 2: the flies, more stink lines, more tents and bags.
    const day2 = shown(D.tents2 + WAVE_SPREAD_S);
    expect(day2.flies).toBeGreaterThan(0);
    expect(day2.tents).toBeGreaterThan(day1.tents);
    expect(day2.stink).toBeGreaterThan(day1.stink);
    expect(day2.bags).toBeGreaterThan(day1.bags);
  });

  it("pops each wave in one by one, not all at once", () => {
    const first = shown(T.tents + 1).tents;
    const all = shown(T.tents + WAVE_SPREAD_S).tents;
    expect(first).toBeLessThan(all);
  });

  it("floats hearts up only at the pier", () => {
    expect(shown(T.docked - 1).hearts).toBe(0);
    expect(shown(T.docked + WAVE_SPREAD_S).hearts).toBeGreaterThan(8);
  });

  it("times her later waves by her clock (Day 2 evening after Day 2 morning)", () => {
    expect(shownOnDay(1, 5, 27)).toBe(0);
    expect(D.bags2).toBeGreaterThan(D.bags);
    expect(D.tents2).toBeGreaterThan(D.bags2);
    expect(D.stink3).toBeGreaterThan(D.tents2);
  });

  it("lays every piece on a deck of a crossover too", () => {
    const titanic = getShip("titanic");
    const other = triumphDeckLayout(titanic);
    expect(other.items.length).toBeGreaterThan(20);
    for (const item of other.items) {
      expect(Number.isFinite(item.x + item.y + item.z)).toBe(true);
      expect(Math.abs(item.y)).toBeLessThan(titanic.beam / 2);
    }
  });
});

describe("her fire (spec R7)", () => {
  it("glows from the start and is out at flamesOut", () => {
    expect(fireGlowAt(-1)).toBe(0);
    expect(fireGlowAt(5)).toBeGreaterThan(0.5);
    expect(fireGlowAt(T.flamesOut)).toBe(0);
  });

  it("smokes until it thins to nothing", () => {
    expect(fireSmokeAt(10)).toBeGreaterThan(0.5);
    expect(fireSmokeAt(T.smokeThins - 30)).toBeLessThan(fireSmokeAt(10));
    expect(fireSmokeAt(T.smokeThins)).toBe(0);
  });

  it("puffs the sprinklers' mist at its time only", () => {
    expect(mistAt(T.sprinklers - 1)).toBe(0);
    expect(mistAt(T.sprinklers + 5)).toBeGreaterThan(0);
    expect(mistAt(T.flamesOut + 60)).toBe(0);
  });
});

describe("Tent City's lanterns", () => {
  it("are lit only once the tents are up, and only in the dark", () => {
    expect(adriftLanternLevel(T.tents - 1, 1)).toBe(0);
    expect(adriftLanternLevel(T.tents + 1, 1)).toBe(1);
    expect(adriftLanternLevel(T.tents + 1, 0.025)).toBe(0);
  });
});
