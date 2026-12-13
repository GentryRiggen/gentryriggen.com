import { specsOf } from "../cards";
import { newBattle } from "../engine";
import { aiBot, playGame, randomBot } from "../testing/bots";

const GAMES = 500;

/** A deck with the 0.6.0 mechs (Stalker, Spotter, Drone Bay) mixed in. */
const MIXED = specsOf([
  "scout",
  "scout",
  "decoy",
  "stalker",
  "spotter",
  "brawler",
  "brawler",
  "lancer",
  "stalker",
  "dronebay",
  "spotter",
  "artillery",
]);

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

describe("Hardpoint bot-vs-bot sim", () => {
  it("AI vs AI: games end, and going first is no big edge", () => {
    const rounds: number[] = [];
    let firstWins = 0;
    for (let seed = 1; seed <= GAMES; seed += 1) {
      const result = playGame(newBattle(seed), {
        player: aiBot,
        enemy: aiBot,
      });
      expect(result.winner).not.toBeNull();
      expect(result.rounds).toBeLessThanOrEqual(30);
      rounds.push(result.rounds);
      if (result.winner === "player") firstWins += 1;
    }
    const rate = firstWins / GAMES;
    console.log(
      `AI vs AI: first player wins ${(rate * 100).toFixed(1)}%, median ${median(rounds)} rounds, max ${Math.max(...rounds)}`
    );
    expect(rate).toBeGreaterThanOrEqual(0.4);
    expect(rate).toBeLessThanOrEqual(0.6);
  });

  it("AI beats a random-move bot at least 95% of the time", () => {
    const rounds: number[] = [];
    let aiWins = 0;
    for (let seed = 1; seed <= GAMES; seed += 1) {
      // Alternate who goes first.
      const aiSide = seed % 2 === 0 ? "player" : "enemy";
      const random = randomBot(seed * 7919);
      const result = playGame(newBattle(seed), {
        player: aiSide === "player" ? aiBot : random,
        enemy: aiSide === "enemy" ? aiBot : random,
      });
      expect(result.winner).not.toBeNull();
      expect(result.rounds).toBeLessThanOrEqual(30);
      rounds.push(result.rounds);
      if (result.winner === aiSide) aiWins += 1;
    }
    const rate = aiWins / GAMES;
    console.log(
      `AI vs random: AI wins ${(rate * 100).toFixed(1)}%, median ${median(rounds)} rounds`
    );
    expect(rate).toBeGreaterThanOrEqual(0.95);
  });

  it("AI vs AI with the new mechs: still near even, and games end", () => {
    let firstWins = 0;
    const rounds: number[] = [];
    for (let seed = 1; seed <= GAMES; seed += 1) {
      const result = playGame(
        newBattle(seed, { decks: { player: MIXED, enemy: MIXED } }),
        { player: aiBot, enemy: aiBot }
      );
      expect(result.winner).not.toBeNull();
      rounds.push(result.rounds);
      if (result.winner === "player") firstWins += 1;
    }
    const rate = firstWins / GAMES;
    console.log(
      `AI vs AI, new mechs: first player wins ${(rate * 100).toFixed(1)}%, median ${median(rounds)} rounds`
    );
    expect(rate).toBeGreaterThanOrEqual(0.4);
    expect(rate).toBeLessThanOrEqual(0.6);
  });

  it("the new-mech deck against the starter deck, each side half the time", () => {
    let mixedWins = 0;
    for (let seed = 1; seed <= GAMES; seed += 1) {
      const mixedSide = seed % 2 === 0 ? "player" : "enemy";
      const decks =
        mixedSide === "player" ? { player: MIXED } : { enemy: MIXED };
      const result = playGame(newBattle(seed, { decks }), {
        player: aiBot,
        enemy: aiBot,
      });
      if (result.winner === mixedSide) mixedWins += 1;
    }
    console.log(
      `New-mech deck vs starter: ${((mixedWins / GAMES) * 100).toFixed(1)}%`
    );
    // The AI plays the new mechs below the starter's (it values the
    // information they win poorly), but a broken unit would sink this.
    expect(mixedWins / GAMES).toBeGreaterThanOrEqual(0.2);
  });
});
