import { PRESET_DECKS } from "../../deck/presets";
import { ORDER_IDS } from "../cards";
import { apply, newBattle } from "../engine";
import { aiBot, playGame, randomBot } from "../testing/bots";
import type { BattleState, CardId } from "../types";

/** Games per preset in the mirror and random sims. */
const GAMES = 200;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/** Both sides with the same deck. */
function mirror(seed: number, deck: readonly CardId[]): BattleState {
  return newBattle(seed, { decks: { player: deck, enemy: deck } });
}

describe("Hardpoint bot-vs-bot sim", () => {
  it("AI vs AI with each preset: games end, and going first is no big edge", () => {
    const rounds: number[] = [];
    let firstWins = 0;
    let games = 0;
    for (const preset of PRESET_DECKS) {
      let presetFirst = 0;
      for (let seed = 1; seed <= GAMES; seed += 1) {
        const result = playGame(mirror(seed, preset.cards), {
          player: aiBot,
          enemy: aiBot,
        });
        expect(result.winner).not.toBeNull();
        expect(result.rounds).toBeLessThanOrEqual(30);
        rounds.push(result.rounds);
        if (result.winner === "player") presetFirst += 1;
      }
      console.log(
        `AI vs AI, ${preset.name} mirror: first player wins ${((presetFirst / GAMES) * 100).toFixed(1)}%`
      );
      firstWins += presetFirst;
      games += GAMES;
    }
    const rate = firstWins / games;
    console.log(
      `AI vs AI: first player wins ${(rate * 100).toFixed(1)}%, median ${median(rounds)} rounds, max ${Math.max(...rounds)}`
    );
    expect(rate).toBeGreaterThanOrEqual(0.4);
    expect(rate).toBeLessThanOrEqual(0.6);
  });

  it("AI beats a random-move bot at least 95% of the time", () => {
    const rounds: number[] = [];
    let aiWins = 0;
    let games = 0;
    for (const preset of PRESET_DECKS) {
      for (let seed = 1; seed <= GAMES; seed += 1) {
        // Alternate who goes first.
        const aiSide = seed % 2 === 0 ? "player" : "enemy";
        const random = randomBot(seed * 7919);
        const result = playGame(mirror(seed, preset.cards), {
          player: aiSide === "player" ? aiBot : random,
          enemy: aiSide === "enemy" ? aiBot : random,
        });
        expect(result.winner).not.toBeNull();
        expect(result.rounds).toBeLessThanOrEqual(30);
        rounds.push(result.rounds);
        if (result.winner === aiSide) aiWins += 1;
        games += 1;
      }
    }
    const rate = aiWins / games;
    console.log(
      `AI vs random: AI wins ${(rate * 100).toFixed(1)}%, median ${median(rounds)} rounds`
    );
    expect(rate).toBeGreaterThanOrEqual(0.95);
  });

  it("the AI plays every order and steps its Striders", () => {
    // Every order, the Strider and every newer mech, in one (not
    // deck-legal) list.
    const deck: CardId[] = [
      "scout",
      "strider",
      "strider",
      "scan",
      "overcharge",
      "emp",
      "flare",
      "brawler",
      "fieldRepair",
      "lancer",
      "barrage",
      "artillery",
      "spotter",
      "stalker",
      "militia",
      "bulwark",
      "mortar",
      "shade",
      "picket",
      // The Arsenal (0.20.0).
      "cathedral",
      "wrecker",
      "wraith",
      "hunterKiller",
      "holdTheLine",
      "allIn",
      "blackout",
      "orbitalLance",
    ];
    const played = new Map<string, number>();
    let steps = 0;
    for (let seed = 1; seed <= GAMES; seed += 1) {
      let state = mirror(seed, deck);
      while (!state.winner && state.round <= 60) {
        const action = aiBot(state);
        if (action.type === "move") steps += 1;
        state = apply(state, action).state;
      }
      for (const card of [
        ...state.sides.player.discard,
        ...state.sides.enemy.discard,
      ]) {
        played.set(card.unit, (played.get(card.unit) ?? 0) + 1);
      }
    }
    const perGame = [...played]
      .map(([id, n]) => `${id} ${(n / GAMES).toFixed(2)}`)
      .join(", ");
    console.log(
      `Orders played per game: ${perGame}; Strider steps per game ${(steps / GAMES).toFixed(2)}`
    );
    expect([...played.keys()].sort()).toEqual([...ORDER_IDS].sort());
    expect(steps).toBeGreaterThan(0);
  });
});
