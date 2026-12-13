/**
 * Map events (0.11.0): a short scene with two choices, each a plain
 * trade-off. Pure data plus the rules that apply a choice; the run moves on
 * from the outcome (lib/hardpoint/run/run.ts, `leaveEvent`).
 *
 * Nothing is left to luck that the player can't see: a choice says what it
 * gives and what it costs. The one random part is *which* card a "one of
 * your mechs" or "a random mech" lands on, seeded by the run.
 */

import { ORDER_IDS, UNIT_IDS, cardDef } from "../battle/cards";
import { mulberry32 } from "../battle/rng";
import type { CardId, Track } from "../battle/types";
import { MIN_DECK, upgradeTracks, weakestMech } from "./deck";
import { MODULE_IDS } from "./modules";
import { mixSeed } from "./seed";
import type { DeckCard, RunState } from "./types";

export type EventId =
  | "wreck"
  | "deserter"
  | "swarm"
  | "ammoDump"
  | "fieldCrew"
  | "supplyTrain"
  | "scrapTrader"
  | "distress";

/** What a choice does, besides its hull cost. */
export type EventEffect =
  /** Walker hull back (never past max). */
  | { kind: "repair"; amount: number }
  /** A bigger Walker: max and hull both go up. */
  | { kind: "maxHull"; amount: number }
  /** One step on `track` for one of your mechs that can take it. */
  | { kind: "upgrade"; track: Track }
  /** A card joins the deck: a random mech, a random order, or this one. */
  | { kind: "recruit"; pool: "mech" | "order" | CardId }
  /** Your weakest mech leaves the deck. */
  | { kind: "removeWeakest" }
  /** A module pick (1 of 2) next. */
  | { kind: "module" }
  /** A short fight next (the scrap drone swarm); a win gives a reward. */
  | { kind: "skirmish" };

export interface EventChoice {
  /** The button: "Tow it home". */
  label: string;
  /** What you get, in plain words. Empty for nothing. */
  gain: string;
  /** Walker hull it costs (0 for none). Needs more hull than this. */
  hullCost: number;
  /** What happens, shown after. */
  result: string;
  effects: readonly EventEffect[];
}

export interface EventDef {
  id: EventId;
  title: string;
  text: string;
  choices: readonly [EventChoice, EventChoice];
}

/** The tunable numbers of the events. */
export const EVENT_RULES = {
  wreckTow: 3,
  deserterPrice: 4,
  swarmDetour: 2,
  ammoGrab: 2,
  ammoPatch: 3,
  crewPatch: 5,
  crewArmour: 2,
  trainRaid: 2,
  traderRepair: 2,
  distressCost: 2,
  /** Modules the deserter's crate holds. */
  deserterModules: 2,
} as const;

const R = EVENT_RULES;

