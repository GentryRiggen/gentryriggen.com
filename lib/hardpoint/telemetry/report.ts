/**
 * The one call the game makes when a battle ends (0.81.0): records the
 * battle in progress, if it can be played again, keeps it in the queue
 * (0.95.0) and sends it in the background. Never throws, never blocks: the
 * work runs after the screen has moved on. `flushRecords` sends what a lost
 * signal left waiting (components/hardpoint/useWaitingRecords.ts says when).
 */

import { newDocId } from "@/lib/analytics/gameSend";
import { safeLocalStorage } from "@/lib/analytics/storage";
import { draftFoe } from "../draft/run";
import { type DuelFoe } from "../duel/deck";
import type { Match } from "../match";
import type { SaveData } from "../save";
import { HARDPOINT_VERSION } from "../version";
import { enqueue, flushQueue } from "./queue";
import { type BattleRecord, buildRecord, type RecordContext } from "./record";
import { replaysTo } from "./replay";
import {
  canRecordBattles,
  isOwnerBrowser,
  type RecordEnv,
  sendBattleRecord,
} from "./send";

/**
 * Who and where, from the save: the mode, the rank the opponent played
 * at, and who they were. Null for a battle that isn't a record's kind.
 */
export function contextOf(
  save: SaveData,
  match: Match,
  duelFoe: DuelFoe | null,
  base: Pick<RecordContext, "build" | "day" | "owner">
): RecordContext | null {
  if (duelFoe) {
    return {
      ...base,
      mode: "duel",
      rank: duelFoe.rank,
      commander: duelFoe.id === null ? "house" : "duel",
    };
  }
  switch (match.mode) {
    case "ranked": {
      const ladder = match.ladder ?? save.career.first;
      const rank = ladder ? save.career.ladders[ladder].rank : -1;
      return { ...base, mode: "ranked", rank, commander: match.commander };
    }
    case "practice":
      return {
        ...base,
        mode: "practice",
        rank: -1,
        commander: match.commander,
      };
    case "drill":
      return {
        ...base,
        mode: "training",
        rank: -1,
        commander: match.commander,
      };
    // The Scrapyard (0.96.0): the run still stands at the wins this fight's
    // opponent was picked by.
    case "draft": {
      const { run } = save.draft;
      if (!run) return null;
      return {
        ...base,
        mode: "draft",
        rank: draftFoe(run).rank,
        commander: match.commander,
      };
    }
    default:
      return null;
  }
}

/** The record of the battle in progress in `save`, checked by replay. */
export function recordOf(
  save: SaveData,
  duelFoe: DuelFoe | null,
  base: Pick<RecordContext, "build" | "day" | "owner">
): BattleRecord | null {
  const { match } = save;
  if (!match) return null;
  const context = contextOf(save, match, duelFoe, base);
  return context ? buildRecord(match, context, replaysTo) : null;
}

function browserEnv(): RecordEnv | null {
  if (typeof window === "undefined") return null;
  return {
    hostname: window.location.hostname,
    userAgent: navigator.userAgent,
    webdriver: navigator.webdriver === true,
    isProduction: process.env.NODE_ENV === "production",
    isE2E: process.env.NEXT_PUBLIC_E2E === "1",
    storage: safeLocalStorage(),
  };
}

/** Battles already sent this page load (a double tap ends one twice). */
const sent = new Set<string>();

/**
 * Records the battle in progress in `save`, which has just ended. Call it
 * before the save moves on (the match is read now; the rest happens later).
 */
export function reportBattle(save: SaveData, duelFoe: DuelFoe | null): void {
  try {
    const env = browserEnv();
    if (!env || !canRecordBattles(env) || !save.match) return;
    const match = save.match;
    const key = `${match.battle.seed}:${match.log?.acts?.length ?? -1}`;
    if (sent.has(key)) return;
    sent.add(key);
    const owner = isOwnerBrowser(env.storage);
    const day = new Date().toISOString().slice(0, 10);
    window.setTimeout(() => {
      try {
        const record = recordOf(save, duelFoe, {
          build: HARDPOINT_VERSION,
          day,
          owner,
        });
        if (!record) return;
        const id = newDocId();
        if (enqueue(env.storage, id, record)) void flushRecords(true);
        // No room to keep it: one try, as before the queue.
        else void sendBattleRecord(record, { docId: id });
      } catch {
        // Telemetry must never break the game.
      }
    }, 0);
  } catch {
    // Telemetry must never break the game.
  }
}

/** A battle is being played: nothing in the background competes with it. */
let isHeld = false;
export function holdRecords(held: boolean): void {
  isHeld = held;
}

let flushing: Promise<boolean> | null = null;

/**
 * Sends a few of the waiting records, unless a battle is on (`isJustEnded`:
 * one has just ended, and its own record goes at once). Resolves to whether
 * more could go shortly. One pass at a time. Never throws; sends nothing
 * where nothing is recorded (dev, e2e, localhost, bots), nor offline.
 */
export function flushRecords(isJustEnded = false): Promise<boolean> {
  flushing ??= (async () => {
    const env = browserEnv();
    if (!env || !canRecordBattles(env)) return false;
    if (navigator.onLine === false || (isHeld && !isJustEnded)) return false;
    return flushQueue({
      storage: env.storage,
      now: Date.now,
      send: (record, docId) => sendBattleRecord(record, { docId }),
      shouldStop: () => isHeld,
    });
  })()
    .catch(() => false)
    .finally(() => {
      flushing = null;
    });
  return flushing;
}
