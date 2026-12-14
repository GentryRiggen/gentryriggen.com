/**
 * The faction matrix (sims lane, jest.sims.js): every faction's starter
 * plays every other, AI against AI, from both seats, and each starter
 * plays every commander of the ladder at their own sharpness.
 *
 * - The counters should go round, Brass > Rattlers > Quiet > Overwatch >
 *   Brass, each winning about 55–60% and never past 62%, with the even
 *   pairings (Brass and the Quiet, the Rattlers and Overwatch) at 45–55%.
 *   0.14.0 holds every pairing to 38–62%; the cycle is still to tune.
 * - The commanders are ordered by how hard they are, Brix easiest and
 *   Kessra hardest (the ranked ladder matches them to ranks in that order).
 */

import { newBattle } from "../../battle/engine";
import {
  type Bot,
  aiBot,
  commanderBot,
  playGame,
} from "../../battle/testing/bots";
import type { CardId, FactionId } from "../../battle/types";
import { COMMANDERS } from "../../commander/commanders";
import { PRESET_DECKS } from "../presets";

/** Games per faction pairing, split evenly between the two seats. */
const GAMES = Number(process.env.HP_MATRIX_GAMES ?? 400);
/** Games per starter against each commander. */
const FOE_GAMES = Number(process.env.HP_FOE_GAMES ?? 200);

interface Entrant {
  name: string;
  faction: FactionId;
  cards: readonly CardId[];
  bot: Bot;
  walkerHull?: number;
}

const STARTERS: Entrant[] = PRESET_DECKS.map((p) => ({
  name: p.name,
  faction: p.faction,
  cards: p.cards,
  bot: aiBot,
}));
const FOES: Entrant[] = COMMANDERS.map((c) => ({
  name: c.name.split(" ").pop() ?? c.name,
  faction: c.faction,
  cards: c.deck,
  bot: commanderBot(c),
  walkerHull: c.walkerHull,
}));

/** How often `a` beats `b`, over `games` games with seats swapped halfway. */
function winRate(a: Entrant, b: Entrant, games: number): number {
  let wins = 0;
  for (let seed = 1; seed <= games; seed += 1) {
    const aFirst = seed % 2 === 1;
    const [player, enemy] = aFirst ? [a, b] : [b, a];
    const state = newBattle(seed, {
      decks: { player: player.cards, enemy: enemy.cards },
      factions: { player: player.faction, enemy: enemy.faction },
      walkerHull: { player: player.walkerHull, enemy: enemy.walkerHull },
    });
    const { winner } = playGame(state, {
      player: player.bot,
      enemy: enemy.bot,
    });
    if (winner === (aFirst ? "player" : "enemy")) wins += 1;
  }
  return wins / games;
}

const pct = (rate: number) => `${(rate * 100).toFixed(0)}%`.padStart(5);

describe("Hardpoint faction matrix", () => {
  /** `a|b` → how often a's starter beats b's. */
  const rates = new Map<string, number>();
  const vsFoe = new Map<string, number>();

  beforeAll(() => {
    STARTERS.forEach((a, i) => {
      for (const b of STARTERS.slice(i + 1)) {
        const rate = winRate(a, b, GAMES);
        rates.set(`${a.faction}|${b.faction}`, rate);
        rates.set(`${b.faction}|${a.faction}`, 1 - rate);
      }
      for (const foe of FOES) {
        vsFoe.set(`${a.faction}|${foe.name}`, winRate(a, foe, FOE_GAMES));
      }
    });
    const cols = [...STARTERS, ...FOES];
    const header = `${"".padEnd(12)}${cols.map((e) => e.name.slice(0, 7).padStart(8)).join("")}`;
    const rows = STARTERS.map(
      (a) =>
        `${a.name.padEnd(12)}${cols
          .map((b) => {
            const rate = FOES.includes(b)
              ? vsFoe.get(`${a.faction}|${b.name}`)
              : rates.get(`${a.faction}|${b.faction}`);
            return (
              a === b || rate === undefined ? "  -  " : pct(rate)
            ).padStart(8);
          })
          .join("")}`
    );
    console.log(
      `Starter (row) win rate, AI vs AI, ${GAMES} games a pairing (${FOE_GAMES} against a commander):\n${header}\n${rows.join("\n")}`
    );
  });

  // The aim is each counter at 55–60% and the even pairings at 45–55%.
  // 0.14.0 ships short of it (each counter at 45–53%: see the changelog
  // notes in lib/hardpoint/battle/cards.ts), so this holds the line that
  // matters on a ladder: no faction pairing is a lost cause.
  it("no pairing is lopsided: every starter wins 38–62% against every other", () => {
    for (const [pair, rate] of rates) {
      expect([pair, rate >= 0.38 && rate <= 0.62]).toEqual([pair, true]);
    }
  });

  it("no faction is far ahead overall", () => {
    for (const s of STARTERS) {
      const others = STARTERS.filter((o) => o !== s);
      const average =
        others.reduce(
          (sum, o) => sum + (rates.get(`${s.faction}|${o.faction}`) ?? 0),
          0
        ) / others.length;
      expect([s.name, average >= 0.42 && average <= 0.58]).toEqual([
        s.name,
        true,
      ]);
    }
  });

  it("the commanders are ordered: starters beat Brix most and Kessra least", () => {
    const averages = FOES.map(
      (foe) =>
        STARTERS.reduce(
          (sum, s) => sum + (vsFoe.get(`${s.faction}|${foe.name}`) ?? 0),
          0
        ) / STARTERS.length
    );
    console.log(
      `Starters' average win rate vs each commander: ${FOES.map((f, i) => `${f.name} ${pct(averages[i]).trim()}`).join(", ")}`
    );
    expect(Math.max(...averages)).toBe(averages[0]);
    expect(Math.min(...averages)).toBe(averages[averages.length - 1]);
    // Easiest to hardest, allowing a little noise between neighbours.
    for (let i = 1; i < averages.length; i += 1) {
      expect(averages[i]).toBeLessThanOrEqual(averages[i - 1] + 0.03);
    }
  });
});
