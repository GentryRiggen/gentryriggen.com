/**
 * The doctrine matrix (sims lane, jest.sims.js): every preset deck and
 * every commander's deck plays every other, AI against AI, from both
 * seats. Presets should be fair to each other; the commanders should be
 * ordered by how hard they are, Brix easiest and Kessra hardest.
 */

import { newBattle } from "../../battle/engine";
import { aiBot, playGame } from "../../battle/testing/bots";
import type { CardId } from "../../battle/types";
import { COMMANDERS } from "../../commander/commanders";
import { PRESET_DECKS } from "../presets";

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

  beforeAll(() => {
    for (const a of PRESETS) {
      for (const b of PRESETS) {
        if (a !== b) presetVsPreset.set(`${a.name}|${b.name}`, winRate(a, b));
      }
      for (const foe of FOES) {
        presetVsFoe.set(`${a.name}|${foe.name}`, winRate(a, foe));
      }
    }
    const header = `${"".padEnd(10)}${[...PRESETS, ...FOES].map((e) => e.name.slice(0, 7).padStart(8)).join("")}`;
    const rows = PRESETS.map(
      (a) =>
        `${a.name.padEnd(10)}${[...PRESETS, ...FOES]
          .map((b) =>
            (a === b
              ? "  -  "
              : pct(
                  presetVsPreset.get(`${a.name}|${b.name}`) ??
                    presetVsFoe.get(`${a.name}|${b.name}`) ??
                    0
                )
            ).padStart(8)
          )
          .join("")}`
    );
    console.log(
      `Preset (row) win rate vs each deck, AI vs AI, ${GAMES} games each:\n${header}\n${rows.join("\n")}`
    );
  });

  it("every preset wins 35–65% against every other preset", () => {
    for (const [pair, rate] of presetVsPreset) {
      expect([pair, rate >= 0.35 && rate <= 0.65]).toEqual([pair, true]);
    }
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
    // Easiest to hardest, allowing a little noise between neighbours.
    for (let i = 1; i < averages.length; i += 1) {
      expect(averages[i]).toBeLessThanOrEqual(averages[i - 1] + 0.03);
    }
  });
});
