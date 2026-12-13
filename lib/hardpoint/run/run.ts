import {
  ORDER_IDS,
  STARTER_DECK,
  TRACK_MAX,
  UNITS,
  UNIT_IDS,
  UPGRADE_TRACKS,
  canTakeTrack,
  cardDef,
  costOf,
  isUnit,
  specsOf,
  upgradeSteps,
} from "../battle/cards";
import { newBattle } from "../battle/engine";
import { mulberry32, shuffle } from "../battle/rng";
import type { CardId } from "../battle/types";
import { COMMANDERS, type Commander } from "./commanders";
import {
  MODULE_PICKS,
  type ModuleId,
  greedyModule,
  offerModules,
  perksOf,
} from "./modules";
import type {
  DeckCard,
  Reward,
  RewardPick,
  RunRecord,
  RunState,
  Track,
} from "./types";

/** The tunable numbers of a run. */
export const RUN = {
  battles: COMMANDERS.length,
  walkerStart: 20,
  walkerMax: 20,
  repair: 8,
  /** Free repairs after every win, before the reward pick. */
  patchUp: 4,
  /** Cards a Recruit offer shows. */
  recruitChoices: 3,
  /** How often (out of 1) a Recruit offer swaps its last mech for an order. */
  recruitOrderChance: 0.5,
} as const;

export const TRACKS: readonly Track[] = UPGRADE_TRACKS;

/** A stable 32-bit mix of a seed and some small numbers. */
export function mixSeed(seed: number, ...parts: number[]): number {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  for (const part of parts) {
    h = Math.imul(h ^ (part + 0x7f4a7c15), 0x85ebca6b) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35) >>> 0;
    h ^= h >>> 16;
  }
  return h >>> 0;
}

export function commanderAt(stage: number): Commander {
  return COMMANDERS[Math.min(COMMANDERS.length - 1, Math.max(0, stage))];
}

/** The module pick on offer at `stage` (the start of the run is stage 0). */
export function moduleOfferAt(
  seed: number,
  stage: number,
  owned: readonly ModuleId[]
): ModuleId[] {
  return offerModules(
    mixSeed(seed, stage, 3),
    owned,
    stage === 0 ? MODULE_PICKS.start : MODULE_PICKS.elite
  );
}

/** A new run: it opens on the pick of a starter module. */
export function newRun(seed: number): RunState {
  const deck: DeckCard[] = specsOf(STARTER_DECK).map((spec, i) => ({
    id: i + 1,
    ...spec,
  }));
  const start = seed >>> 0;
  return {
    seed: start,
    stage: 0,
    phase: "module",
    walker: RUN.walkerStart,
    walkerMax: RUN.walkerMax,
    deck,
    nextCardId: deck.length + 1,
    stats: { battlesWon: 0, mechsDestroyed: 0, mechsLost: 0 },
    battle: null,
    rewards: null,
    result: null,
    modules: [],
    moduleOffer: moduleOfferAt(start, 0, []),
  };
}

/** Starts (or restarts) the battle against the current commander. */
export function startBattle(run: RunState): RunState {
  if (run.phase !== "ladder" && run.phase !== "battle") return run;
  const commander = commanderAt(run.stage);
  const battle = newBattle(mixSeed(run.seed, run.stage, 1), {
    decks: { player: run.deck, enemy: commander.deck },
    walkers: {
      player: { hull: run.walker, max: run.walkerMax },
      enemy: { hull: commander.walker, max: commander.walker },
    },
    perks: { player: perksOf(run.modules), enemy: perksOf(commander.modules) },
  });
  return { ...run, phase: "battle", battle };
}

/**
 * The tracks this card can still climb (none for a Decoy, an order or a
 * maxed track).
 */
export function upgradeTracks(card: DeckCard): Track[] {
  return TRACKS.filter(
    (track) => canTakeTrack(card.unit, track) && card[track] < TRACK_MAX[track]
  );
}

