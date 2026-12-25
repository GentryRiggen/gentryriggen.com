/**
 * Battle records waiting to be sent (0.95.0), so a battle finished offline
 * counts once there is a signal. Every record goes through here: kept
 * first, sent, then taken off.
 *
 * In its own localStorage key: not in the save, never in a cloud save, and
 * the first thing to go when the game's own save needs the room (./room.ts).
 * An entry keeps its document id from the first try, so sending it twice
 * (an answer that was lost, two tabs at once) can only ever make one doc.
 * Two tabs may also write the queue at the same moment and lose one
 * change: at worst a record is sent again under the same id, or a battle
 * goes unrecorded.
 */

import type { KeyValueStorage } from "@/lib/analytics/storage";
import { type BattleRecord, parseRecord } from "./record";
import { QUEUE_KEY } from "./room";
import type { SendOutcome } from "./send";

/** A long trip's battles; the oldest go first past either cap. */
export const MAX_WAITING = 100;
export const MAX_QUEUE_CHARS = 200_000;

/** The most one pass sends. */
export const PER_PASS = 5;

const MINUTE = 60_000;
/**
 * After a refusal, how long until the next try; refused once more than
 * this and the record is dropped. A day in all: a deploy puts the game up
 * before the rules, and a record sent as midnight passes is refused for its
 * day, so one refusal proves little.
 */
export const REFUSED_WAITS = [15 * MINUTE, 120 * MINUTE, 24 * 60 * MINUTE];
/** After "too many requests" or a server error. */
export const BUSY_WAIT = 10 * MINUTE;
const LONGEST_WAIT = Math.max(...REFUSED_WAITS, BUSY_WAIT);

export interface WaitingRecord {
  /** The document id, for good. */
  id: string;
  /** As played; its `day` is set again when it is sent. */
  record: BattleRecord;
  /** How many times the server has said no. */
  refused: number;
  /** Not before this (device ms); also the order of trying, 0 first. */
  next: number;
}

const ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 0;

/** What is waiting, oldest first; anything unreadable is left out. */
export function readQueue(storage: KeyValueStorage | null): WaitingRecord[] {
  try {
    const stored: unknown = JSON.parse(storage?.getItem(QUEUE_KEY) ?? "[]");
    if (!Array.isArray(stored)) return [];
    return stored.slice(-MAX_WAITING).flatMap((v: unknown) => {
      if (typeof v !== "object" || v === null) return [];
      const { id, record, refused, next } = v as Record<string, unknown>;
      const parsed = parseRecord(record);
      if (typeof id !== "string" || !ID_RE.test(id) || !parsed) return [];
      return [
        {
          id,
          record: parsed,
          refused: isCount(refused) ? refused : 0,
          next: isCount(next) ? next : 0,
        },
      ];
    });
  } catch {
    return [];
  }
}

/** False when it couldn't be written (what was stored stays). */
function writeQueue(
  storage: KeyValueStorage,
  entries: readonly WaitingRecord[]
): boolean {
  try {
    storage.setItem(QUEUE_KEY, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

/** Keeps a record under `id`; false when there is no room for it at all. */
export function enqueue(
  storage: KeyValueStorage | null,
  id: string,
  record: BattleRecord
): boolean {
  if (!storage) return false;
  const all = [...readQueue(storage), { id, record, refused: 0, next: 0 }];
  const sizes = all.map((entry) => JSON.stringify(entry).length + 1);
  let from = Math.max(0, all.length - MAX_WAITING);
  let chars = sizes.slice(from).reduce((sum, n) => sum + n, 2);
  while (chars > MAX_QUEUE_CHARS && from < all.length) chars -= sizes[from++];
  const kept = all.slice(from);
  if (kept.length === 0) return false;
  // Storage nearly full: this battle rather than the older ones.
  return writeQueue(storage, kept) || writeQueue(storage, kept.slice(-1));
}

/** Changes one entry as storage holds it now; null takes it off. */
function settle(
  storage: KeyValueStorage,
  id: string,
  change: (entry: WaitingRecord) => WaitingRecord | null
): void {
  const entries = readQueue(storage);
  // Sent by another tab, or dropped to make room: nothing to put back.
  if (!entries.some((entry) => entry.id === id)) return;
  const next = entries.flatMap((entry) => {
    const kept = entry.id === id ? change(entry) : entry;
    return kept ? [kept] : [];
  });
  writeQueue(storage, next);
}

/** The next to try, or null. A wait set by a clock since put back is over. */
function nextDue(
  storage: KeyValueStorage,
  now: number,
  tried: ReadonlySet<string>
): WaitingRecord | null {
  let first: WaitingRecord | null = null;
  for (const entry of readQueue(storage)) {
    const isDue = entry.next <= now || entry.next > now + LONGEST_WAIT;
    if (!isDue || tried.has(entry.id)) continue;
    if (!first || entry.next < first.next) first = entry;
  }
  return first;
}

export interface FlushDeps {
  storage: KeyValueStorage | null;
  now: () => number;
  send: (record: BattleRecord, id: string) => Promise<SendOutcome>;
  /** Asked before each send but the first: true stops the pass. */
  shouldStop?: () => boolean;
}

/**
 * Sends a few of the waiting records, one at a time and each at most once,
 * and stops at the first sign the network or the server is in trouble.
 * Resolves to whether it went well and more are due (try again shortly);
 * otherwise wait for the next event. Never throws.
 */
export async function flushQueue({
  storage,
  now,
  send,
  shouldStop = () => false,
}: FlushDeps): Promise<boolean> {
  if (!storage) return false;
  const tried = new Set<string>();
  while (tried.size < PER_PASS) {
    if (tried.size > 0 && shouldStop()) return false;
    const entry = nextDue(storage, now(), tried);
    if (!entry) return false;
    tried.add(entry.id);
    // The rules want the server's day, so it is the day it is sent.
    const day = new Date(now()).toISOString().slice(0, 10);
    let outcome: SendOutcome;
    try {
      outcome = await send({ ...entry.record, day }, entry.id);
    } catch {
      outcome = "unknown";
    }
    const at = now();
    settle(storage, entry.id, (e) => {
      if (outcome === "sent") return null;
      if (outcome === "unknown") return { ...e, next: at };
      if (outcome === "busy") return { ...e, next: at + BUSY_WAIT };
      if (e.refused >= REFUSED_WAITS.length) return null;
      return {
        ...e,
        refused: e.refused + 1,
        next: at + REFUSED_WAITS[e.refused],
      };
    });
    if (outcome === "unknown" || outcome === "busy") return false;
  }
  return nextDue(storage, now(), tried) !== null;
}
