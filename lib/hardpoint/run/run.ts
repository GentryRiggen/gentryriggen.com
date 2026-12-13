import {
  ORDER_IDS,
  STARTER_DECK,
  UNITS,
  UNIT_IDS,
  cardDef,
  isUnit,
  specsOf,
} from "../battle/cards";
import { newBattle } from "../battle/engine";
import { mulberry32, shuffle } from "../battle/rng";
import type { CardId } from "../battle/types";
import { COMMANDERS, ELITES, SKIRMISH, type Commander } from "./commanders";
import { MIN_DECK, upgradeTracks, weakestMech } from "./deck";
import { EVENTS, choiceBlock, hasOpenChoice } from "./events";
import {
  BOSS_ROW,
  MAP,
  type MapNode,
  type NodeKind,
  generateMap,
  isFight,
  reachableNodes,
} from "./map";
import {
  MODULE_PICKS,
  type ModuleId,
  greedyModule,
  offerModules,
  perksOf,
} from "./modules";
import { mixSeed } from "./seed";
import type {
  DeckCard,
  DepotChoice,
  Reward,
  RewardPick,
  RunRecord,
  RunState,
  Track,
} from "./types";

export { mixSeed } from "./seed";
export { MIN_DECK, TRACKS, sortedDeck, upgradeTracks, upgraded } from "./deck";

/** The tunable numbers of a run. */
export const RUN = {
  /** Map rows, the boss's included. */
  rows: MAP.rows,
  walkerStart: 20,
  walkerMax: 20,
  repair: 8,
  /** Free repairs after every win, before the reward pick. */
  patchUp: 4,
  /** Cards a Recruit offer shows. */
  recruitChoices: 3,
  /** How often (out of 1) a Recruit offer swaps its last mech for an order. */
  recruitOrderChance: 0.5,
  /** A depot's repair. */
  depotRepair: 8,
  /** A supply cache's repair (it is the weaker pick). */
  cacheRepair: 5,
  /** Cards a supply cache's Recruit shows. */
  cacheRecruitChoices: 2,
  /** The fewest cards a depot or event leaves in the deck. */
  minDeck: MIN_DECK,
} as const;

/** The node taken in `row`, if the run has been there. */
export function nodeAt(run: RunState, row: number): MapNode | null {
  const index = run.path[row];
  return index === undefined ? null : (run.map.rows[row]?.[index] ?? null);
}

/** The node the run is at (the last one taken), if any. */
export function currentNode(run: RunState): MapNode | null {
  return nodeAt(run, run.path.length - 1);
}

/**
 * Who a fight on a `kind` node in `row` is against: the row's commander,
 * their elite form on an elite node, the boss on the last row, and the
 * scrap drone swarm from an event.
 */
export function commanderFor(kind: NodeKind, row: number): Commander {
  if (kind === "event") return SKIRMISH;
  const base = COMMANDERS[Math.min(COMMANDERS.length - 1, Math.max(0, row))];
  if (kind === "boss" || row >= BOSS_ROW) return COMMANDERS[BOSS_ROW];
  if (kind === "elite") return ELITES[base.id] ?? base;
  return base;
}

/** Who the run's current (or last) fight is against. */
export function foeAt(run: RunState): Commander {
  const row = Math.max(0, run.path.length - 1);
  return commanderFor(currentNode(run)?.kind ?? "battle", row);
}

/**
 * The module pick on offer at `stage` (the start of the run is stage 0),
 * `count` modules the run doesn't have.
 */
export function moduleOfferAt(
  seed: number,
  stage: number,
  owned: readonly ModuleId[],
  count: number = stage === 0 ? MODULE_PICKS.start : MODULE_PICKS.elite
): ModuleId[] {
  return offerModules(mixSeed(seed, stage, 3), owned, count);
}

/** Where a module pick came from: the start, an elite win or an event. */
export function moduleSource(run: RunState): "start" | "elite" | "event" {
  if (run.path.length === 0) return "start";
  const kind = nodeAt(run, run.stage - 1)?.kind;
  return kind === "event" ? "event" : "elite";
}

/** How many modules a pick from `source` shows. */
export function moduleCount(source: "start" | "elite" | "event"): number {
  return MODULE_PICKS[source];
}

/** A new run: its map drawn, it opens on the pick of a starter module. */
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
    map: generateMap(mixSeed(start, 11)),
    path: [],
    event: null,
  };
}

/**
 * Starts (or restarts) the fight at the current node: its commander, or
 * the skirmish from an event.
 */
