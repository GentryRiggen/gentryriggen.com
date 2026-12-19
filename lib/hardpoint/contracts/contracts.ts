/**
 * Contracts (0.80.0): faction leaders post work daily and weekly, and a
 * finished one pays Scrap at once. Dealt from a seed of (day or week, slot,
 * swap), so the same day deals the same contracts; only what the save can
 * do is dealt (factions it has, duels once they are open), and two held
 * contracts never share a template. Ranked battles and duels count, never
 * one given up. Pure.
 */

import { FACTIONS, FACTION_IDS } from "../battle/factions";
import { mixSeed, mulberry32 } from "../battle/rng";
import type { FactionId } from "../battle/types";
import { activeFaction } from "../active";
import { type Commander, leaderOf } from "../commander/commanders";
import type { SaveData } from "../save";
import type { BattleFacts } from "../service/facts";
import { hasUnlock } from "../unlocks";
import {
  type Contract,
  type ContractKind,
  DAILY_SLOTS,
  TEMPLATES,
  type TemplateId,
  termsOf,
} from "./catalog";
import { type ContractsState, dayOf, heldContracts, weekOf } from "./state";

/** What the deal may offer this save. */
export interface DealContext {
  /** Factions it plays (for "Win as"). */
  unlocked: readonly FactionId[];
  /** Duels are open to it. */
  hasDuels: boolean;
  /** The faction it fights for now: who posts the contract. */
  poster: FactionId | null;
}

export function dealContext(save: SaveData): DealContext {
  return {
    unlocked: FACTION_IDS.filter((f) => save.career.unlocked.includes(f)),
    // Duels open with the decks (the title's Duels button).
    hasDuels: hasUnlock(save, "decks"),
    poster: save.career.first ? activeFaction(save) : null,
  };
}

const KIND_SEED: Record<ContractKind, number> = { daily: 7701, weekly: 7702 };

/**
 * One contract of `kind` for (index, slot, swap), never with a template in
 * `held`; null when nothing is left to deal.
 */
export function dealContract(
  kind: ContractKind,
  index: number,
  slot: number,
  swap: number,
  held: readonly TemplateId[],
  context: DealContext
): Contract | null {
  const open = TEMPLATES.filter(
    (t) =>
      (kind === "daily" ? t.daily : t.weekly) !== null &&
      !held.includes(t.id) &&
      (!t.isDuel || context.hasDuels) &&
      (t.faction !== "as" || context.unlocked.length > 0)
  );
  if (open.length === 0) return null;
  const random = mulberry32(mixSeed(KIND_SEED[kind], index, slot, swap));
  const template = open[Math.floor(random() * open.length)];
  const factions =
    template.faction === "as"
      ? context.unlocked
      : template.faction === "vs"
        ? FACTION_IDS
        : [];
  const faction = factions.length
    ? factions[Math.floor(random() * factions.length)]
    : null;
  const terms = termsOf(template.id, kind);
  if (!terms) return null;
  return {
    id: kind === "daily" ? `d${index}.${slot}.${swap}` : `w${index}`,
    kind,
    template: template.id,
    faction,
    poster: context.poster,
    target: terms.target,
    scrap: terms.scrap,
    progress: 0,
  };
}

const templatesOf = (contracts: readonly Contract[]) =>
  contracts.map((c) => c.template);

/**
 * `state` caught up to `nowMs`: one new daily for each UTC day passed while
 * fewer than `DAILY_SLOTS` are held (all of them on first sight), and a new
 * weekly each UTC week, replacing one unfinished. A clock set back changes
 * nothing. The same object when nothing changed.
 */
export function catchUpState(
  state: ContractsState,
  context: DealContext,
  nowMs: number
): ContractsState {
  const day = dayOf(nowMs);
  const week = weekOf(nowMs);
  const isNewDay = day > state.lastDay;
  const isNewWeek = week > state.lastWeek;
  if (!isNewDay && !isNewWeek) return state;
  let { weekly } = state;
  const daily = [...state.daily];
  if (isNewWeek) {
    const held = templatesOf(daily);
    weekly = dealContract("weekly", week, 0, 0, held, context) ?? null;
  }
  if (isNewDay) {
    const passed = state.lastDay < 0 ? DAILY_SLOTS : day - state.lastDay;
    const adds = Math.min(passed, DAILY_SLOTS - daily.length);
    for (let i = 0; i < adds; i += 1) {
      const held = templatesOf(weekly ? [weekly, ...daily] : daily);
      const dealt = dealContract("daily", day, daily.length, 0, held, context);
      if (dealt) daily.push(dealt);
    }
  }
  return {
    ...state,
    daily,
    weekly,
    lastDay: Math.max(state.lastDay, day),
    lastWeek: Math.max(state.lastWeek, week),
  };
}

/**
 * The save's contracts caught up to `nowMs` (on load and on the heartbeat,
 * like the seasons). Nothing until contracts are unlocked. The same object
 * when nothing changed.
 */
export function catchUpContracts(save: SaveData, nowMs: number): SaveData {
  if (!hasUnlock(save, "contracts")) return save;
  const contracts = catchUpState(save.contracts, dealContext(save), nowMs);
  return contracts === save.contracts ? save : { ...save, contracts };
}

