/**
 * The combo cards' balance (0.38.0; sims lane, jest.sims.js): a deck built
 * round each faction's combo cards (Clearance 3, no unique cards) against
 * the plain Clearance 3 decks, AI against AI from both seats. The plain AI
 * plays combos worse than a person does, so a combo deck near even here is
 * a good one in your hands: held to 35-60% on average.
 */

import { newBattle } from "../../battle/engine";
import { aiBot, playGame } from "../../battle/testing/bots";
import type { CardId, FactionId } from "../../battle/types";
import { COMMANDER_DECKS, copies } from "../presets";
import { fitsClearance } from "../tiers";

const GAMES = Number(process.env.HP_MATRIX_GAMES ?? 400);

const COMBO_DECKS: Partial<Record<FactionId, readonly CardId[]>> = {
  rattlers: [
    ...copies(2, "scout"),
    ...copies(2, "strider"),
    ...copies(2, "scavenger"),
    ...copies(2, "chainGun"),
    ...copies(2, "ripsaw"),
    ...copies(1, "getaway"),
    ...copies(1, "overcharge"),
    ...copies(1, "lancer"),
    ...copies(2, "flare"),
  ],
  brass: [
    ...copies(2, "bulwark"),
    ...copies(2, "loader"),
    ...copies(2, "rangingShot"),
    ...copies(2, "breacher"),
    ...copies(2, "grudge"),
    ...copies(1, "artillery"),
    ...copies(2, "militia"),
    ...copies(2, "flare"),
  ],
  quiet: [
    ...copies(2, "sleeper"),
    ...copies(2, "knife"),
    ...copies(2, "emp"),
    ...copies(2, "shade"),
    ...copies(2, "decoy"),
    ...copies(1, "turncoat"),
    ...copies(1, "rigged"),
    ...copies(2, "brawler"),
    ...copies(1, "militia"),
  ],
  overwatch: [
    ...copies(2, "spotter"),
    ...copies(2, "fireControl"),
    ...copies(2, "railGun"),
    ...copies(1, "tripwire"),
    ...copies(1, "rerun"),
    ...copies(2, "scan"),
    ...copies(1, "brawler"),
    ...copies(2, "militia"),
    ...copies(2, "flare"),
  ],
};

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

const FACTIONS = Object.keys(COMMANDER_DECKS) as FactionId[];
const pct = (r: number) => `${(r * 100).toFixed(0)}%`;

describe.each(Object.entries(COMBO_DECKS) as [FactionId, CardId[]][])(
  "the %s combo deck",
  (faction, cards) => {
    it("fits Clearance 3, like the decks it meets", () => {
      expect(fitsClearance(cards, 3)).toBe(true);
    });

    it("holds its own against the plain decks", () => {
      const rates = FACTIONS.map((foe) =>
        winRate(cards, faction, COMMANDER_DECKS[foe], foe)
      );
      const average = rates.reduce((s, r) => s + r, 0) / rates.length;
      console.log(
        `${faction} combo deck: ${FACTIONS.map((f, i) => `${f} ${pct(rates[i])}`).join(", ")}; average ${pct(average)}`
      );
      expect(average).toBeGreaterThanOrEqual(0.35);
      expect(average).toBeLessThanOrEqual(0.6);
    });
  }
);
