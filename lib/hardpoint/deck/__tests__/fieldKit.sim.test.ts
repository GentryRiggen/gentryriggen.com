/**
 * The field kit's balance (0.92.0; sims lane, jest.sims.js): each new card
 * swapped into its faction's starter as two copies, and a deck carrying all
 * of its faction's new cards, against every faction's starter, AI against AI
 * from both seats. No one card should make a starter dominant: each deck is
 * held to at most 63% on average (the starters sit near 50%). A low number
 * is logged, not failed: it says as much about the card swapped out, and
 * the plain AI plays a new idea worse than a person does.
 *
 * And what the commanders' memory of shown cards (0.97.0) takes from those
 * kit decks: against the four leaders, greedy and sharp, each battle played
 * by a leader who remembers and by one made to forget (as before 0.97.0).
 * `HP_MEMORY_GAMES` sets the games per pairing (default 40, about 25 minutes).
 */

import {
  FIELD_KIT,
  cardDef,
  costOf,
  isOrder,
  valueOf,
} from "../../battle/cards";
import { newBattle } from "../../battle/engine";
import {
  type Bot,
  aiBot,
  commanderBot,
  playGame,
} from "../../battle/testing/bots";
import type { CardId, FactionId } from "../../battle/types";
import { leaderOf } from "../../commander/commanders";
import { STARTER_BY_FACTION } from "../presets";

const GAMES = Number(process.env.HP_MATRIX_GAMES ?? 200);
const MEMORY_GAMES = Number(process.env.HP_MEMORY_GAMES ?? 40);
const FACTIONS = Object.keys(STARTER_BY_FACTION) as FactionId[];
const pct = (r: number) => `${(r * 100).toFixed(0)}%`;

function winRate(
  a: readonly CardId[],
  fa: FactionId,
  b: readonly CardId[],
  fb: FactionId
): number {
  let wins = 0;
  for (let seed = 1; seed <= GAMES; seed += 1) {
    const aFirst = seed % 2 === 1;
    const state = newBattle(seed, {
      decks: aFirst ? { player: a, enemy: b } : { player: b, enemy: a },
      factions: aFirst ? { player: fa, enemy: fb } : { player: fb, enemy: fa },
    });
    const { winner } = playGame(state, { player: aiBot, enemy: aiBot });
    if (winner === (aFirst ? "player" : "enemy")) wins += 1;
  }
  return wins / GAMES;
}

/**
 * `deck` with two copies of `id` in place of a pair: an order takes the
 * Flares' place (or the Field Repairs', else the order pair nearest its
 * cost), so every order is measured against the same card; a mech takes the
 * place of the pair nearest its cost, the weakest of those. Never a card
 * already new.
 */
export function withPair(deck: readonly CardId[], id: CardId): CardId[] {
  const pairs = [...new Set(deck)].filter(
    (c) =>
      deck.filter((d) => d === c).length === 2 &&
      isOrder(c) === isOrder(id) &&
      !FIELD_KIT.includes(c)
  );
  const nearest = () =>
    pairs.sort(
      (a, b) =>
        Math.abs(costOf(a) - costOf(id)) - Math.abs(costOf(b) - costOf(id)) ||
        valueOf(a) - valueOf(b)
    )[0];
  const swap =
    (isOrder(id)
      ? (["flare", "fieldRepair"] as CardId[]).find((c) => pairs.includes(c))
      : undefined) ?? nearest();
  if (!swap) throw new Error(`nothing to swap for ${id}`);
  return deck.map((c) => (c === swap ? id : c));
}

function average(cards: readonly CardId[], faction: FactionId) {
  const rates = FACTIONS.map((foe) =>
    winRate(cards, faction, STARTER_BY_FACTION[foe].cards, foe)
  );
  const mean = rates.reduce((s, r) => s + r, 0) / rates.length;
  return { rates, mean };
}

const starters = new Map<FactionId, { rates: number[]; mean: number }>();
function starter(faction: FactionId) {
  if (!starters.has(faction))
    starters.set(faction, average(STARTER_BY_FACTION[faction].cards, faction));
  return starters.get(faction)!;
}

