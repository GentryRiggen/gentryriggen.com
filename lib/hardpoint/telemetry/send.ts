/**
 * Sends a battle record (0.81.0) as one anonymous `hpBattles` doc, through
 * the same REST commit and App Check header as gameEvents. Fire-and-forget:
 * never throws, never waits on anything the game needs.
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
 * the record's UTC midnight and `expireAt` a year on (the TTL field): no
 * finer time is ever stored.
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
}

/** Resolves to whether the write was accepted; never throws. */
export async function sendBattleRecord(
  record: BattleRecord,
  {
    config = firebaseConfig,
    baseUrl,
    fetchImpl = fetch,
    docId = newDocId(),
    getAppCheckHeaders = (action) => appCheckHeaders(action),
  }: SendOptions = {}
): Promise<boolean> {
  if (!isFirebaseConfigured(config)) return false;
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
    });
    return response.ok;
  } catch {
    return false;
  }
}
