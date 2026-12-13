import { newBattle } from "../engine";
import { aiBot, playGame, randomBot } from "../testing/bots";

const GAMES = 500;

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
    expect(rate).toBeGreaterThanOrEqual(0.35);
    expect(rate).toBeLessThanOrEqual(0.65);
  });

  it("AI beats a random-move bot at least 80% of the time", () => {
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
    expect(rate).toBeGreaterThanOrEqual(0.8);
  });
});