export function startBattle(run: RunState): RunState {
  if (run.path.length !== run.stage + 1 || run.phase === "over") return run;
  const commander = foeAt(run);
  const battle = newBattle(mixSeed(run.seed, run.stage, 1), {
    decks: { player: run.deck, enemy: commander.deck },
    walkers: {
      player: { hull: run.walker, max: run.walkerMax },
      enemy: { hull: commander.walker, max: commander.walker },
    },
    perks: { player: perksOf(run.modules), enemy: perksOf(commander.modules) },
  });
  return { ...run, phase: "battle", battle, event: null };
}

/**
 * Takes node `index` of the next row (it must be reachable): a fight
 * starts, a depot or an event opens, a supply cache offers its pick.
 */
export function chooseNode(run: RunState, index: number): RunState {
  if (run.phase !== "map") return run;
  if (!reachableNodes(run.map, run.path).includes(index)) return run;
  const node = run.map.rows[run.path.length]?.[index];
  if (!node) return run;
  const at: RunState = { ...run, path: [...run.path, index] };
  if (isFight(node.kind)) return startBattle(at);
  switch (node.kind) {
    case "depot":
      return { ...at, phase: "depot" };
    case "event":
      return node.event
        ? { ...at, phase: "event", event: { id: node.event, outcome: null } }
        : { ...at, stage: at.stage + 1, phase: "map" };
    case "cache": {
      const after = { ...at, stage: at.stage + 1 };
      return { ...after, phase: "reward", rewards: offerCache(after) };
    }
    default:
      return run;
  }
}

const kindOf = (card: DeckCard) =>
  `${card.unit}:${card.guns}:${card.plating}:${card.legs}`;

/**
 * Upgrade offers for the deck, seeded: never two to the same kind of card
 * on the same track. `firstStepOnly`: only tracks a card hasn't started.
 */
function upgradeOffers(
  deck: readonly DeckCard[],
  random: () => number,
  firstStepOnly = false
): Reward[] {
  const upgrades: Reward[] = [];
  const seen = new Set<string>();
  for (const card of shuffle(deck, random)) {
    for (const track of shuffle(upgradeTracks(card), random)) {
      if (firstStepOnly && card[track] > 0) continue;
      const key = `${kindOf(card)}:${track}`;
      if (seen.has(key)) continue;
      seen.add(key);
      upgrades.push({ kind: "upgrade", cardId: card.id, track });
    }
  }
  return upgrades;
}

/** A Recruit offer of `count` cards: mechs, about half the time an order last. */
function recruitOffer(random: () => number, count: number): Reward {
  const units: CardId[] = shuffle(UNIT_IDS, random).slice(0, count);
  if (random() < RUN.recruitOrderChance) {
    units[units.length - 1] = shuffle(ORDER_IDS, random)[0];
  }
  return { kind: "recruit", units };
}

/**
 * The three offers after winning at row `run.stage - 1`, seeded by the run:
 * a Field repair when the Walker is damaged, a Recruit, and upgrades to fill
 * (never two upgrades to the same kind of card on the same track).
 */
export function offerRewards(run: RunState): Reward[] {
  const random = mulberry32(mixSeed(run.seed, run.stage, 2));
  const upgrades = upgradeOffers(run.deck, random);
  const recruit = recruitOffer(random, RUN.recruitChoices);
  const isDamaged = run.walker < run.walkerMax;
  // A deck with nothing left to upgrade just gets fewer offers.
  const offers: Reward[] = upgrades.slice(0, isDamaged ? 1 : 2);
  offers.push(recruit);
  if (isDamaged) offers.push({ kind: "repair", amount: RUN.repair });
  return offers;
}

/**
 * A supply cache's pick (0.11.0), the weaker cousin of a reward: two
 * offers, a smaller Recruit, a smaller repair, and only first-step upgrades.
 */
export function offerCache(run: RunState): Reward[] {
  const random = mulberry32(mixSeed(run.seed, run.stage, 5));
  const options: Reward[] = [
    ...upgradeOffers(run.deck, random, true).slice(0, 1),
    recruitOffer(random, RUN.cacheRecruitChoices),
  ];
  if (run.walker < run.walkerMax) {
    options.push({ kind: "repair", amount: RUN.cacheRepair });
  }
  // Keep the Recruit, and one of the others (seeded).
  const recruit = options.find((o) => o.kind === "recruit") as Reward;
  const others = shuffle(
    options.filter((o) => o.kind !== "recruit"),
    random
  );
  return others.length > 0 ? [others[0], recruit] : [recruit];
}