/** A faction's starter with all of its new cards. */
function kitDeck(faction: FactionId): CardId[] {
  let deck: CardId[] = [...STARTER_BY_FACTION[faction].cards];
  for (const id of FIELD_KIT.filter((c) => cardDef(c).faction === faction))
    deck = withPair(deck, id);
  return deck;
}

const line = (name: string, rates: number[], mean: number) =>
  `${name}: ${FACTIONS.map((f, i) => `${f} ${pct(rates[i])}`).join(", ")}; average ${pct(mean)}`;

describe("the field kit", () => {
  it.each(FIELD_KIT.map((id) => [id]))(
    "%s doesn't make a starter dominant",
    (id) => {
      const own = cardDef(id).faction;
      const factions = own === "neutral" ? FACTIONS : [own as FactionId];
      for (const faction of factions) {
        const deck = withPair(STARTER_BY_FACTION[faction].cards, id);
        const { rates, mean } = average(deck, faction);
        const base = starter(faction);
        console.log(
          `${line(`${faction} starter + 2 ${id}`, rates, mean)} (starter ${pct(base.mean)})`
        );
        expect(mean).toBeLessThanOrEqual(0.63);
      }
    }
  );

  it.each(FACTIONS.map((f) => [f]))(
    "a %s deck carrying all of its new cards stays in range",
    (faction) => {
      const { rates, mean } = average(kitDeck(faction), faction);
      console.log(line(`${faction} kit deck`, rates, mean));
      expect(mean).toBeLessThanOrEqual(0.63);
    }
  );
});

describe("commanders who remember what they were shown", () => {
  /** `bot`, forgetting every field kit card it has been shown. */
  const forgetful =
    (bot: Bot): Bot =>
    (state) => {
      const { player, enemy } = state.sides;
      return bot({
        ...state,
        sides: {
          player: { ...player, shown: undefined },
          enemy: { ...enemy, shown: undefined },
        },
      });
    };

  it.each([
    ["greedy", false],
    ["sharp", true],
  ] as const)(
    "%s: a kit deck loses a little, never collapses",
    (name, isSharp) => {
      const times: number[] = [];
      const rate = (faction: FactionId, foe: FactionId, remembers: boolean) => {
        const leader = { ...leaderOf(foe), isSharp, noise: 0 };
        const plain = commanderBot(leader);
        const bot = remembers ? plain : forgetful(plain);
        const timed: Bot = (state) => {
          const start = performance.now();
          const action = bot(state);
          if (remembers) times.push(performance.now() - start);
          return action;
        };
        let wins = 0;
        for (let seed = 1; seed <= MEMORY_GAMES; seed += 1) {
          const state = newBattle(seed + 9000, {
            decks: { player: kitDeck(faction), enemy: leader.deck },
            factions: { player: faction, enemy: foe },
          });
          const { winner } = playGame(state, { player: aiBot, enemy: timed });
          if (winner === "player") wins += 1;
        }
        return wins / MEMORY_GAMES;
      };
      const totals = { forgets: 0, remembers: 0 };
      for (const faction of FACTIONS) {
        const forgets = FACTIONS.map((foe) => rate(faction, foe, false));
        const remembers = FACTIONS.map((foe) => rate(faction, foe, true));
        const mean = (r: number[]) => r.reduce((a, b) => a + b, 0) / r.length;
        totals.forgets += mean(forgets) / FACTIONS.length;
        totals.remembers += mean(remembers) / FACTIONS.length;
        console.log(
          `${line(`${faction} kit deck v ${name} leaders, before`, forgets, mean(forgets))}\n` +
            line(
              `${faction} kit deck v ${name} leaders, now`,
              remembers,
              mean(remembers)
            )
        );
      }
      const sorted = times.slice(50).sort((a, b) => a - b);
      const p99 = sorted[Math.floor(sorted.length * 0.99)];
      console.log(
        `All kit decks v ${name} leaders: before ${pct(totals.forgets)}, now ${pct(totals.remembers)}; p99 ${p99.toFixed(1)}ms, worst ${sorted[sorted.length - 1].toFixed(1)}ms`
      );
      expect(totals.remembers).toBeLessThanOrEqual(totals.forgets + 0.03);
      expect(totals.remembers).toBeGreaterThanOrEqual(totals.forgets - 0.08);
      expect(p99).toBeLessThan(150);
    }
  );
});
