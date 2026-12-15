import { felicity, specFor } from "../../ships";
import { felicityClock } from "../../ships/felicity";
import { fireNeverStartsSpec } from "../../ships/fireNeverStarts";
import {
  CAR_MAKES,
  CARS_ABOARD,
  CARS_TOTAL,
  CARS_VALUE_USD,
  carsToasted,
  countsCars,
} from "../carsToasted";
import { alarmLevel, FIRE_DECKS, FIRE_START, fireState } from "../fireState";

const HOUR = 3600;
const hottest = (clockS: number) =>
  Math.max(...fireState(clockS, felicity).decks);

describe("the Felicity Ace's fire (her R4)", () => {
  it("starts on Day 1 in one middle deck forward of midships", () => {
    expect(hottest(0)).toBe(0);
    const { decks } = fireState(HOUR, felicity);
    expect(decks).toHaveLength(FIRE_DECKS);
    expect(decks.flatMap((h, i) => (h > 0 ? [i] : []))).toEqual([
      FIRE_START.deck,
    ]);
    expect(FIRE_START.deck).toBeGreaterThan(2);
    expect(FIRE_START.deck).toBeLessThan(FIRE_DECKS - 3);
    expect(FIRE_START.x).toBeGreaterThan(0);
  });

  it("burns on every deck by Day 2 and hard to Day 6", () => {
    for (const t of [felicityClock(2, 0), felicityClock(6, 20)]) {
      const s = fireState(t, felicity);
      expect(Math.min(...s.decks)).toBeCloseTo(1, 6);
      expect(s.flames).toBeCloseTo(1, 6);
    }
  });

  it("dies down on Day 7, stays hot without flames, and is out on the tow", () => {
    const evening = fireState(felicityClock(7, 18), felicity);
    expect(evening.flames).toBe(0);
    expect(Math.max(...evening.decks)).toBeGreaterThan(0.2);
    expect(hottest(felicityClock(9, 12))).toBeGreaterThan(0.2);
    expect(hottest(felicityClock(10, 6))).toBe(0);
    expect(hottest(felicityClock(14, 9))).toBe(0);
  });

  it("stays within 0 to 1", () => {
    for (let t = -HOUR; t < felicityClock(14, 12); t += HOUR) {
      const s = fireState(t, felicity);
      for (const v of [...s.decks, ...s.burnt, s.flames]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe("her cars toasted (her R8)", () => {
  it("adds up to the cars aboard", () => {
    expect(CAR_MAKES.reduce((n, m) => n + CARS_ABOARD[m], 0)).toBe(CARS_TOTAL);
  });

  it("counts up from none, never back, to every car", () => {
    expect(carsToasted(0, felicity).total).toBe(0);
    expect(carsToasted(6 * HOUR, felicity).total).toBeGreaterThan(0);
    let before = carsToasted(0, felicity);
    for (let t = 0; t <= felicityClock(14, 12); t += HOUR / 2) {
      const now = carsToasted(t, felicity);
      for (const m of CAR_MAKES)
        expect(now.byMake[m]).toBeGreaterThanOrEqual(before.byMake[m]);
      expect(now.dollars).toBeGreaterThanOrEqual(before.dollars);
      before = now;
    }
  });

  it("climbs for days and has them all by the evening the flames go out", () => {
    const share = (d: number) =>
      carsToasted(felicityClock(d, 0), felicity).total / CARS_TOTAL;
    expect(share(2)).toBeGreaterThan(0.1);
    expect(share(3)).toBeLessThan(0.75);
    expect(share(6)).toBeLessThan(1);
    const clock = felicityClock(7, 18);
    expect(Math.min(...fireState(clock, felicity).burnt)).toBe(1);
    expect(carsToasted(clock, felicity)).toEqual({
      byMake: CARS_ABOARD,
      total: CARS_TOTAL,
      dollars: CARS_VALUE_USD,
    });
  });

  it("sounds the alarms only for her own cars, while some still have a voice", () => {
    expect(alarmLevel(0, felicity)).toBe(0);
    expect(alarmLevel(felicityClock(2, 0), felicity)).toBeGreaterThan(0.8);
    expect(alarmLevel(felicityClock(8, 0), felicity)).toBe(0);
    const t = felicityClock(2, 0);
    expect(alarmLevel(t, specFor("titanic", "felicity"))).toBe(0);
    expect(alarmLevel(t, fireNeverStartsSpec(felicity))).toBe(0);
  });

  it("has no fire and no toast when the fire never starts", () => {
    const calm = fireNeverStartsSpec(felicity);
    const t = felicityClock(5, 0);
    expect(fireState(t, calm).flames).toBe(0);
    expect(Math.max(...fireState(t, calm).decks)).toBe(0);
    expect(carsToasted(t, calm).total).toBe(0);
    expect(carsToasted(t, calm).dollars).toBe(0);
    expect(countsCars(calm)).toBe(false);
  });

  it("counts only her cars, in her own story", () => {
    expect(countsCars(felicity)).toBe(true);
    expect(countsCars(specFor("titanic", "felicity"))).toBe(false);
    expect(countsCars(specFor("felicity", "titanic"))).toBe(false);
    // The fire itself burns in any ship in her story (R12).
    expect(
      fireState(felicityClock(3, 0), specFor("titanic", "felicity")).flames
    ).toBeGreaterThan(0.9);
  });
});
