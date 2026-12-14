/**
 * Pacing (design section 4): a whole faction tree is about a season of
 * ranked play (6 weeks at 8 to 10 battles a day, 350 to 450 battles),
 * most of its value is Clearance (0.19.0), and the Workshop takes one or
 * two battles. Sums the prices and plays a steady 55% player.
 */

import { FACTION_IDS } from "../../battle/factions";
import { mulberry32 } from "../../battle/rng";
import { applyResult, newRanked } from "../../ranked/ranks";
import {
  CLEARANCE_IDS,
  ARSENAL_COSTS,
  WORKSHOP_COST,
  clearanceCost,
  coloursOf,
} from "../catalog";
import { SCRAP_RULES, paid, scrapFor } from "../scrap";

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

function coloursCost(faction: (typeof FACTION_IDS)[number]): number {
  return sum(coloursOf(faction).map((c) => c.cost));
}

const CLEARANCE = sum(CLEARANCE_IDS.map(clearanceCost));
const ARSENAL = sum(ARSENAL_COSTS);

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
  it("one win, or a loss and a win, buys the Workshop", () => {
    expect(SCRAP_RULES.win).toBeGreaterThanOrEqual(WORKSHOP_COST);
    expect(SCRAP_RULES.loss + SCRAP_RULES.win).toBeGreaterThanOrEqual(
      WORKSHOP_COST
    );
  });

  it("each faction's Colours come to about 300 Scrap", () => {
    for (const f of FACTION_IDS) {
      expect(coloursCost(f)).toBeGreaterThanOrEqual(270);
      expect(coloursCost(f)).toBeLessThanOrEqual(330);
    }
  });

  it("a whole tree is about 950 Scrap, most of it Clearance and Arsenal", () => {
    const tree = WORKSHOP_COST + coloursCost("brass") + CLEARANCE + ARSENAL;
    expect(tree).toBeGreaterThanOrEqual(900);
    expect(tree).toBeLessThanOrEqual(1000);
    expect(CLEARANCE + ARSENAL).toBeGreaterThan(tree / 2);
  });

  it("a 55% player finishes a tree in about a season", () => {
    const tree = WORKSHOP_COST + coloursCost("brass") + CLEARANCE + ARSENAL;
    const curve = scrapCurve(0.55, 700);
    const season = battlesTo(curve, tree);
    expect(season).toBeGreaterThanOrEqual(330);
    expect(season).toBeLessThanOrEqual(480);
    // The Colours alone come well before that: they are not the long tail.
    expect(battlesTo(curve, WORKSHOP_COST + coloursCost("brass"))).toBeLessThan(
      season / 2
    );
  });
});