/** Today's swap is unused (and there is a daily to swap). */
export function canSwap(state: ContractsState, nowMs: number): boolean {
  return state.daily.length > 0 && state.swapDay < dayOf(nowMs);
}

/**
 * The daily `id` swapped for a different one, once per UTC day: never a
 * template already held, nor its own. The same save when it can't be.
 */
export function swapContract(
  save: SaveData,
  id: string,
  nowMs: number
): SaveData {
  const state = save.contracts;
  const slot = state.daily.findIndex((c) => c.id === id);
  if (slot < 0 || !canSwap(state, nowMs)) return save;
  const day = dayOf(nowMs);
  const held = templatesOf(heldContracts(state));
  const dealt = dealContract("daily", day, slot, 1, held, dealContext(save));
  if (!dealt) return save;
  const daily = state.daily.map((c, i) => (i === slot ? dealt : c));
  return { ...save, contracts: { ...state, daily, swapDay: day } };
}

/** How far one battle moves a contract. */
function stepOf(contract: Contract, facts: BattleFacts): number {
  const { isWin } = facts;
  switch (contract.template) {
    case "win":
      return isWin ? 1 : 0;
    case "winAs":
      return isWin && facts.faction === contract.faction ? 1 : 0;
    case "winVs":
      return isWin && facts.foe === contract.faction ? 1 : 0;
    case "fight":
      return 1;
    case "kills":
      return facts.kills;
    case "walker":
      return facts.walker;
    case "orders":
      return facts.orders;
    case "mechs":
      return facts.mechs;
    case "clean":
      return isWin && facts.hull * 2 >= facts.hullMax ? 1 : 0;
    case "chain":
      return facts.chain >= 3 ? 1 : 0;
    case "duel":
      return isWin && facts.mode === "duel" ? 1 : 0;
  }
}

/** A contract a battle moved, for the debrief. */
export interface ContractTick {
  id: string;
  title: string;
  /** Progress before the battle and after it (at most `target`). */
  before: number;
  progress: number;
  target: number;
  /** Finished: paid and gone. */
  done: boolean;
  /** What it pays (paid now when `done`). */
  scrap: number;
}

/**
 * A finished battle's facts applied: each contract moves on, a finished
 * one pays its Scrap and goes. Only call it for a ranked battle or a duel
 * that wasn't given up.
 */
export function applyFacts(
  state: ContractsState,
  facts: BattleFacts
): { contracts: ContractsState; ticks: ContractTick[]; scrap: number } {
  const ticks: ContractTick[] = [];
  let scrap = 0;
  const step = (contract: Contract): Contract | null => {
    const amount = stepOf(contract, facts);
    if (amount <= 0) return contract;
    const progress = Math.min(contract.target, contract.progress + amount);
    const done = progress >= contract.target;
    ticks.push({
      id: contract.id,
      title: contractTitle(contract),
      before: contract.progress,
      progress,
      target: contract.target,
      done,
      scrap: contract.scrap,
    });
    if (done) scrap += contract.scrap;
    return done ? null : { ...contract, progress };
  };
  const weekly = state.weekly ? step(state.weekly) : null;
  const daily = state.daily.map(step).filter((c): c is Contract => c !== null);
  if (ticks.length === 0) return { contracts: state, ticks, scrap };
  const finished = ticks.filter((t) => t.done).length;
  return {
    contracts: { ...state, weekly, daily, done: state.done + finished },
    ticks,
    scrap,
  };
}

const battles = (n: number) => (n === 1 ? "a battle" : `${n} battles`);
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/** A contract in words ("Win 2 battles as The Quiet"). */
export function contractTitle(contract: Contract): string {
  const n = contract.target;
  const name = contract.faction ? FACTIONS[contract.faction].name : "";
  switch (contract.template) {
    case "win":
      return `Win ${battles(n)}`;
    case "winAs":
      return `Win ${battles(n)} as ${name}`;
    case "winVs":
      return `Beat ${name} ${n === 1 ? "once" : `${n} times`}`;
    case "fight":
      return `Finish ${battles(n)}`;
    case "kills":
      return `Destroy ${plural(n, "enemy mech", "enemy mechs")}`;
    case "walker":
      return `Deal ${n} damage to enemy Walkers`;
    case "orders":
      return `Play ${plural(n, "order", "orders")}`;
    case "mechs":
      return `Put down ${plural(n, "mech", "mechs")}`;
    case "clean":
      return n === 1
        ? "Win with your Walker at half hull or more"
        : `Win ${n} battles with your Walker at half hull or more`;
    case "chain":
      return n === 1
        ? "Make a chain of 3 or more"
        : `Make ${n} chains of 3 or more`;
    case "duel":
      return n === 1 ? "Win a duel" : `Win ${n} duels`;
  }
}

/**
 * Who posted `contract`: "Win as" a faction is its leader's; any other is
 * the leader of the faction you fought for when it was posted, else your
 * first faction's. Flavour only: the name and emblem on the row.
 */
export function contractPoster(contract: Contract, save: SaveData): Commander {
  const faction =
    (contract.template === "winAs" ? contract.faction : null) ??
    contract.poster ??
    save.career.first ??
    "brass";
  return leaderOf(faction);
}
