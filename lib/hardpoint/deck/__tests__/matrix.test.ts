/**
 * The doctrine matrix (sims lane, jest.sims.js): every preset deck, a
 * Shadow-heavy deck and every commander's deck play every other, AI
 * against AI, from both seats. Presets should be fair to each other, a
 * deck leaning on Shadow should hold its own, and the commanders should be
 * ordered by how hard they are, Brix easiest and Kessra hardest (the
 * ranked ladder matches them to ranks in that order).
 */

import { newBattle } from "../../battle/engine";
import { aiBot, playGame } from "../../battle/testing/bots";
import type { CardId } from "../../battle/types";
import { COMMANDERS } from "../../commander/commanders";
import { PRESET_DECKS, copies } from "../presets";

/** Games per pairing, split evenly between the two seats. */
const GAMES = Number(process.env.HP_MATRIX_GAMES ?? 200);

interface Entrant {
  name: string;
  cards: readonly CardId[];
}

const PRESETS: Entrant[] = PRESET_DECKS.map((p) => ({
  name: p.name,
  cards: p.cards,
}));
/**
 * As much Shadow as a deck holds (every Shadow card twice), Assault to
 * finish: the deck that showed Shadow weakest before 0.13.0.
 */
const SHADE: Entrant = {
  name: "Shade",
  cards: [
    ...copies(2, "stalker"),
    ...copies(2, "emp"),
    ...copies(2, "scan"),
    ...copies(2, "decoy"),
    ...copies(2, "brawler"),
    ...copies(1, "fieldRepair"),
    ...copies(2, "lancer"),
    ...copies(2, "strider"),
  ],
};
const ROWS: Entrant[] = [...PRESETS, SHADE];
const FOES: Entrant[] = COMMANDERS.map((c) => ({
  name: c.name.split(" ").pop() ?? c.name,
  cards: c.deck,
}));

/** How often `a` beats `b`, over `GAMES` games with seats swapped halfway. */
function winRate(a: Entrant, b: Entrant): number {
  let wins = 0;
  for (let seed = 1; seed <= GAMES; seed += 1) {
    const aFirst = seed % 2 === 1;
    const state = newBattle(seed, {
      decks: aFirst
        ? { player: a.cards, enemy: b.cards }
        : { player: b.cards, enemy: a.cards },
    });
    const { winner } = playGame(state, { player: aiBot, enemy: aiBot });
    if (winner === (aFirst ? "player" : "enemy")) wins += 1;
  }
  return wins / GAMES;
}

const pct = (rate: number) => `${(rate * 100).toFixed(0)}%`.padStart(5);

describe("Hardpoint doctrine matrix", () => {
  const presetVsPreset = new Map<string, number>();
  const presetVsFoe = new Map<string, number>();
  const shadeVsPreset = new Map<string, number>();

  beforeAll(() => {
    for (const a of ROWS) {
      for (const b of ROWS) {
        if (a === b) continue;
        const rate = winRate(a, b);
        if (a === SHADE) shadeVsPreset.set(b.name, rate);
        else if (b !== SHADE) presetVsPreset.set(`${a.name}|${b.name}`, rate);
      }
      if (a === SHADE) continue;
      for (const foe of FOES) {
        presetVsFoe.set(`${a.name}|${foe.name}`, winRate(a, foe));
      }
    }
    const cols = [...ROWS, ...FOES];
    const rateOf = (a: Entrant, b: Entrant) =>
      a === SHADE
        ? shadeVsPreset.get(b.name)
        : b === SHADE
          ? 1 - (shadeVsPreset.get(a.name) ?? 0)
          : (presetVsPreset.get(`${a.name}|${b.name}`) ??
            presetVsFoe.get(`${a.name}|${b.name}`));
    const header = `${"".padEnd(10)}${cols.map((e) => e.name.slice(0, 7).padStart(8)).join("")}`;
    const rows = ROWS.map(
      (a) =>
        `${a.name.padEnd(10)}${cols
          .map((b) => {
            const rate = a === b ? undefined : rateOf(a, b);
            return (rate === undefined ? "  -  " : pct(rate)).padStart(8);
          })
          .join("")}`
    );
    console.log(
      `Preset (row) win rate vs each deck, AI vs AI, ${GAMES} games each:\n${header}\n${rows.join("\n")}`
    );
  });

  it("every preset wins 40–60% against every other preset", () => {
    for (const [pair, rate] of presetVsPreset) {
      expect([pair, rate >= 0.4 && rate <= 0.6]).toEqual([pair, true]);
    }
  });

  it("a Shadow-heavy deck holds its own (Siege's Spotters still counter it)", () => {
    const rates = [...shadeVsPreset.values()];
    for (const [name, rate] of shadeVsPreset) {
      expect([name, rate >= 0.3 && rate <= 0.6]).toEqual([name, true]);
    }
    const average = rates.reduce((a, b) => a + b, 0) / rates.length;
    expect(average).toBeGreaterThanOrEqual(0.4);
  });

  it("the commanders are ordered: presets beat Brix most and Kessra least", () => {
    const averages = FOES.map(
      (foe) =>
        PRESETS.reduce(
          (sum, p) => sum + (presetVsFoe.get(`${p.name}|${foe.name}`) ?? 0),
          0
        ) / PRESETS.length
    );
    console.log(
      `Presets' average win rate vs each commander: ${FOES.map((f, i) => `${f.name} ${pct(averages[i]).trim()}`).join(", ")}`
    );
    expect(Math.max(...averages)).toBe(averages[0]);
    expect(Math.min(...averages)).toBe(averages[averages.length - 1]);
    // The top of the ladder is hard but beatable.
    expect(averages[averages.length - 1]).toBeGreaterThanOrEqual(0.3);
    expect(averages[averages.length - 1]).toBeLessThanOrEqual(0.4);
    // Easiest to hardest, allowing a little noise between neighbours.
    for (let i = 1; i < averages.length; i += 1) {
      expect(averages[i]).toBeLessThanOrEqual(averages[i - 1] + 0.03);
    }
  });
});
