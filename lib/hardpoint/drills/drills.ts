/**
 * Training by salvage (0.49.0, docs/superpowers/specs/
 * 2026-12-15-hardpoint-salvage-training-design.md): four lessons, then
 * Graduation. Each lesson is one enemy habit in up to three short fights
 * against the same commander: the problem, the same fight again with a card
 * off the wreckage, and a twist. Your deck grows by what you pull out.
 *
 * Nothing here is ever shown as advice: a lesson has a name and its
 * commander's taunts, and what it teaches lives only in the comments.
 * The fights themselves are data (./lessons.ts); `drillMatch` builds one.
 */

import { RULES, cardDef } from "../battle/cards";
import { newBattle } from "../battle/engine";
import { mixSeed, mulberry32, shuffle } from "../battle/rng";
import type { CardId, FactionId } from "../battle/types";
import { type CommanderId, commanderById } from "../commander/commanders";
import { STARTER_BY_FACTION } from "../deck/presets";
import type { Match } from "../match";
import { COUNTERED_BY } from "../ranked/career";
import { LIEUTENANTS } from "../ranked/ranks";
import {
  type FightSetup,
  GRADUATION,
  LESSONS,
  SWITCHED,
  type LessonDef,
  type LessonId,
  PLAIN_DECK,
} from "./lessons";
import type { DrillProgress, LessonStage } from "./progress";

export type DrillId = LessonId | "graduation";

export const DRILL_IDS: readonly DrillId[] = [
  ...LESSONS.map((lesson) => lesson.id),
  "graduation",
];

/** The lessons, without Graduation. */
export const LESSON_COUNT = LESSONS.length;
/** Every step of training (the last is Graduation). */
export const DRILL_COUNT = DRILL_IDS.length;

/** What gives when a fight keeps beating you (tested in lessons.sim). */
export const EASING = {
  /** The first loss in a row at a fight changes nothing. */
  freeLosses: 1,
  /** Each one after it: the hull you knocked off stays off. */
  hullPerLoss: 2,
  /** Their Walker is never worse off than this. */
  minHull: 1,
  /** And scrap from the wreckage goes on your Walker as plate. */
  platePerLoss: 3,
  maxPlate: 15,
  /** After this many losses in a row their mechs stop being replaced... */
  fullDeckLosses: 2,
  /** ...this many fewer each time... */
  cardsPerLoss: 3,
  /** ...down to this many in their deck. */
  minCards: 2,
} as const;

/** "The Wall", "Graduation". */
export function drillName(index: number): string {
  return LESSONS[index]?.name ?? "Graduation";
}

/** "Lesson 2: The Wall". */
export function drillTitle(index: number): string {
  const lesson = LESSONS[index];
  return lesson ? `Lesson ${index + 1}: ${lesson.name}` : "Graduation";
}

/** What a fight of a lesson is called on its title card. */
export const STAGE_NAMES: Readonly<Record<LessonStage, string>> = {
  problem: "First fight",
  rematch: "Rematch",
  twist: "New plan",
  switch: "Switch sides",
};

/** A fight's title card: "Lesson 2: The Wall", "The Wall: rematch". */
export function fightTitle(index: number, stage?: LessonStage): string {
  return stage && stage !== "problem" && index < LESSON_COUNT
    ? `${drillName(index)}: ${STAGE_NAMES[stage].toLowerCase()}`
    : drillTitle(index);
}

/** Your nemesis to start with: the faction that counters yours. */
export function nemesisOf(faction: FactionId): FactionId {
  return COUNTERED_BY[faction];
}

/** Who runs lesson `index` for a player of `faction`. */
export function drillCommander(index: number, faction: FactionId): CommanderId {
  return LESSONS[index]?.commander ?? LIEUTENANTS[nemesisOf(faction)];
}

/** What its commander says on the title card. */
export function drillTaunt(
  index: number,
  faction: FactionId,
  stage: LessonStage = "problem"
): string {
  if (stage === "switch") return SWITCHED.taunt;
  return (
    LESSONS[index]?.taunts[stage] ??
    commanderById(drillCommander(index, faction)).taunt
  );
}

