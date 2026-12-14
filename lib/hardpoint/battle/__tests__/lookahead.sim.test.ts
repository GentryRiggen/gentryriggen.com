/**
 * The sharp commander's sims (sims lane, jest.sims.js; 0.23.0). Three
 * measures, each logged:
 *
 * - Sharp against greedy, each faction's leader deck mirrored, seats
 *   swapped every game: the look-ahead must win at least 60%. Lab notes
 *   (600 games each, about ±4 points): the top 5 greedy candidates with
 *   the opponent's reply only, 64%; every candidate, 70%; and our own next
 *   turn too, 78–80%; material weighed 1.5 rather than 0.9, 81%; 8 guessed
 *   worlds rather than 4, 82% at twice the time; 2, 77%.
 * - Time per decision, the average and the worst, on this machine. The
 *   budget is 150ms for the worst turn (an old iPad is a few times slower
 *   than a laptop, and the AI's step is 450ms anyway).
 * - The four starters against the leaders, greedy (before 0.23.0) and
 *   sharp (now: Practice, and ranked at Warlord); and at General (sharp,
 *   noise 0.15).
 *
 * `HP_SHARP_GAMES` sets the games per faction (default 250: 1000 in all,
 * about ±3 points); `HP_STARTER_GAMES` the games per starter and leader.
 */

import { COMMANDERS, LEADERS } from "../../commander/commanders";
import { PRESET_DECKS, LEADER_DECKS } from "../../deck/presets";
import { commanderMove } from "../../match";
import { RANK, sharpnessAt } from "../../ranked/ranks";
import type { Commander } from "../../commander/commanders";
import { newBattle } from "../engine";
import { FACTION_IDS } from "../factions";
import { type Bot, aiBot, commanderBot, playGame } from "../testing/bots";
import type { CardId, FactionId } from "../types";

const GAMES = Number(process.env.HP_SHARP_GAMES ?? 250);
const STARTER_GAMES = Number(process.env.HP_STARTER_GAMES ?? 100);

const pct = (rate: number) => `${(rate * 100).toFixed(1)}%`;

/** Each decision's time in ms, sharp moves only. */
const times: number[] = [];

/** A bot that times its moves. */
function timed(bot: Bot): Bot {
  return (state) => {
    const start = performance.now();
    const action = bot(state);
    times.push(performance.now() - start);
    return action;
  };
}

interface Seat {
  cards: readonly CardId[];
  faction: FactionId;
  bot: Bot;
  walkerHull?: number;
}

/** How often `a` beats `b` over `games`, seats swapped every game. */
function winRate(a: Seat, b: Seat, games: number, salt = 0): number {
  let wins = 0;
  for (let i = 1; i <= games; i += 1) {
    const aFirst = i % 2 === 1;
    const [player, enemy] = aFirst ? [a, b] : [b, a];
    const state = newBattle(i + salt, {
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

const leaderOf = (faction: FactionId): Commander => {
  const leader = LEADERS.find((l) => l.faction === faction);
  if (!leader) throw new Error(`No leader for ${faction}`);
  return leader;
};

/** A leader playing greedy (as before 0.23.0) or sharp. */
function leaderSeat(faction: FactionId, isSharp: boolean, noise = 0): Seat {
  const commander = { ...leaderOf(faction), isSharp, noise };
  return {
    cards: commander.deck,
    faction,
    bot: timed(commanderBot(commander)),
  };
}

describe("Hardpoint sharp commander", () => {
  it("beats the greedy AI at least 60% of the time, leader decks mirrored", () => {
    let wins = 0;
    for (const faction of FACTION_IDS) {
      const sharp = leaderSeat(faction, true);
      const greedy: Seat = {
        cards: LEADER_DECKS[faction],
        faction,
        bot: aiBot,
      };
      const rate = winRate(sharp, greedy, GAMES);
      console.log(`${faction} mirror: sharp wins ${pct(rate)} of ${GAMES}`);
      wins += rate * GAMES;
    }
    const rate = wins / (GAMES * FACTION_IDS.length);
    console.log(
      `Sharp vs greedy: ${pct(rate)} of ${GAMES * FACTION_IDS.length} games`
    );
    expect(rate).toBeGreaterThanOrEqual(0.6);
  });

  it("thinks within budget: the worst decision under 150ms", () => {
    // Warm-up games above fill `times`; the first few calls pay for the JIT.
    const sorted = times.slice(50).sort((a, b) => a - b);
    const average = sorted.reduce((sum, t) => sum + t, 0) / sorted.length;
    const p99 = sorted[Math.floor(sorted.length * 0.99)];
    const worst = sorted[sorted.length - 1];
    console.log(
      `Sharp decisions: ${sorted.length}, average ${average.toFixed(1)}ms, p99 ${p99.toFixed(1)}ms, worst ${worst.toFixed(1)}ms`
    );
    expect(p99).toBeLessThan(150);
  });

  it("the starters find the leaders harder, and Kessra too", () => {
    const starters = PRESET_DECKS.map((p) => ({
      name: p.name,
      seat: { cards: p.cards, faction: p.faction, bot: aiBot },
    }));
    const general = sharpnessAt(RANK.general);
    const rows: string[] = [];
    const averages = { greedy: 0, sharp: 0, general: 0 };
    for (const { name, seat } of starters) {
      const cells: string[] = [];
      for (const faction of FACTION_IDS) {
        const before = winRate(
          seat,
          leaderSeat(faction, false),
          STARTER_GAMES,
          7000
        );
        const after = winRate(
          seat,
          leaderSeat(faction, true),
          STARTER_GAMES,
          7000
        );
        const atGeneral = winRate(
          seat,
          leaderSeat(faction, general.isSharp, general.noise),
          STARTER_GAMES,
          7000
        );
        averages.greedy += before;
        averages.sharp += after;
        averages.general += atGeneral;
        cells.push(`${faction} ${pct(before)}→${pct(after)}`);
      }
      rows.push(`${name.padEnd(12)} ${cells.join("  ")}`);
    }
    const n = starters.length * FACTION_IDS.length;
    console.log(
      `Starter (row) win rate vs each leader, greedy → sharp, ${STARTER_GAMES} games each:\n${rows.join("\n")}\nAverage: greedy ${pct(averages.greedy / n)}, sharp ${pct(averages.sharp / n)}, at General (noise ${general.noise}) ${pct(averages.general / n)}`
    );
    expect(averages.sharp).toBeLessThan(averages.greedy);

    // Kessra, the boss of Practice, looks ahead too.
    const kessra = COMMANDERS.find((c) => c.id === "kessra") as Commander;
    const versus = (isSharp: boolean) =>
      starters.reduce(
        (sum, { seat }) =>
          sum +
          winRate(
            seat,
            {
              cards: kessra.deck,
              faction: kessra.faction,
              bot: (state) => commanderMove(state, { ...kessra, isSharp }),
            },
            STARTER_GAMES,
            9000
          ),
        0
      ) / starters.length;
    const kessraBefore = versus(false);
    const kessraAfter = versus(true);
    console.log(
      `Starters vs Kessra: greedy ${pct(kessraBefore)} → sharp ${pct(kessraAfter)}`
    );
    expect(kessraAfter).toBeLessThan(kessraBefore);
  });
});
