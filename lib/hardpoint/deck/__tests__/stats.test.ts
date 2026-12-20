import { costOf, isOrder } from "../../battle/cards";
import { FACTION_IDS } from "../../battle/factions";
import type { CardId } from "../../battle/types";
import { STARTER_BY_FACTION } from "../presets";
import { CURVE_COSTS } from "../rules";
import { deckGroups, deckStats } from "../stats";

describe("deckStats", () => {
  it("counts an empty deck as nothing", () => {
    expect(deckStats([])).toEqual({
      size: 0,
      mechs: 0,
      orders: 0,
      averageCost: 0,
      curve: CURVE_COSTS.map(() => 0),
      special: 0,
      combo: 0,
    });
  });

  it("counts copies, mechs and orders, special and combo cards", () => {
    const cards: CardId[] = [
      "militia",
      "militia",
      "brawler",
      "scan",
      "cathedral",
      "scavenger",
    ];
    const stats = deckStats(cards);
    expect(stats.size).toBe(6);
    expect(stats.orders).toBe(1);
    expect(stats.mechs).toBe(5);
    expect(stats.special).toBe(1);
    expect(stats.combo).toBe(1);
    const total = cards.reduce((sum, id) => sum + costOf(id), 0);
    expect(stats.averageCost).toBe(Math.round((total / 6) * 10) / 10);
    expect(stats.curve.reduce((a, b) => a + b, 0)).toBe(6);
  });

  it("rounds the average cost to one place", () => {
    // 1 + 1 + 0 = 2 over 3 cards: 0.666... is 0.7.
    expect(deckStats(["militia", "militia", "scan"]).averageCost).toBe(0.7);
  });

  it.each(FACTION_IDS)("adds up for the %s starter", (faction) => {
    const { cards } = STARTER_BY_FACTION[faction];
    const stats = deckStats(cards);
    expect(stats.size).toBe(cards.length);
    expect(stats.mechs + stats.orders).toBe(cards.length);
    expect(stats.special).toBeLessThanOrEqual(cards.length);
    expect(stats.curve.reduce((a, b) => a + b, 0)).toBe(cards.length);
  });
});

describe("deckGroups", () => {
  it("lists each card once with its copies, cheapest first", () => {
    const { mechs, orders } = deckGroups([
      "brawler",
      "scan",
      "militia",
      "brawler",
      "militia",
    ]);
    expect(mechs).toEqual([
      { id: "militia", copies: 2 },
      { id: "brawler", copies: 2 },
    ]);
    expect(orders).toEqual([{ id: "scan", copies: 1 }]);
  });

  it("keeps every copy of a starter", () => {
    for (const faction of FACTION_IDS) {
      const { cards } = STARTER_BY_FACTION[faction];
      const { mechs, orders } = deckGroups(cards);
      const lines = [...mechs, ...orders];
      expect(lines.reduce((n, l) => n + l.copies, 0)).toBe(cards.length);
      expect(mechs.every((l) => !isOrder(l.id))).toBe(true);
      const costs = mechs.map((l) => costOf(l.id));
      expect(costs).toEqual([...costs].sort((a, b) => a - b));
    }
  });
});