/** Where the reward on offer came from (for its heading). */
export function rewardSource(run: RunState): "battle" | "cache" | "skirmish" {
  const kind = nodeAt(run, run.stage - 1)?.kind;
  if (kind === "cache") return "cache";
  if (kind === "event") return "skirmish";
  return "battle";
}

/**
 * Ends the battle in progress (it must have a winner): carries the Walker's
 * hull and the run stats, then moves to the reward pick or the end of the
 * run.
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
  const isBoss = currentNode(run)?.kind === "boss";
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
  if (isBoss || stage >= RUN.rows) {
    return { ...after, stage: RUN.rows, phase: "over", result: "won" };
  }
  return { ...after, phase: "reward", rewards: offerRewards(after) };
}

/**
 * Where a run goes once the reward is taken: a module pick after beating an
 * elite (while there are modules left), else the map.
 */
function afterReward(run: RunState): RunState {
  const offer =
    nodeAt(run, run.stage - 1)?.kind === "elite"
      ? moduleOfferAt(run.seed, run.stage, run.modules, MODULE_PICKS.elite)
      : [];
  return offer.length > 0
    ? { ...run, phase: "module", rewards: null, moduleOffer: offer }
    : { ...run, phase: "map", rewards: null, moduleOffer: null };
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
        deck: withUpgrade(run.deck, card.id, reward.track),
      };
    }
  }
}

const withUpgrade = (deck: readonly DeckCard[], id: number, track: Track) =>
  deck.map((c) => (c.id === id ? { ...c, [track]: c[track] + 1 } : c));

/** Fits a module from the pick on offer, then on to the map. */
export function takeModule(run: RunState, id: ModuleId): RunState {
  if (run.phase !== "module" || !run.moduleOffer?.includes(id)) return run;
  if (run.modules.includes(id)) return run;
  return {
    ...run,
    phase: "map",
    modules: [...run.modules, id],
    moduleOffer: null,
  };
}

/**
 * Leaves an event once its choice is made: a module pick, the skirmish, or
 * back to the map.
 */
export function leaveEvent(run: RunState): RunState {
  const outcome = run.event?.outcome;
  if (run.phase !== "event" || !outcome) return run;
  if (outcome.then === "battle") return startBattle(run);
  const after: RunState = { ...run, stage: run.stage + 1, event: null };
  if (outcome.then === "module") {
    const offer = moduleOfferAt(
      run.seed,
      after.stage,
      run.modules,
      MODULE_PICKS.event
    );
    if (offer.length > 0) {
      return { ...after, phase: "module", moduleOffer: offer };
    }
  }
  return { ...after, phase: "map" };
}

/** Why a depot choice can't be taken, in plain words, or null. */
export function depotBlock(
  run: RunState,
  kind: DepotChoice["kind"]
): string | null {
  switch (kind) {
    case "repair":
      return run.walker >= run.walkerMax
        ? "Your Walker is already whole"
        : null;
    case "upgrade":
      return run.deck.some((c) => upgradeTracks(c).length > 0)
        ? null
        : "Every card is fully upgraded";
    case "remove":
      return run.deck.length > RUN.minDeck
        ? null
        : `Your deck can't go below ${RUN.minDeck} cards`;
  }
}

/**
 * A depot visit (0.11.0): repair the Walker, upgrade a card of your choice
 * one step, or remove a card (never below the smallest deck). Then on to
 * the map.
 */
export function takeDepot(run: RunState, choice: DepotChoice): RunState {
  if (run.phase !== "depot" || depotBlock(run, choice.kind)) return run;
  const done: RunState = { ...run, stage: run.stage + 1, phase: "map" };
  switch (choice.kind) {
    case "repair":
      return {
        ...done,
        walker: Math.min(run.walkerMax, run.walker + RUN.depotRepair),
      };
    case "upgrade": {
      const card = run.deck.find((c) => c.id === choice.cardId);
      if (!card || !upgradeTracks(card).includes(choice.track)) return run;
      return { ...done, deck: withUpgrade(run.deck, card.id, choice.track) };
    }
    case "remove": {
      if (!run.deck.some((c) => c.id === choice.cardId)) return run;
      return { ...done, deck: run.deck.filter((c) => c.id !== choice.cardId) };
    }
  }
}

/** Greedy module choice for the sim (and a sensible default). */
export function greedyModulePick(run: RunState): ModuleId | null {
  return greedyModule(run.moduleOffer ?? []);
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
    rows: run.result === "won" ? RUN.rows : run.stage,
  };
}