const kindOf = (card: DeckCard) =>
  `${card.unit}:${card.guns}:${card.plating}:${card.legs}`;

/**
 * The three offers after winning at `run.stage - 1`, seeded by the run:
 * a Field repair when the Walker is damaged, a Recruit, and upgrades to fill
 * (never two upgrades to the same kind of card on the same track).
 */
export function offerRewards(run: RunState): Reward[] {
  const random = mulberry32(mixSeed(run.seed, run.stage, 2));
  const upgrades: Reward[] = [];
  const seen = new Set<string>();
  for (const card of shuffle(run.deck, random)) {
    for (const track of shuffle(upgradeTracks(card), random)) {
      const key = `${kindOf(card)}:${track}`;
      if (seen.has(key)) continue;
      seen.add(key);
      upgrades.push({ kind: "upgrade", cardId: card.id, track });
    }
  }
  // Mechs, and about half the time one order in the last place.
  const units: CardId[] = shuffle(UNIT_IDS, random).slice(
    0,
    RUN.recruitChoices
  );
  if (random() < RUN.recruitOrderChance) {
    units[units.length - 1] = shuffle(ORDER_IDS, random)[0];
  }
  const recruit: Reward = { kind: "recruit", units };
  const isDamaged = run.walker < run.walkerMax;
  // A deck with nothing left to upgrade just gets fewer offers.
  const offers: Reward[] = upgrades.slice(0, isDamaged ? 1 : 2);
  offers.push(recruit);
  if (isDamaged) offers.push({ kind: "repair", amount: RUN.repair });
  return offers;
}

/**
 * Ends the battle in progress (it must have a winner): carries the Walker's
 * hull and the run stats, then moves to the reward pick, the next battle or
 * the end of the run.
 */
export function finishBattle(run: RunState): RunState {
  const battle = run.battle;
  if (run.phase !== "battle" || !battle?.winner) return run;
  const stats = {
    battlesWon: run.stats.battlesWon + (battle.winner === "player" ? 1 : 0),
    mechsDestroyed: run.stats.mechsDestroyed + battle.sides.enemy.lost,
    mechsLost: run.stats.mechsLost + battle.sides.player.lost,
  };
  if (battle.winner === "enemy") {
    return {
      ...run,
      phase: "over",
      walker: 0,
      stats,
      battle: null,
      result: "lost",
    };
  }
  const stage = run.stage + 1;
  // Spare Parts mends a little more on top of the patch-up.
  const mend = RUN.patchUp + perksOf(run.modules).repairAfter;
  const after: RunState = {
    ...run,
    stage,
    walker: Math.min(
      run.walkerMax,
      Math.max(1, battle.sides.player.walker) + mend
    ),
    stats,
    battle: null,
  };
  if (stage >= RUN.battles) {
    return { ...after, phase: "over", result: "won" };
  }
  return { ...after, phase: "reward", rewards: offerRewards(after) };
}

/**
 * Where a run goes once the reward is taken: a module pick after beating an
 * elite (while there are modules left), else the ladder.
 */
function afterReward(run: RunState): RunState {
  const beaten = commanderAt(run.stage - 1);
  const offer = beaten.isElite
    ? moduleOfferAt(run.seed, run.stage, run.modules)
    : [];
  return offer.length > 0
    ? { ...run, phase: "module", rewards: null, moduleOffer: offer }
    : { ...run, phase: "ladder", rewards: null, moduleOffer: null };
}

