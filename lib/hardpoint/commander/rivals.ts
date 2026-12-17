/**
 * Rivals (0.27.0): what each commander remembers of your last fight, and
 * when they bring it up. Pure: the save keeps a `Rivals`, the entrance and
 * the chatter ask for a line, and every pick is a hash of the battle's
 * seed, so a reload says the same thing.
 */

import { cardDef } from "../battle/cards";
import { hitsTaken } from "../battle/hitLog";
import { mixSeed } from "../battle/rng";
import type { BattleEvent, BattleState, CardId, Side } from "../battle/types";
import { otherSide } from "../battle/view";
import type { CommanderId } from "./commanders";
import { RIVAL_VOICES, type RivalTopic } from "./rivalLines";

/**
 * What ended a battle: a card, the Walker's gun, an empty deck, an
 * Overdrive, or you giving up.
 */
export type Blow = CardId | (typeof OTHER_BLOWS)[number];

export const OTHER_BLOWS = ["gun", "emptyDeck", "overdrive", "gaveUp"] as const;

export interface Rival {
  /** Who won your last battle. */
  lastWinner: Side;
  /** How many `lastWinner` has won in a row, that one included. */
  streak: number;
  /** What ended it; null when nothing says. */
  blow: Blow | null;
  /** The round it ended in. */
  rounds: number;
  /** Your best chain against them, any battle (0.60.0). */
  bestChain?: number;
}

/** A commander you haven't fought since 0.27.0 has no entry. */
export type Rivals = Partial<Record<CommanderId, Rival>>;

function isOtherBlow(blow: Blow): blow is (typeof OTHER_BLOWS)[number] {
  return (OTHER_BLOWS as readonly string[]).includes(blow);
}

/**
 * What landed the final blow in one move: `events` are what applying it
 * to `before` gave. Null when they don't end the battle (or don't say).
 */
export function finalBlow(
  before: BattleState,
  events: readonly BattleEvent[]
): Blow | null {
  const win = events.find((e) => e.type === "win");
  if (!win) return null;
  const hits = hitsTaken(before, events, otherSide(win.side)).filter(
    (hit) => hit.victim === "walker"
  );
  const source = hits[hits.length - 1]?.source;
  switch (source?.kind) {
    case "mech":
      return source.unit;
    case "order":
      return source.card;
    case "gun":
      return "gun";
    case "overdrive":
      return "overdrive";
    default:
      return null;
  }
}

/** `rivals` with one more battle against `id` in. */
export function remember(
  rivals: Rivals,
  id: CommanderId,
  fight: {
    isWin: boolean;
    blow: Blow | null;
    rounds: number;
    /** Your longest chain of the battle, if you made one. */
    chain?: number;
  }
): Rivals {
  const before = rivals[id];
  const lastWinner: Side = fight.isWin ? "player" : "enemy";
  const bestChain = Math.max(before?.bestChain ?? 0, fight.chain ?? 0);
  return {
    ...rivals,
    [id]: {
      ...before,
      lastWinner,
      streak: before?.lastWinner === lastWinner ? before.streak + 1 : 1,
      blow: fight.blow,
      rounds: fight.rounds,
      ...(bestChain > 0 ? { bestChain } : {}),
    },
  };
}

/** From this many in a row, the streak itself is worth a line. */
export const STREAK = 3;
/** A chain this long against them is one they still talk about. */
export const BIG_CHAIN = 4;
/** Between the fights they always mention, they mention one this often. */
export const MENTION_RATE = 0.65;

const SALT = {
  mention: 0x51a1,
  topic: 0x51a2,
  line: 0x51a3,
  again: 0x51a4,
  chain: 0x51a5,
};

const chance = (hash: number, rate: number) => hash / 0x100000000 < rate;

const NUMBERS =
  "zero one two three four five six seven eight nine ten eleven twelve".split(
    " "
  );

const numberWord = (n: number) => NUMBERS[n] ?? String(n);

/** "a Militia", "an Artillery", "an EMP". */
export function withArticle(card: CardId): string {
  const { name } = cardDef(card);
  return `${/^[AEIOU]/.test(name) ? "an" : "a"} ${name}`;
}