/**
 * Is `a` a better run than `b`? Wins first, then rows cleared, then
 * battles, then kills.
 */
export function isBetterRun(a: RunRecord, b: RunRecord | null): boolean {
  if (!b) return true;
  if (a.won !== b.won) return a.won;
  if (a.rows !== b.rows) return a.rows > b.rows;
  if (a.battlesWon !== b.battlesWon) return a.battlesWon > b.battlesWon;
  return a.mechsDestroyed > b.mechsDestroyed;
}

// --- Greedy choices: the sims' player (and sensible defaults) ---

/** How much the greedy pick likes each track, on top of the card's worth. */
const GREEDY_TRACK: Record<Track, number> = {
  guns: 0.5,
  plating: 0,
  legs: 0.25,
};

/** The best upgrade a greedy player would give `deck`, if any. */
function bestUpgrade(
  deck: readonly DeckCard[]
): { cardId: number; track: Track } | null {
  let best: { cardId: number; track: Track } | null = null;
  let bestScore = -Infinity;
  for (const card of deck) {
    if (!isUnit(card.unit)) continue;
    for (const track of upgradeTracks(card)) {
      const score = UNITS[card.unit].value + GREEDY_TRACK[track];
      if (score > bestScore) {
        bestScore = score;
        best = { cardId: card.id, track };
      }
    }
  }
  return best;
}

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

/**
 * A greedy path pick for the sim: fights while the Walker is healthy, the
 * depot or a cache when it is hurt, an elite only when near full. Ties go
 * to a seeded coin.
 */
export function greedyNode(run: RunState): number {
  const options = reachableNodes(run.map, run.path);
  const row = run.path.length;
  const hurt = run.walkerMax - run.walker;
  const random = mulberry32(mixSeed(run.seed, row, 13));
  const score = (kind: NodeKind) => {
    switch (kind) {
      case "battle":
        return run.walker >= 9 ? 2 : 0.5;
      case "elite":
        return run.walker >= 15 ? 2.5 : -1;
      case "depot":
        return hurt >= 8 ? 3 : 1.2;
      case "cache":
        return 1.4;
      case "event":
        return 1.3;
      case "boss":
        return 0;
    }
  };
  let best = options[0] ?? 0;
  let bestScore = -Infinity;
  for (const index of options) {
    const s = score(run.map.rows[row][index].kind) + random() * 0.5;
    if (s > bestScore) {
      bestScore = s;
      best = index;
    }
  }
  return best;
}

/** A greedy depot choice for the sim: mend a hurt Walker, else upgrade. */
export function greedyDepot(run: RunState): DepotChoice {
  if (run.walkerMax - run.walker >= 6 && !depotBlock(run, "repair")) {
    return { kind: "repair" };
  }
  const upgrade = bestUpgrade(run.deck);
  if (upgrade) return { kind: "upgrade", ...upgrade };
  const weakest = weakestMech(run.deck);
  if (weakest && !depotBlock(run, "remove")) {
    return { kind: "remove", cardId: weakest.id };
  }
  return { kind: "repair" };
}

/**
 * A greedy event choice for the sim: what a choice gives, less its hull
 * cost (dearer when the Walker is low). -1 when no choice is open.
 */
export function greedyEventChoice(run: RunState): number {
  const id = run.event?.id;
  if (!id) return -1;
  if (!hasOpenChoice(run, id)) return -1;
  const hurt = run.walkerMax - run.walker;
  const worth = (index: number) => {
    const choice = EVENTS[id].choices[index];
    let value = 0;
    for (const effect of choice.effects) {
      switch (effect.kind) {
        case "repair":
          value += Math.min(hurt, effect.amount) * 0.4;
          break;
        case "maxHull":
          value += effect.amount * 0.5;
          break;
        case "upgrade":
          value += 1.5;
          break;
        case "recruit":
          value += effect.pool === "order" ? 1 : 1.5;
          break;
        case "removeWeakest":
          value += 0.8;
          break;
        case "module":
          value += 4;
          break;
        case "skirmish":
          value += run.walker >= 10 ? 2 : -4;
          break;
      }
    }
    return value - choice.hullCost * (run.walker < 10 ? 0.7 : 0.35);
  };
  let best = -1;
  let bestValue = -Infinity;
  EVENTS[id].choices.forEach((_, index) => {
    if (choiceBlock(run, id, index)) return;
    const value = worth(index);
    if (value > bestValue) {
      bestValue = value;
      best = index;
    }
  });
  return best;
}