export const EVENTS: Record<EventId, EventDef> = {
  wreck: {
    id: "wreck",
    title: "Wreck in the dunes",
    text: "A walker lies half-buried in the sand, its pilot long gone. Most of it still holds together.",
    choices: [
      {
        label: "Strip it for parts",
        gain: "+1 Plating on one of your mechs",
        hullCost: 0,
        result: "You pry the armour plates loose and bolt them on.",
        effects: [{ kind: "upgrade", track: "plating" }],
      },
      {
        label: "Tow it home",
        gain: "A random mech joins your deck",
        hullCost: R.wreckTow,
        result:
          "The tow strains your Walker, but the old mech starts first try.",
        effects: [{ kind: "recruit", pool: "mech" }],
      },
    ],
  },
  deserter: {
    id: "deserter",
    title: "The deserter",
    text: "A pilot from Kessra's army flags you down. He has a crate of parts, and he wants out.",
    choices: [
      {
        label: "Pay his price",
        gain: `Pick 1 of ${R.deserterModules} modules`,
        hullCost: R.deserterPrice,
        result:
          "He takes the plating off your Walker and opens the crate. Fair trade.",
        effects: [{ kind: "module" }],
      },
      {
        label: "Send him on his way",
        gain: "",
        hullCost: 0,
        result: "He shrugs and walks off into the dust.",
        effects: [],
      },
    ],
  },
  swarm: {
    id: "swarm",
    title: "Scrap drone swarm",
    text: "Sergeant Brix has set a cloud of scrap drones loose across the road.",
    choices: [
      {
        label: "Fight through",
        gain: "A short fight. Win it to pick a reward",
        hullCost: 0,
        result: "You raise your guns. The drones turn to face you.",
        effects: [{ kind: "skirmish" }],
      },
      {
        label: "Take the long way round",
        gain: "",
        hullCost: R.swarmDetour,
        result: "Rough ground the whole way. Your Walker takes a beating.",
        effects: [],
      },
    ],
  },
  ammoDump: {
    id: "ammoDump",
    title: "Burning ammo dump",
    text: "Shells cook off in the heat. A few crates near the edge are still whole.",
    choices: [
      {
        label: "Grab the shells",
        gain: "+1 Guns on one of your mechs",
        hullCost: R.ammoGrab,
        result: "A blast singes your Walker, but you get the crate out.",
        effects: [{ kind: "upgrade", track: "guns" }],
      },
      {
        label: "Hold back and patch up",
        gain: `+${R.ammoPatch} Walker hull`,
        hullCost: 0,
        result: "You wait for the fire to die down and fix what you can.",
        effects: [{ kind: "repair", amount: R.ammoPatch }],
      },
    ],
  },
  fieldCrew: {
    id: "fieldCrew",
    title: "Field crew",
    text: "A repair crew camped by the road offers a hand. They have time for one job.",
    choices: [
      {
        label: "Patch the Walker",
        gain: `+${R.crewPatch} Walker hull`,
        hullCost: 0,
        result: "Welders spark all night. Your Walker stands a little taller.",
        effects: [{ kind: "repair", amount: R.crewPatch }],
      },
      {
        label: "Bolt on armour",
        gain: `Your Walker's max hull +${R.crewArmour} (and +${R.crewArmour} hull)`,
        hullCost: 0,
        result: "New plates go on, thick and heavy. They'll stay for the run.",
        effects: [{ kind: "maxHull", amount: R.crewArmour }],
      },
    ],
  },
  supplyTrain: {
    id: "supplyTrain",
    title: "Supply train",
    text: "One of Kessra's trains rumbles past, its cars stacked with crates.",
    choices: [
      {
        label: "Raid it",
        gain: "A random order joins your deck",
        hullCost: R.trainRaid,
        result: "The guards shoot back, but one crate comes with you.",
        effects: [{ kind: "recruit", pool: "order" }],
      },
      {
        label: "Let it pass",
        gain: "",
        hullCost: 0,
        result: "You watch it go. Another day.",
        effects: [],
      },
    ],
  },
  scrapTrader: {
    id: "scrapTrader",
    title: "Scrap trader",
    text: "A trader with a smelter will melt down a mech for you, and pay in spare parts.",
    choices: [
      {
        label: "Trade your weakest mech",
        gain: `It leaves your deck, +${R.traderRepair} Walker hull`,
        hullCost: 0,
        result:
          "Into the smelter it goes. The trader pays in plates and bolts.",
        effects: [
          { kind: "removeWeakest" },
          { kind: "repair", amount: R.traderRepair },
        ],
      },
      {
        label: "No deal",
        gain: "",
        hullCost: 0,
        result: "You keep your mechs. The trader shrugs.",
        effects: [],
      },
    ],
  },
  distress: {
    id: "distress",
    title: "Distress call",
    text: "A stranded crew radios for help. Raiders are closing in on them.",
    choices: [
      {
        label: "Answer it",
        gain: "Their Spotter joins your deck",
        hullCost: R.distressCost,
        result:
          "You drive the raiders off. The crew's Spotter falls in behind you.",
        effects: [{ kind: "recruit", pool: "spotter" }],
      },
      {
        label: "Keep radio silence",
        gain: "",
        hullCost: 0,
        result: "The radio crackles, then goes quiet.",
        effects: [],
      },
    ],
  },
};

export const EVENT_IDS = Object.keys(EVENTS) as EventId[];

export function isEventId(v: unknown): v is EventId {
  return typeof v === "string" && (EVENT_IDS as readonly string[]).includes(v);
}

/** What a choice did, kept so the result shows the same after a reload. */
export interface EventOutcome {
  /** The choice taken (0 or 1), or -1 for "Move on" when neither could be. */
  choice: number;
  /** Walker hull before and after. */
  hullFrom: number;
  hullTo: number;
  /** Max hull added. */
  maxHull: number;
  /** Cards that joined the deck. */
  added: CardId[];
  /** Cards that left it. */
  removed: CardId[];
  /** A card that took an upgrade. */
  upgraded: { cardId: number; track: Track } | null;
  /** Where the run goes next. */
  then: "map" | "module" | "battle";
}

const TRACK_WORDS: Record<Track, string> = {
  guns: "Guns",
  plating: "Plating",
  legs: "Legs",
};

/**
 * Why a choice can't be taken now, in plain words, or null when it can.
 * Every event's second or first choice is always open in a sensible run;
 * when neither is, the screen offers "Move on".
 */
export function choiceBlock(
  run: RunState,
  id: EventId,
  index: number
): string | null {
  const choice = EVENTS[id].choices[index];
  if (!choice) return "No such choice";
  if (choice.hullCost > 0 && run.walker <= choice.hullCost) {
    return `Your Walker needs more than ${choice.hullCost} hull`;
  }
  for (const effect of choice.effects) {
    if (effect.kind === "upgrade") {
      const able = run.deck.some((c) =>
        upgradeTracks(c).includes(effect.track)
      );
      if (!able) {
        return `None of your mechs can take more ${TRACK_WORDS[effect.track]}`;
      }
    }
    if (effect.kind === "removeWeakest") {
      if (run.deck.length <= MIN_DECK) {
        return `Your deck can't go below ${MIN_DECK} cards`;
      }
      if (!weakestMech(run.deck)) return "You have no mechs to trade";
    }
    if (effect.kind === "module") {
      if (run.modules.length >= MODULE_IDS.length) {
        return "You have every module already";
      }
    }
  }
  return null;
}