/** Copies of the card a lesson bolts on; one you swapped out leaves one. */
const BOLTED_COPIES = 2;

/**
 * Your deck in lesson `index`: the plain cards you start with and what
 * every wreckage up to this one gave you.
 */
export function trainingDeck(
  faction: FactionId,
  salvage: DrillProgress["salvage"],
  index: number
): CardId[] {
  const out = [...PLAIN_DECK[faction]];
  for (const picks of salvage.slice(0, index + 1)) {
    picks.forEach((card, i) => {
      const copies = i === picks.length - 1 ? BOLTED_COPIES : 1;
      for (let n = 0; n < copies; n += 1) out.push(card);
    });
  }
  return out;
}

/**
 * The three cards in lesson `index`'s wreckage: the answer, half of one and
 * no answer, in an order that says nothing. A card you salvaged in an
 * earlier lesson gives its place to the next of the spares.
 */
export function wreckage(
  faction: FactionId,
  salvage: DrillProgress["salvage"],
  index: number
): CardId[] {
  const lesson = LESSONS[index];
  if (!lesson) return [];
  const { answer, others } = lesson.salvage[faction];
  const have = salvage.slice(0, index).flat();
  const rest = others.filter((id) => !have.includes(id)).slice(0, 2);
  return shuffle(
    [answer, ...rest],
    mulberry32(mixSeed(index, faction.length, faction.charCodeAt(0)))
  );
}

/** Both Walkers' hulls in `fight` after `losses` in a row at it. */
export function easedHulls(
  fight: Pick<FightSetup, "yourHull" | "theirHull">,
  losses: number
): { yours: number; theirs: number } {
  const { freeLosses, hullPerLoss, minHull, platePerLoss, maxPlate } = EASING;
  const counted = Math.max(0, losses - freeLosses);
  const { yourHull, theirHull } = fight;
  return {
    yours: yourHull + Math.min(maxPlate, counted * platePerLoss),
    theirs: Math.max(
      Math.min(theirHull, minHull),
      theirHull - counted * hullPerLoss
    ),
  };
}

/**
 * The deck they bring to `fight` after `losses` in a row at it. A crowd in
 * every lane beats a simple player however little hull stands behind it, so
 * in the end there is less of a crowd: the card they have most of goes
 * first (the fight stays the same kind of fight).
 */
export function easedDeck(
  { deck: whole }: Pick<FightSetup, "deck">,
  losses: number
): CardId[] {
  const { fullDeckLosses, cardsPerLoss, minCards } = EASING;
  let gone = Math.max(0, losses - fullDeckLosses) * cardsPerLoss;
  const deck = [...whole];
  const copies = (id: CardId) => deck.filter((c) => c === id).length;
  for (; gone > 0 && deck.length > minCards; gone -= 1) {
    const most = deck.reduce((a, b) => (copies(b) > copies(a) ? b : a));
    deck.splice(deck.lastIndexOf(most), 1);
  }
  return deck;
}

/** A mech you can put down with `power` to spend. */
function opensOn(id: CardId, power: number): boolean {
  const def = cardDef(id);
  return def.kind === "mech" && def.cost <= power;
}

/**
 * Your training deck, shuffled for `seed`, top first: the card you just
 * bolted on is in your first hand and its twin comes with your next one,
 * so a rematch is always about it. The hand always holds mechs to spend
 * your whole first turn's power on, if the deck does.
 */
