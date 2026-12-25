/**
 * Sends a battle record (0.81.0) as one anonymous `hpBattles` doc, through
 * the same REST commit and App Check header as gameEvents. Never throws,
 * and the game never waits for it: ./queue.ts keeps a record until it is in.
 */

import { isExcluded } from "@/lib/analytics/exclude";
import { newDocId } from "@/lib/analytics/gameSend";
import { LOCAL_HOSTS } from "@/lib/analytics/localHosts";
import { commitUrl } from "@/lib/analytics/send";
import type { KeyValueStorage } from "@/lib/analytics/storage";
import { isBot } from "@/lib/analytics/ua";
import { appCheckHeaders, type AppCheckAction } from "@/lib/firebase/appCheck";
import {
  firebaseConfig,
  isFirebaseConfigured,
  type FirebaseWebConfig,
} from "@/lib/firebase/config";
import { type BattleRecord, RETENTION_DAYS } from "./record";

export const BATTLES_COLLECTION = "hpBattles";

export interface RecordEnv {
  hostname: string;
  userAgent: string;
  webdriver: boolean;
  isProduction: boolean;
  isE2E: boolean;
  storage: KeyValueStorage | null;
}

/**
 * Whether this browser's battles are recorded: never in dev, e2e, on
 * localhost or for bots. The owner's are (tagged `owner`).
 */
export function canRecordBattles(env: RecordEnv): boolean {
  if (!env.isProduction || env.isE2E) return false;
  if (LOCAL_HOSTS.has(env.hostname)) return false;
  return !isBot(env.userAgent, env.webdriver);
}

/** A browser that signed in to /admin: Gentry's own games. */
export function isOwnerBrowser(storage: KeyValueStorage | null): boolean {
  return isExcluded(storage);
}

/** `day` (YYYY-MM-DD) plus `days`, as a UTC midnight timestamp. */
export function dayPlus(day: string, days: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString();
}

type Value =
  | { stringValue: string }
  | { integerValue: string }
  | { booleanValue: boolean }
  | { timestampValue: string }
  | { arrayValue: { values?: Value[] } };

function toValue(v: string | number | boolean | readonly string[]): Value {
  if (Array.isArray(v)) {
    return v.length
      ? { arrayValue: { values: v.map((s) => ({ stringValue: s })) } }
      : { arrayValue: {} };
  }
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return { integerValue: String(v) };
  return { stringValue: v as string };
}

/**
 * A Firestore REST `commit` that creates one hpBattles doc. `createdAt` is
 * the midnight of the record's `day` (the UTC day it is sent, which is all
 * the rules accept) and `expireAt` a year on (the TTL field): no finer time
 * is ever stored.
 */
export function buildBattleCommitBody(
  projectId: string,
  docId: string,
  record: BattleRecord
) {
  const fields: Record<string, Value> = {};
  for (const [key, value] of Object.entries(record)) {
    fields[key] = toValue(value as string | number | boolean | string[]);
  }
  fields.createdAt = { timestampValue: `${record.day}T00:00:00Z` };
  fields.expireAt = { timestampValue: dayPlus(record.day, RETENTION_DAYS) };
  return {
    writes: [
      {
        update: {
          name: `projects/${projectId}/databases/(default)/documents/${BATTLES_COLLECTION}/${docId}`,
          fields,
        },
        currentDocument: { exists: false },
      },
    ],
  };
}

interface SendOptions {
  config?: FirebaseWebConfig;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  docId?: string;
  getAppCheckHeaders?: (
    action: AppCheckAction
  ) => Promise<Record<string, string>>;
  timeoutMs?: number;
}

export const SEND_TIMEOUT_MS = 15_000;

/**
 * What became of a write:
 * - "sent": it is stored (now, or by an earlier try whose answer was lost);
 * - "refused": the server said no, and would again;
 * - "busy": too many requests, or the server failed: later;
 * - "unknown": no answer in time, or no network. It may be stored or not,
 *   so it is tried again under the same id.
 */
export type SendOutcome = "sent" | "refused" | "busy" | "unknown";

async function outcomeOf(response: Response): Promise<SendOutcome> {
  if (response.ok) return "sent";
  if (response.status === 409) {
    // The id is there already, or two writes met ("ABORTED").
    const body = (await response.json().catch(() => null)) as {
      error?: { status?: unknown };
    } | null;
    return body?.error?.status === "ALREADY_EXISTS" ? "sent" : "busy";
  }
  const isBusy =
    response.status === 429 ||
    response.status === 408 ||
    response.status >= 500;
  return isBusy ? "busy" : "refused";
}

/** Sends one record under `docId`; never throws. */
export async function sendBattleRecord(
  record: BattleRecord,
  {
    config = firebaseConfig,
    baseUrl,
    fetchImpl = fetch,
    docId = newDocId(),
    getAppCheckHeaders = (action) => appCheckHeaders(action),
    timeoutMs = SEND_TIMEOUT_MS,
  }: SendOptions = {}
): Promise<SendOutcome> {
  if (!isFirebaseConfigured(config)) return "refused";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(commitUrl(config, baseUrl), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(await getAppCheckHeaders("hp_battle")),
      },
      body: JSON.stringify(
        buildBattleCommitBody(config.projectId, docId, record)
      ),
      keepalive: true,
      signal: controller.signal,
    });
    return await outcomeOf(response);
  } catch {
    return "unknown";
  } finally {
    clearTimeout(timer);
  }
}
