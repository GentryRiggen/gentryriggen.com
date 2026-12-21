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
    // Nothing ends a battle but a Walker (0.47.0: an empty deck is the used
    // cards again), so a few drag on between two bots behind two walls.
    expect(median(rounds)).toBeLessThanOrEqual(12);
    const long = rounds.filter((r) => r > 45).length;
    expect(long / games).toBeLessThanOrEqual(0.02);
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
      // The Arsenal (0.22.0).
      "cathedral",
      "wrecker",
      "wraith",
      "hunterKiller",
      "holdTheLine",
      "allIn",
      "blackout",
      "orbitalLance",
      // The combo orders (0.38.0, 0.39.0).
      "getaway",
      "rangingShot",
      "rerun",
      "rigged",
      "tripwire",
      "turncoat",
      // The field kit (0.91.0).
      "bastion",
      "berserker",
      "hotrod",
      "ambusher",
      "cutthroat",
      "marksman",
      "relay",
      "medic",
      "entrench",
      "counterfire",
      "nitro",
      "smoke",
      "reload",
      "resupply",
    ];
    const played = new Map<string, number>();
    let steps = 0;
    for (let seed = 1; seed <= GAMES; seed += 1) {
      let state = mirror(seed, deck);
      while (!state.winner && state.round <= 60) {
        const action = aiBot(state);
        if (action.type === "move") steps += 1;
        const result = apply(state, action);
        for (const e of result.events) {
          if (e.type !== "order") continue;
          const { unit } = e.card;
          played.set(unit, (played.get(unit) ?? 0) + 1);
        }
        state = result.state;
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