/** Fills a line's blanks; a blank that opens a sentence gets a capital. */
export function fillLine(
  line: string,
  facts: { card?: CardId; rounds?: number; streak?: number }
): string {
  const { card, rounds, streak } = facts;
  const filled: Record<string, string> = {
    ...(card ? { card: cardDef(card).name, "a card": withArticle(card) } : {}),
    ...(rounds !== undefined ? { rounds: numberWord(rounds) } : {}),
    ...(streak !== undefined ? { streak: numberWord(streak) } : {}),
  };
  return line.replace(/\{([a-z ]+)\}/g, (whole, blank: string, at: number) => {
    const word = filled[blank];
    if (word === undefined) return whole;
    const isOpening = at === 0 || /[.!?] $/.test(line.slice(0, at));
    return isOpening ? word.charAt(0).toUpperCase() + word.slice(1) : word;
  });
}

/** What there is to say about how the last fight ended. */
function topicOf({ lastWinner, blow }: Rival): RivalTopic {
  const isTheirs = lastWinner === "enemy";
  if (blow === "gaveUp") return "gaveUp";
  if (blow === "emptyDeck")
    return isTheirs ? "wonByEmptyDeck" : "lostByEmptyDeck";
  if (blow === "overdrive")
    return isTheirs ? "wonByOverdrive" : "lostByOverdrive";
  // The gun can't reach a Walker today: the plain lines cover it.
  if (blow === null || blow === "gun") return isTheirs ? "won" : "lost";
  return isTheirs ? "wonByCard" : "lostByCard";
}

/**
 * How they greet you when they bring the last fight up, or null for their
 * usual opener. Always the first time after the winner changed and when a
 * streak reaches `STREAK`; otherwise often.
 */
export function rivalLine(
  id: CommanderId,
  rival: Rival | undefined,
  seed: number
): string | null {
  if (!rival) return null;
  const { streak, blow, rounds } = rival;
  const isFresh = streak === 1 || streak === STREAK;
  if (!isFresh && !chance(mixSeed(seed, SALT.mention), MENTION_RATE)) {
    return null;
  }
  const isAboutStreak =
    streak === STREAK ||
    (streak > STREAK && chance(mixSeed(seed, SALT.topic), 0.5));
  const isAboutChain =
    !isFresh &&
    (rival.bestChain ?? 0) >= BIG_CHAIN &&
    chance(mixSeed(seed, SALT.chain), 0.35);
  const topic: RivalTopic = isAboutChain
    ? "bigChain"
    : isAboutStreak
      ? rival.lastWinner === "enemy"
        ? "wonStreak"
        : "lostStreak"
      : topicOf(rival);
  // "One rounds" is no line at all.
  const lines = RIVAL_VOICES[id][topic].filter(
    (line) => rounds > 1 || !line.includes("{rounds}")
  );
  const line = lines[mixSeed(seed, SALT.line) % lines.length];
  return fillLine(line, {
    card: blow && !isOtherBlow(blow) ? blow : undefined,
    rounds,
    streak,
  });
}

/** The card of yours that beat them last time, if a card did. */
export function grudgeCard(rival: Rival | undefined): CardId | null {
  if (!rival || rival.lastWinner !== "player" || !rival.blow) return null;
  return isOtherBlow(rival.blow) ? null : rival.blow;
}

/**
 * Did these events put your `card` face-up on the table? A face-down mech
 * counts once it is turned up; one they still can't see never does.
 */
export function showsCard(
  events: readonly BattleEvent[],
  card: CardId
): boolean {
  return events.some(
    (e) =>
      (e.type === "reveal" && e.side === "player" && e.unit === card) ||
      (e.type === "order" && e.side === "player" && e.card.unit === card)
  );
}

/** What they say when that card turns up again. */
export function grudgeLine(
  id: CommanderId,
  card: CardId,
  seed: number
): string {
  const lines = RIVAL_VOICES[id].again;
  return fillLine(lines[mixSeed(seed, SALT.again) % lines.length], { card });
}
