/**
 * A Scrapyard run, step by step (0.89.0): start one, take a card, fight,
 * end. Each step is pure and takes the whole save, so a step is one write:
 * the end of a battle and what it does to the run (and the Scrap, when it
 * ends the run) can never be half saved.
 *
 * A draft battle is a `Match` with mode "draft". Like Practice it counts
 * on no rank, stat, commander record, rival or trophy; unlike it, there is
 * no going back a turn, and it moves no contracts or service records.
 */

import { FACTION_IDS } from "../battle/factions";
import { mixSeed, mulberry32 } from "../battle/rng";
import type { CardId, FactionId } from "../battle/types";
import { type CommanderId, commanderById } from "../commander/commanders";
import { type Match, type MatchFoe, startMatch } from "../match";
import { parAt } from "../ranked/par";
import {
  RANK,
  RANKED_FOES,
  type Sharpness,
  sharpnessAt,
} from "../ranked/ranks";
import type { SaveData } from "../save";
import { isOffered } from "./offers";
import {
  DRAFT,
  type DraftResult,
  type DraftRun,
  draftScrap,
  isDrafted,
} from "./state";

/**
 * The rank each fight's opponent plays at, by your wins so far: gentle
 * first, sharp at the end (General, who looks a move ahead, for the
 * seventh). draft.sim.test.ts: a drafted deck does about as well here as
 * the faction's starter does.
 */
export const DRAFT_RANKS: readonly number[] = [
  RANK.recruit,
  RANK.private,
  RANK.corporal,
  RANK.sergeant,
  RANK.captain,
  RANK.major,
  RANK.general,
];

/** Who a run's next fight is against, and how they play. */
export interface DraftFoe {
  commander: CommanderId;
  faction: FactionId;
  /** The rank they play at. */
  rank: number;
  sharpness: Sharpness;
  foe: MatchFoe;
}

/** The run's fight number `fight` (0 first): never the same faction twice running. */
export function foeFactionAt(seed: number, fight: number): FactionId {
  let last: FactionId | null = null;
  for (let i = 0; i <= fight; i += 1) {
    const random = mulberry32(mixSeed(seed, 0xf0e, i));
    const options = FACTION_IDS.filter((f) => f !== last);
    last = options[Math.floor(random() * options.length)];
  }
  return last as FactionId;
}

/** The run's next opponent. */
export function draftFoe(run: DraftRun): DraftFoe {
  const fight = run.wins + run.losses;
  const rank = DRAFT_RANKS[Math.min(run.wins, DRAFT_RANKS.length - 1)];
  const faction = foeFactionAt(run.seed, fight);
  const band = RANKED_FOES[faction];
  const pool = rank < RANK.captain ? band.below : band.above;
  const sharpness = sharpnessAt(rank);
  return {
    commander: pool[fight % pool.length],
    faction,
    rank,
    sharpness,
    foe: {
      noise: sharpness.noise,
      isSharp: sharpness.isSharp,
      walkerHull: sharpness.walkerHull,
      clearance: parAt(rank),
    },
  };
}

/** The seed of the run's next battle: the same one until it is fought. */
export function draftBattleSeed(run: DraftRun): number {
  return mixSeed(run.seed, 0xba77e, run.wins + run.losses);
}

/** Is the run over (it should have ended)? */
export function isRunOver(run: Pick<DraftRun, "wins" | "losses">): boolean {
  return run.wins >= DRAFT.wins || run.losses >= DRAFT.losses;
}

/**
 * A new run of `faction` (one of yours), from `seed`. Unchanged while a
 * run is on, or for a faction you don't have. The last run's result is
 * seen by now.
 */
export function startRun(
  save: SaveData,
  faction: FactionId,
  seed: number
): SaveData {
  if (save.draft.run || !save.career.unlocked.includes(faction)) return save;
  return {
    ...save,
    draft: {
      ...save.draft,
      last: null,
      run: { seed: seed >>> 0, faction, picks: [], wins: 0, losses: 0 },
    },
  };
}

/**
 * `card` taken at the run's next pick; unchanged if it isn't offered, or
 * if `at` (the pick the screen showed, 0 first) isn't the next one: a
 * second tap never takes from the offer after.
 */
export function takeCard(save: SaveData, card: CardId, at: number): SaveData {
  const { run } = save.draft;
  if (!run || at !== run.picks.length || !isOffered(run, card)) return save;
  return {
    ...save,
    draft: { ...save.draft, run: { ...run, picks: [...run.picks, card] } },
  };
}

/**
 * The run's next battle, against `draftFoe`, with the drafted deck; null
 * until it is drafted. The match names the faction's starter as its deck:
 * nothing reads it (a draft battle has no deck record).
 */
export function draftMatch(run: DraftRun): Match | null {
  if (!isDrafted(run) || isRunOver(run)) return null;
  const { commander, foe } = draftFoe(run);
  return startMatch(
    draftBattleSeed(run),
    commander,
    run.faction,
    run.picks,
    run.faction,
    "draft",
    foe
  );
}

/** `save` with the run ended now: Scrap paid, best and count kept. */
function endRun(save: SaveData, run: DraftRun, isRetired: boolean) {
  const scrap = draftScrap(run.wins);
  const result: DraftResult = {
    faction: run.faction,
    cards: [...run.picks],
    wins: run.wins,
    losses: run.losses,
    scrap,
    isRetired,
    isBest: run.wins > save.draft.best,
  };
  return {
    ...save,
    scrap: save.scrap + scrap,
    draft: {
      run: null,
      best: Math.max(save.draft.best, run.wins),
      runs: save.draft.runs + 1,
      last: result,
    },
  };
}

/**
 * The draft battle in progress is over: it goes, the run counts it, and if
 * that was the run's last the run ends and pays. Unchanged unless a draft
 * battle is in progress; one with no run to count it (a damaged save) just
 * goes.
 */
export function finishDraftMatch(save: SaveData, isWin: boolean): SaveData {
  if (save.match?.mode !== "draft") return save;
  const done: SaveData = { ...save, match: null };
  const { run } = save.draft;
  if (!run || !isDrafted(run)) return done;
  const next: DraftRun = {
    ...run,
    wins: run.wins + (isWin ? 1 : 0),
    losses: run.losses + (isWin ? 0 : 1),
  };
  if (isRunOver(next)) return endRun(done, next, false);
  return { ...done, draft: { ...save.draft, run: next } };
}

/**
 * Retire run: it ends now and pays for the wins so far. Unchanged with no
 * run, or while its battle is in progress (that ends first).
 */
export function retireRun(save: SaveData): SaveData {
  const { run } = save.draft;
  if (!run || save.match?.mode === "draft") return save;
  return endRun(save, run, true);
}

/** The last run's result has been seen. */
export function seenResult(save: SaveData): SaveData {
  if (!save.draft.last) return save;
  return { ...save, draft: { ...save.draft, last: null } };
}

/** The commander's name and faction, for a screen. */
export function foeName(foe: DraftFoe): string {
  return commanderById(foe.commander).name;
}