/** Can any choice be taken? (If not, the screen offers "Move on".) */
export function hasOpenChoice(run: RunState, id: EventId): boolean {
  return EVENTS[id].choices.some((_, i) => choiceBlock(run, id, i) === null);
}

/**
 * Takes choice `index` of the event in progress: applies its cost and
 * effects to the Walker and the deck and records the outcome. `index` -1 is
 * "Move on", only when no choice can be taken. Anything else that can't be
 * taken leaves the run as it was.
 */
export function chooseEvent(run: RunState, index: number): RunState {
  const event = run.event;
  if (run.phase !== "event" || !event || event.outcome) return run;
  const def = EVENTS[event.id];
  if (index === -1) {
    if (hasOpenChoice(run, event.id)) return run;
    return {
      ...run,
      event: {
        ...event,
        outcome: {
          choice: -1,
          hullFrom: run.walker,
          hullTo: run.walker,
          maxHull: 0,
          added: [],
          removed: [],
          upgraded: null,
          then: "map",
        },
      },
    };
  }
  if (choiceBlock(run, event.id, index) !== null) return run;
  const choice = def.choices[index];
  const random = mulberry32(mixSeed(run.seed, run.stage, 9, index));
  let walker = run.walker - choice.hullCost;
  let walkerMax = run.walkerMax;
  let deck: DeckCard[] = run.deck;
  let nextCardId = run.nextCardId;
  const added: CardId[] = [];
  const removed: CardId[] = [];
  let upgraded: EventOutcome["upgraded"] = null;
  let then: EventOutcome["then"] = "map";
  for (const effect of choice.effects) {
    switch (effect.kind) {
      case "repair":
        walker = Math.min(walkerMax, walker + effect.amount);
        break;
      case "maxHull":
        walkerMax += effect.amount;
        walker += effect.amount;
        break;
      case "upgrade": {
        const able = deck.filter((c) =>
          upgradeTracks(c).includes(effect.track)
        );
        const card = able[Math.floor(random() * able.length)];
        if (!card) break;
        deck = deck.map((c) =>
          c.id === card.id ? { ...c, [effect.track]: c[effect.track] + 1 } : c
        );
        upgraded = { cardId: card.id, track: effect.track };
        break;
      }
      case "recruit": {
        const pool: readonly CardId[] =
          effect.pool === "mech"
            ? UNIT_IDS
            : effect.pool === "order"
              ? ORDER_IDS
              : [effect.pool];
        const unit = pool[Math.floor(random() * pool.length)];
        deck = [
          ...deck,
          { id: nextCardId, unit, guns: 0, plating: 0, legs: 0 },
        ];
        nextCardId += 1;
        added.push(unit);
        break;
      }
      case "removeWeakest": {
        const card = weakestMech(deck);
        if (!card) break;
        deck = deck.filter((c) => c.id !== card.id);
        removed.push(card.unit);
        break;
      }
      case "module":
        then = "module";
        break;
      case "skirmish":
        then = "battle";
        break;
    }
  }
  return {
    ...run,
    walker,
    walkerMax,
    deck,
    nextCardId,
    event: {
      ...event,
      outcome: {
        choice: index,
        hullFrom: run.walker,
        hullTo: walker,
        maxHull: walkerMax - run.walkerMax,
        added,
        removed,
        upgraded,
        then,
      },
    },
  };
}

/** The outcome's changes as short lines ("+1 Plating: Brawler"). */
export function outcomeLines(
  outcome: EventOutcome,
  deck: readonly DeckCard[]
): string[] {
  const lines: string[] = [];
  const hull = outcome.hullTo - outcome.hullFrom;
  if (outcome.maxHull > 0) lines.push(`Walker max hull +${outcome.maxHull}`);
  if (hull !== 0) {
    lines.push(`Walker ${hull > 0 ? "+" : "−"}${Math.abs(hull)} hull`);
  }
  if (outcome.upgraded) {
    const card = deck.find((c) => c.id === outcome.upgraded?.cardId);
    const name = card ? cardDef(card.unit).name : "a mech";
    lines.push(`+1 ${TRACK_WORDS[outcome.upgraded.track]}: ${name}`);
  }
  for (const unit of outcome.added) {
    lines.push(`New card: ${cardDef(unit).name}`);
  }
  for (const unit of outcome.removed) {
    lines.push(`Gone from your deck: ${cardDef(unit).name}`);
  }
  return lines;
}
