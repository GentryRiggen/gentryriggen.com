/**
 * What a ranked battle or a duel paid beyond its own Scrap (0.80.0), for
 * the debrief: contracts it moved (and the Scrap the finished ones paid)
 * and cards whose service tier rose. Service counts every ranked battle and
 * duel, one given up included (what happened, happened); contracts count
 * only one that wasn't given up, once they are unlocked. Practice and
 * training count for neither. Pure.
 */

import { type ContractTick, applyFacts } from "./contracts/contracts";
import { withDeeds } from "./file/deeds";
import type { MedalId } from "./file/medals";
import type { Match } from "./match";
import type { SaveData } from "./save";
import { type BattleFacts, type FactsMode, battleFacts } from "./service/facts";
import { type Chevron, addTally } from "./service/records";
import { NO_TALLY } from "./service/tally";
import { hasUnlock } from "./unlocks";

export interface Rewards {
  /** Contracts the battle moved: finished ones paid `scrap`. */
  contracts: ContractTick[];
  /** Cards whose tier rose, and the tier each reached. */
  chevrons: Chevron[];
  /** Scrap the finished contracts paid, on top of the battle's own. */
  contractScrap: number;
  /** Medals it earned (0.102.0). */
  medals: MedalId[];
}

export const NO_REWARDS: Rewards = {
  contracts: [],
  chevrons: [],
  contractScrap: 0,
  medals: [],
};

/** Did the battle pay anything to show? */
export function hasRewards(rewards: Rewards): boolean {
  return (
    rewards.contracts.length > 0 ||
    rewards.chevrons.length > 0 ||
    rewards.medals.length > 0
  );
}

/**
 * Two battles' rewards as one (a duel's rematch shows both): a contract
 * moved twice is one tick from where it was to where it is, a card
 * promoted twice shows its last tier.
 */
export function mergeRewards(first: Rewards, then: Rewards): Rewards {
  const contracts = first.contracts.map((tick) => {
    const later = then.contracts.find((t) => t.id === tick.id);
    return later ? { ...later, before: tick.before } : tick;
  });
  for (const tick of then.contracts) {
    if (!contracts.some((t) => t.id === tick.id)) contracts.push(tick);
  }
  const chevrons = first.chevrons.filter(
    (c) => !then.chevrons.some((t) => t.card === c.card)
  );
  return {
    contracts,
    chevrons: [...chevrons, ...then.chevrons],
    contractScrap: first.contractScrap + then.contractScrap,
    medals: [...new Set([...first.medals, ...then.medals])],
  };
}

export interface RewardOptions {
  /** Given up before it was over: service counts, contracts don't. */
  isGivenUp: boolean;
  /** Contracts were open when the battle began. */
  hasContracts: boolean;
}

/**
 * `save` with the battle `match` ended in counted: service, contracts and
 * their Scrap. `save` is the finished save (its `match` may be gone); the
 * battle comes from `match`.
 */
export function withRewards(
  save: SaveData,
  match: Match,
  mode: FactsMode,
  isWin: boolean,
  { isGivenUp, hasContracts }: RewardOptions
): { save: SaveData; rewards: Rewards; facts: BattleFacts } {
  const { service, chevrons } = addTally(
    save.service,
    match.log?.tally ?? NO_TALLY
  );
  const facts = battleFacts(match, isWin, mode);
  const counts = hasContracts && !isGivenUp;
  const paid = counts
    ? applyFacts(save.contracts, facts)
    : { contracts: save.contracts, ticks: [], scrap: 0 };
  return {
    save: {
      ...save,
      service,
      contracts: paid.contracts,
      scrap: save.scrap + paid.scrap,
      // A battle given up is over early: its hull says nothing.
      deeds: isGivenUp ? save.deeds : withDeeds(save.deeds, facts),
    },
    rewards: {
      contracts: paid.ticks,
      chevrons,
      contractScrap: paid.scrap,
      // Whoever finishes the battle knows what was held before it.
      medals: [],
    },
    facts,
  };
}

/** Are contracts open to `save`? Read before the battle is counted. */
export const areContractsOpen = (save: SaveData) =>
  hasUnlock(save, "contracts");