/** Takes a reward (a recruit needs one of its offered cards). */
export function takeReward(run: RunState, pick: RewardPick): RunState {
  const reward = run.rewards?.[pick.index];
  if (run.phase !== "reward" || !reward) return run;
  const done = afterReward(run);
  switch (reward.kind) {
    case "repair":
      return {
        ...done,
        walker: Math.min(run.walkerMax, run.walker + reward.amount),
      };
    case "recruit": {
      const unit = pick.unit;
      if (!unit || !reward.units.includes(unit)) return run;
      return {
        ...done,
        deck: [
          ...run.deck,
          { id: run.nextCardId, unit, guns: 0, plating: 0, legs: 0 },
        ],
        nextCardId: run.nextCardId + 1,
      };
    }
    case "upgrade": {
      const card = run.deck.find((c) => c.id === reward.cardId);
      if (!card || !upgradeTracks(card).includes(reward.track)) return run;
      return {
        ...done,
        deck: run.deck.map((c) =>
          c.id === card.id ? { ...c, [reward.track]: c[reward.track] + 1 } : c
        ),
      };
    }
  }
}

/** Fits a module from the pick on offer, then on to the ladder. */
export function takeModule(run: RunState, id: ModuleId): RunState {
  if (run.phase !== "module" || !run.moduleOffer?.includes(id)) return run;
  if (run.modules.includes(id)) return run;
  return {
    ...run,
    phase: "ladder",
    modules: [...run.modules, id],
    moduleOffer: null,
  };
}

/** Greedy module choice for the sim (and a sensible default). */
export function greedyModulePick(run: RunState): ModuleId | null {
  return greedyModule(run.moduleOffer ?? []);
}

/** The card an upgrade reward would make (for the before/after). */
export function upgraded(card: DeckCard, track: Track): DeckCard {
  return { ...card, [track]: Math.min(TRACK_MAX[track], card[track] + 1) };
}

/**
 * What a finished run goes down as (an abandoned run is dropped, never
 * recorded).
 */
export function recordOf(run: RunState): RunRecord {
  return {
    won: run.result === "won",
    battlesWon: run.stats.battlesWon,
    mechsDestroyed: run.stats.mechsDestroyed,
  };
}

/** Is `a` a better run than `b`? Wins first, then battles, then kills. */
export function isBetterRun(a: RunRecord, b: RunRecord | null): boolean {
  if (!b) return true;
  if (a.won !== b.won) return a.won;
  if (a.battlesWon !== b.battlesWon) return a.battlesWon > b.battlesWon;
  return a.mechsDestroyed > b.mechsDestroyed;
}

/** Deck order for showing: by cost, then name, upgraded first. */
export function sortedDeck(deck: readonly DeckCard[]): DeckCard[] {
  return [...deck].sort(
    (a, b) =>
      costOf(a.unit) - costOf(b.unit) ||
      a.unit.localeCompare(b.unit) ||
      upgradeSteps(b) - upgradeSteps(a) ||
      a.id - b.id
  );
}

/** How much the greedy pick likes each track, on top of the card's worth. */
const GREEDY_TRACK: Record<Track, number> = {
  guns: 0.5,
  plating: 0,
  legs: 0.25,
};

/** Greedy reward choice for the sim (and a sensible default). */
export function greedyPick(run: RunState): RewardPick {
  const offers = run.rewards ?? [];
  const repair = offers.findIndex((r) => r.kind === "repair");
  if (repair >= 0 && run.walker <= run.walkerMax - RUN.repair) {
    return { index: repair };
  }
  let best: RewardPick | null = null;
  let bestScore = -Infinity;
  offers.forEach((reward, index) => {
    if (reward.kind !== "upgrade") return;
    const card = run.deck.find((c) => c.id === reward.cardId);
    if (!card || !isUnit(card.unit)) return;
    const score = UNITS[card.unit].value + GREEDY_TRACK[reward.track];
    if (score > bestScore) {
      bestScore = score;
      best = { index };
    }
  });
  if (best) return best;
  const recruit = offers.findIndex((r) => r.kind === "recruit");
  if (recruit >= 0) {
    const reward = offers[recruit] as Extract<Reward, { kind: "recruit" }>;
    const unit = [...reward.units].sort(
      (a, b) => cardDef(b).value - cardDef(a).value
    )[0];
    return { index: recruit, unit };
  }
  return { index: Math.max(0, repair) };
}
