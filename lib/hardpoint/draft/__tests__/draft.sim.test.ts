/**
 * The Scrapyard's difficulty (sims lane): a run's drafted deck, picked by
 * card value, played by the greedy AI against each fight's opponent, beside
 * the faction's starter deck in the same seats. A drafted deck should do
 * about as well as a starter early on, and the last fight should be the
 * hardest. (0.90.0, 24 games a fight: draft 42/54/50/46/46/50/25%, starter
 * 46/42/46/50/58/50/21% with Private first; the run now starts at Recruit.)
 */
import { valueOf } from "../../battle/cards";
import { FACTION_IDS } from "../../battle/factions";
import { aiBot, commanderBot, playGame } from "../../battle/testing/bots";
import type { CardId } from "../../battle/types";
import { STARTER_BY_FACTION } from "../../deck/presets";
import { matchCommander } from "../../match";
import { offerFor } from "../offers";
import { draftMatch } from "../run";
import { DRAFT, type DraftRun } from "../state";

const GAMES = 24;

function valueDraft(run: DraftRun): CardId[] {
  const picks: CardId[] = [];
  while (picks.length < DRAFT.picks) {
    const offer = offerFor({ ...run, picks });
    picks.push([...offer].sort((a, b) => valueOf(b) - valueOf(a))[0]);
  }
  return picks;
}

/** The greedy AI's win rate with `deckOf`'s deck at `wins` wins. */
function winRate(wins: number, deckOf: (run: DraftRun) => CardId[]): number {
  let won = 0;
  for (let seed = 1; seed <= GAMES; seed += 1) {
    const faction = FACTION_IDS[seed % FACTION_IDS.length];
    const run: DraftRun = {
      seed: seed * 101,
      faction,
      picks: [],
      wins,
      losses: 0,
    };
    const match = draftMatch({ ...run, picks: deckOf(run) })!;
    const result = playGame(match.battle, {
      player: aiBot,
      enemy: commanderBot(matchCommander(match)),
    });
    if (result.winner === "player") won += 1;
  }
  return won / GAMES;
}

it("a drafted deck holds its own, and the last fight is the hardest", () => {
  const drafted: number[] = [];
  const starter: number[] = [];
  for (let wins = 0; wins < DRAFT.wins; wins += 1) {
    drafted.push(winRate(wins, valueDraft));
    starter.push(
      winRate(wins, (run) => [...STARTER_BY_FACTION[run.faction].cards])
    );
    console.log(
      `Scrapyard fight at ${wins} wins: drafted ${(drafted[wins] * 100).toFixed(0)}%, starter ${(starter[wins] * 100).toFixed(0)}%`
    );
  }
  const early = (rates: number[]) => (rates[0] + rates[1] + rates[2]) / 3;
  expect(early(drafted)).toBeGreaterThanOrEqual(early(starter) - 0.15);
  expect(drafted[DRAFT.wins - 1]).toBeLessThan(early(drafted));
});
