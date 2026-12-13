import { STARTER_DECK, specsOf } from "../cards";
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

/** The 0.8.0 starter deck: twelve mechs, no orders. */
const NO_ORDERS = specsOf([
  "scout",
  "scout",
  "scout",
  "decoy",
  "decoy",
  "brawler",
  "brawler",
  "brawler",
  "lancer",
  "lancer",
  "artillery",
  "artillery",
]);

/**
 * The same deck with every order (0.9.0) in place of five mechs: both
 * Decoys, a Scout, a Brawler and a Lancer.
 */
const WITH_ORDERS = specsOf([
  "scout",
  "scout",
  "scan",
  "overcharge",
  "emp",
  "brawler",
  "brawler",
  "fieldRepair",
  "lancer",
  "barrage",
  "artillery",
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

  it("a deck with Legs against the starter deck: the AI uses its moves", () => {
    // The starter deck, half of it with Legs.
    const legs = specsOf(STARTER_DECK).map((c, i) =>
      i % 2 === 0 ? { ...c, legs: 1 } : c
    );
    let legsWins = 0;
    for (let seed = 1; seed <= GAMES; seed += 1) {
      const side = seed % 2 === 0 ? "player" : "enemy";
      const decks = side === "player" ? { player: legs } : { enemy: legs };
      const result = playGame(newBattle(seed, { decks }), {
        player: aiBot,
        enemy: aiBot,
      });
      if (result.winner === side) legsWins += 1;
    }
    console.log(
      `Legs deck vs starter: ${((legsWins / GAMES) * 100).toFixed(1)}%`
    );
    // An upgrade should help, not swing it.
    expect(legsWins / GAMES).toBeGreaterThanOrEqual(0.5);
    expect(legsWins / GAMES).toBeLessThanOrEqual(0.75);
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
    // About 31% in 0.6.0; the 0.7.0 Spotter (2 attack) and Drone Bay (4
    // hull) bring it near even (45%); 39% since the 0.9.0 starter swapped a
    // Decoy for a Scan.
    expect(mixedWins / GAMES).toBeGreaterThanOrEqual(0.35);
    expect(mixedWins / GAMES).toBeLessThanOrEqual(0.65);
  });

  it("a deck with orders against the same deck without, each side half the time", () => {
    let ordersWins = 0;
    const played = new Map<string, number>();
    for (let seed = 1; seed <= GAMES; seed += 1) {
      const side = seed % 2 === 0 ? "player" : "enemy";
      const decks =
        side === "player"
          ? { player: WITH_ORDERS, enemy: NO_ORDERS }
          : { player: NO_ORDERS, enemy: WITH_ORDERS };
      const result = playGame(newBattle(seed, { decks }), {
        player: aiBot,
        enemy: aiBot,
      });
      if (result.winner === side) ordersWins += 1;
      for (const card of result.state.sides[side].discard) {
        played.set(card.unit, (played.get(card.unit) ?? 0) + 1);
      }
    }
    const rate = ordersWins / GAMES;
    const perGame = [...played]
      .map(([id, n]) => `${id} ${(n / GAMES).toFixed(2)}`)
      .join(", ");
    console.log(
      `Orders deck vs no orders: ${(rate * 100).toFixed(1)}% (played per game: ${perGame})`
    );
    // Orders should earn their place, not swing a battle.
    expect(rate).toBeGreaterThanOrEqual(0.4);
    expect(rate).toBeLessThanOrEqual(0.6);
    // The AI plays every order now and then.
    expect(played.size).toBe(5);
  });
});
