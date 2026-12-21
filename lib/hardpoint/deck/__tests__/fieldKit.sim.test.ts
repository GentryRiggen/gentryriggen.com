/**
 * The field kit's balance (0.92.0; sims lane, jest.sims.js): each new card
 * swapped into its faction's starter as two copies, and a deck carrying all
 * of its faction's new cards, against every faction's starter, AI against AI
 * from both seats. No one card should make a starter dominant: each deck is
 * held to at most 63% on average (the starters sit near 50%). A low number
 * is logged, not failed: it says as much about the card swapped out, and
 * the plain AI plays a new idea worse than a person does.
 */

import {
  FIELD_KIT,
  cardDef,
  costOf,
  isOrder,
  valueOf,
} from "../../battle/cards";
import { newBattle } from "../../battle/engine";
import { aiBot, playGame } from "../../battle/testing/bots";
import type { CardId, FactionId } from "../../battle/types";
import { STARTER_BY_FACTION } from "../presets";

const GAMES = Number(process.env.HP_MATRIX_GAMES ?? 200);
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
      let deck: CardId[] = [...STARTER_BY_FACTION[faction].cards];
      for (const id of FIELD_KIT.filter((c) => cardDef(c).faction === faction))
        deck = withPair(deck, id);
      const { rates, mean } = average(deck, faction);
      console.log(line(`${faction} kit deck`, rates, mean));
      expect(mean).toBeLessThanOrEqual(0.63);
    }
  );
});
