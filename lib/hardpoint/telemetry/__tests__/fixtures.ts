/**
 * Test helpers: real battles, played by bots and recorded the way the game
 * records them (Battle.tsx's `play`: every move through `apply` and
 * `logMove`, the turns noted by `withBattle`). Never imported by the game.
 */

import { logMove, NO_LOG } from "../../battle/battleLog";
import { apply } from "../../battle/engine";
import { aiBot, type Bot } from "../../battle/testing/bots";
import type { BattleState, FactionId } from "../../battle/types";
import type { CommanderId } from "../../commander/commanders";
import { STARTER_BY_FACTION } from "../../deck/presets";
import {
  commanderMove,
  type Match,
  matchCommander,
  startMatch,
} from "../../match";
import { withBattle } from "../../retry";
import { type BattleRecord, buildRecord, type RecordContext } from "../record";
import { replaysTo } from "../replay";

/** The commander of `match`, as sharp as it says. */
export const commanderOf =
  (match: Match): Bot =>
  (s) =>
    commanderMove(s, matchCommander(match));

/** Plays `match` on until it ends, `maxMoves` pass or `stopAt` says. */
export function playOn(
  match: Match,
  bots: Record<"player" | "enemy", Bot>,
  {
    maxMoves = 3000,
    stopAt,
  }: { maxMoves?: number; stopAt?: (s: BattleState) => boolean } = {}
): Match {
  let m: Match = { ...match, log: match.log ?? NO_LOG };
  for (let i = 0; i < maxMoves && !m.battle.winner; i += 1) {
    if (stopAt?.(m.battle)) break;
    const before = m.battle;
    const action = bots[before.active](before);
    const result = apply(before, action);
    const log = logMove(m.log ?? NO_LOG, {
      best: null,
      hits: [],
      round: before.round,
      played: { before, action, events: result.events },
    });
    m = withBattle({ ...m, log }, result.state);
  }
  return m;
}

interface PlayedOptions {
  seed?: number;
  you?: FactionId;
  commander?: CommanderId;
  context?: Partial<RecordContext>;
}

/** A finished Practice battle with your starter, as its record. */
export function playedRecord(options: PlayedOptions = {}): BattleRecord {
  return recorded(options);
}

/** A Practice battle given up in round 3, as its record. */
export function givenUpRecord(options: PlayedOptions = {}): BattleRecord {
  return recorded(options, (s) => s.round >= 3);
}

function recorded(
  { seed = 7, you = "brass", commander = "rook", context = {} }: PlayedOptions,
  stopAt?: (s: BattleState) => boolean
): BattleRecord {
  const start = startMatch(
    seed,
    commander,
    you,
    STARTER_BY_FACTION[you].cards,
    you
  );
  const done = playOn(
    start,
    { player: aiBot, enemy: commanderOf(start) },
    { stopAt }
  );
  const record = buildRecord(
    done,
    {
      mode: "practice",
      rank: -1,
      commander,
      build: "0.81.0",
      day: new Date().toISOString().slice(0, 10),
      owner: false,
      ...context,
    },
    replaysTo
  );
  if (!record?.ok) throw new Error("the test battle didn't record");
  return record;
}
