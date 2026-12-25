import { DECK_RULES, poolOf } from "../../battle/cards";
import { newBattle } from "../../battle/engine";
import { mulberry32, shuffle } from "../../battle/rng";
import { aiBot } from "../../battle/testing/bots";
import type { CardId, FactionId } from "../../battle/types";
import { STARTER_BY_FACTION } from "../../deck/presets";
import { type Match, startMatch } from "../../match";
import { commanderOf, playOn } from "../../telemetry/__tests__/fixtures";
import { findHadIt, type HadIt, winsAt } from "../hadIt";
import { looksTheSame, sampleWorld } from "../testing/worlds";
import { type Watch, watchOf } from "../watch";

/**
 * "You had it in round 6" is never wrong (0.99.0): bots fight, and every
 * claim's line is played in many battles made from what the player could
 * see at that turn's start. One loss in any of them fails.
 */

const FACTIONS: readonly FactionId[] = [
  "brass",
  "rattlers",
  "quiet",
  "overwatch",
];
const FOES = ["brix", "okoro", "rook", "harrow"] as const;
const WORLDS = 200;

type Decks = (faction: FactionId, seed: number) => readonly CardId[];

/** Any 20 cards of the faction, two copies at most: every card turns up. */
const anyDeck: Decks = (faction, seed) =>
  shuffle(
    poolOf(faction).flatMap((id) => [id, id]),
    mulberry32(seed)
  ).slice(0, DECK_RULES.size);

/** Their deck too, swapped in before the battle is dealt. */
function fight(seed: number, decks: Decks | null): Match {
  const you = FACTIONS[seed % 4];
  const foe = FOES[(seed >> 2) % 4];
  const mine = decks ? decks(you, seed) : STARTER_BY_FACTION[you].cards;
  const start = startMatch(seed, foe, you, mine, you);
  if (decks) {
    const { faction } = start.battle.sides.enemy;
    const theirs = decks(faction ?? "brass", seed + 7919);
    return playOn(dealt(start, seed, theirs), {
      player: aiBot,
      enemy: commanderOf(start),
    });
  }
  return playOn(start, { player: aiBot, enemy: commanderOf(start) });
}

function dealt(match: Match, seed: number, enemy: readonly CardId[]): Match {
  const decks = { ...match.decks, enemy: [...enemy] };
  const { player, enemy: foe } = match.battle.sides;
  return {
    ...match,
    decks,
    battle: newBattle(seed, {
      decks,
      factions: { player: player.faction, enemy: foe.faction },
      walkerHull: { player: player.walkerMax, enemy: foe.walkerMax },
      steady: { player: true },
    }),
  };
}

function look(watch: Watch): {
  claim: HadIt | null;
  tried: number;
  ms: number;
} {
  const from = performance.now();
  const search = findHadIt(watch);
  for (let tried = 0; ; tried += 1) {
    const step = search.next();
    if (step.done) {
      return { claim: step.value, tried, ms: performance.now() - from };
    }
  }
}

describe.each([
  ["starters", null, 1500],
  ["any legal deck", anyDeck, 2500],
] as const)("with %s", (name, decks, battles) => {
  it("never claims a turn that some battle that looks the same loses", () => {
    const random = mulberry32(99);
    const spent: number[] = [];
    let claims = 0;
    let most = 0;
    const wrong: string[] = [];
    for (let seed = 1; seed <= battles; seed += 1) {
      const watch = watchOf(fight(seed, decks));
      if (!watch) continue;
      const { claim, tried, ms } = look(watch);
      spent.push(ms);
      most = Math.max(most, tried);
      if (!claim) continue;
      claims += 1;
      const { battle } = watch.positions[claim.at];
      for (let i = 0; i < WORLDS; i += 1) {
        const world = sampleWorld(battle, random);
        if (!looksTheSame(battle, world)) {
          wrong.push(`${seed}: a world that shows`);
          break;
        }
        if (!winsAt(world, claim.line)) {
          wrong.push(`${seed}: ${JSON.stringify(claim)}`);
          break;
        }
      }
    }
    spent.sort((a, b) => a - b);
    const at = (share: number) =>
      spent[Math.floor((spent.length - 1) * share)].toFixed(1);
    process.stdout.write(
      `${name}: ${claims} claims in ${spent.length} battles; ms ${at(0.5)} median, ${at(0.95)} p95, ${at(1)} worst; ${most} positions at most\n`
    );
    expect(wrong).toEqual([]);
    // It is there to be seen now and then.
    expect(claims).toBeGreaterThan(battles * 0.02);
  }, 600_000);
});
