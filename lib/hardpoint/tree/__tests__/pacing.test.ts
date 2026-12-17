/**
 * Pacing: how many ranked battles a faction's special cards take (one
 * wallet, nothing else that matters to buy since 0.61.0). Sums the prices
 * and plays a steady 55% player.
 */

import { FACTION_IDS } from "../../battle/factions";
import { mulberry32 } from "../../battle/rng";
import { applyResult, newRanked } from "../../ranked/ranks";
import { ARSENAL_COSTS, coloursOf } from "../catalog";
import { paid, scrapFor } from "../scrap";

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

function coloursCost(faction: (typeof FACTION_IDS)[number]): number {
  return sum(coloursOf(faction).map((c) => c.cost));
}

/**
 * Scrap after each ranked battle for a player who wins `rate` of them
 * (seeded, so streaks come and go), the bonus once per new best rank.
 */
function scrapCurve(rate: number, battles: number): number[] {
  const random = mulberry32(17);
  let ladder = newRanked();
  let scrap = 0;
  const out: number[] = [];
  for (let i = 0; i < battles; i += 1) {
    const isWin = random() < rate;
    const result = applyResult(ladder, isWin);
    const isNewBest = result.after.rank > ladder.bestRank;
    scrap += paid(scrapFor(isWin, isNewBest ? result.after.rank : null));
    ladder = result.after;
    out.push(scrap);
  }
  return out;
}

/** The battle (1-based) by which `curve` reaches `goal`, or Infinity. */
function battlesTo(curve: readonly number[], goal: number): number {
  const i = curve.findIndex((s) => s >= goal);
  return i < 0 ? Infinity : i + 1;
}

describe("Scrap pacing", () => {
  it("each faction's looks come to about 300 Scrap", () => {
    for (const f of FACTION_IDS) {
      expect(coloursCost(f)).toBeGreaterThanOrEqual(270);
      expect(coloursCost(f)).toBeLessThanOrEqual(330);
    }
  });

  it("a 55% player buys both of a faction's special cards in weeks, not a season", () => {
    const curve = scrapCurve(0.55, 700);
    const first = battlesTo(curve, ARSENAL_COSTS[0]);
    const both = battlesTo(curve, sum(ARSENAL_COSTS));
    expect(first).toBeGreaterThanOrEqual(12);
    expect(first).toBeLessThanOrEqual(35);
    expect(both).toBeGreaterThan(first * 2);
    expect(both).toBeLessThanOrEqual(110);
  });
});