export function dealt(
  deck: readonly CardId[],
  bolted: CardId | null,
  seed: number
): CardId[] {
  const random = mulberry32((seed ^ 0x2f6e2b1) >>> 0);
  const rest = shuffle(deck, random);
  const take = (wanted: (id: CardId) => boolean): CardId[] => {
    const at = rest.findIndex(wanted);
    return at < 0 ? [] : rest.splice(at, 1);
  };
  const isBolted = (id: CardId) => id === bolted;
  const first = take(isBolted);
  const second = take(isBolted);
  const hand = [...first];
  let toSpend: number = RULES.startPower;
  for (let i = 0; i < RULES.startPower && toSpend > 0; i += 1) {
    const ready = hand.slice(i).find((id) => opensOn(id, toSpend));
    const opener = ready ?? take((id) => opensOn(id, toSpend))[0];
    if (!opener) break;
    if (!ready) hand.push(opener);
    toSpend -= cardDef(opener).cost;
  }
  hand.push(...rest.splice(0, 4 - hand.length));
  const next = [...second, ...rest.splice(0, 4 - second.length)];
  return [...hand, ...shuffle(next, random), ...rest];
}

function fightOf(
  lesson: LessonDef,
  faction: FactionId,
  stage: LessonStage
): FightSetup {
  if (stage === "switch") return SWITCHED;
  // The rematch is the same fight: only your deck has changed.
  return lesson.fights[faction][stage === "twist" ? "twist" : "problem"];
}

/** Which fight, and what you bring to it. */
export interface DrillFight {
  stage?: LessonStage;
  salvage?: DrillProgress["salvage"];
  losses?: number;
}

/**
 * Lesson `index` for a player of `faction`, as a match. Graduation
 * (the last) plays your whole starter against your nemesis's lieutenant,
 * mixing two of the habits you have met. No Overdrive in training, and
 * both sides start even (0.52.0): an empty board, the same cards and the
 * same power each turn.
 */
export function drillMatch(
  seed: number,
  index: number,
  faction: FactionId,
  { stage = "problem", salvage = [], losses = 0 }: DrillFight = {}
): Match {
  const at = Math.max(0, Math.min(DRILL_COUNT - 1, index));
  const commander = drillCommander(at, faction);
  const them = commanderById(commander);
  const lesson = LESSONS[at];
  const fight = lesson
    ? fightOf(lesson, faction, stage)
    : GRADUATION[nemesisOf(faction)];
  const isSwitched = lesson !== undefined && stage === "switch";
  const flown = isSwitched ? SWITCHED.faction : faction;
  const mine = isSwitched
    ? SWITCHED.yours
    : lesson
      ? trainingDeck(faction, salvage, at)
      : STARTER_BY_FACTION[faction].cards;
  const picks =
    lesson && stage !== "problem" && !isSwitched ? (salvage[at] ?? []) : [];
  const hulls = easedHulls(fight, losses);
  const decks = {
    player: dealt(mine, picks[picks.length - 1] ?? null, seed),
    enemy: easedDeck(fight, losses),
  };
  return {
    commander,
    slot: flown,
    mode: "drill",
    drill: at,
    ...(lesson ? { stage } : {}),
    noise: fight.noise,
    decks,
    battle: newBattle(seed >>> 0, {
      decks,
      factions: {
        player: flown,
        enemy: fight.hasTrait ? them.faction : null,
      },
      walkerHull: { player: hulls.yours, enemy: hulls.theirs },
      ordered: { player: true },
      noOverdrive: true,
      evenStart: true,
    }),
  };
}

/** What losing a fight over and over has done to it. */
export interface WornFight {
  yours: number;
  theirs: number;
  /** Cards left in their deck, once it has shrunk. */
  cards: number | null;
}

/** The next fight, if losing it has changed it (null while it hasn't). */
export function wornFight(
  progress: DrillProgress,
  faction: FactionId
): WornFight | null {
  const lesson = LESSONS[progress.cleared];
  const fight = lesson
    ? fightOf(lesson, faction, progress.stage)
    : GRADUATION[nemesisOf(faction)];
  const hulls = easedHulls(fight, progress.losses);
  if (hulls.yours === fight.yourHull) return null;
  const deck = easedDeck(fight, progress.losses);
  return {
    ...hulls,
    cards: deck.length < fight.deck.length ? deck.length : null,
  };
}

/** The next fight of someone's training. */
export function nextDrillMatch(
  seed: number,
  progress: DrillProgress,
  faction: FactionId
): Match {
  return drillMatch(seed, progress.cleared, faction, progress);
}
