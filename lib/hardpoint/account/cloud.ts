/**
 * A player's game online: `hpSaves/{uid}`, over REST. Only its owner may read
 * or write it (firestore.rules). A write carries the next `rev`, so a device
 * that is behind is refused rather than writing over a newer game. Nothing
 * here throws.
 */

import { firebaseConfig } from "../../firebase/config";
import type { AuthSession } from "../../leaderboard/auth";
import {
  type ClientDeps,
  commitUrl,
  documentsUrl,
  int,
} from "../../leaderboard/client";
import { HARDPOINT_VERSION } from "../version";
import { patiently } from "../../account/link";

/** What is kept online, as localStorage holds it. */
export interface Kept {
  save: string;
  /** The Duels record (its own key on the device). */
  duels: string;
}

/**
 * This build, less its patch number (0.54.2 is 54). New cards and tree ids
 * ship without a new save schema, and an older build drops the ones it
 * doesn't know, so it must not write over a game a newer one has written.
 */
export const BUILD = (() => {
  const [major, minor] = HARDPOINT_VERSION.split(".").map(Number);
  return major * 1000 + minor;
})();

export interface CloudSave extends Kept {
  rev: number;
  /** The newest `BUILD` that has written it. */
  build: number;
  /** The last writes' ids: how a device whose answer was lost finds its own. */
  wrote: string;
  /** When it was last written (server time), or null. */
  at: number | null;
}

/** The most the rules take. A long battle's save is about 20,000. */
export const MAX_SAVE = 200_000;
export const MAX_DUELS = 20_000;
/** Ids are 8 letters and a space: the last 44 writes. */
const MAX_WROTE = 396;
/** A request that outlives the page may carry 64 KB. */
const MAX_KEEPALIVE = 60_000;
const DEFAULT_BASE_URL = "https://firestore.googleapis.com";

export const newWriteId = (): string =>
  Math.random().toString(36).slice(2, 10).padEnd(8, "0");

/** `wrote` with one more, the oldest dropped. */
export const withWrite = (wrote: string, id: string): string =>
  `${wrote}${id} `.slice(-MAX_WROTE);

const bearer = (session: AuthSession) => ({
  Authorization: `Bearer ${session.idToken}`,
});

const fetchOf = (deps: ClientDeps) =>
  patiently(deps.fetchImpl ?? ((...args) => fetch(...args)));

/** The account's game; "none" when it has none; null when out of reach. */
export async function readCloud(
  session: AuthSession,
  deps: ClientDeps = {}
): Promise<CloudSave | "none" | null> {
  try {
    const config = deps.config ?? firebaseConfig;
    const base = documentsUrl(config, deps.baseUrl ?? DEFAULT_BASE_URL);
    const response = await fetchOf(deps)(
      `${base}/hpSaves/${session.uid}?key=${config.apiKey}`,
      {
        headers: { ...(await deps.getAppCheckHeaders?.()), ...bearer(session) },
        cache: "no-store",
      }
    );
    if (response.status === 404) return "none";
    if (!response.ok) return null;
    const { fields } = (await response.json()) as {
      fields?: Record<
        string,
        {
          stringValue?: unknown;
          integerValue?: unknown;
          timestampValue?: unknown;
        }
      >;
    };
    const save = fields?.save?.stringValue;
    const duels = fields?.duels?.stringValue;
    const rev = Number(fields?.rev?.integerValue);
    const build = Number(fields?.build?.integerValue ?? 0);
    const wrote = fields?.wrote?.stringValue;
    const at = Date.parse(String(fields?.updatedAt?.timestampValue));
    return typeof save === "string" &&
      typeof duels === "string" &&
      Number.isInteger(rev)
      ? {
          save,
          duels,
          rev,
          build: Number.isInteger(build) ? build : 0,
          wrote: typeof wrote === "string" ? wrote : "",
          at: Number.isFinite(at) ? at : null,
        }
      : null;
  } catch {
    return null;
  }
}

/**
 * Puts `kept` up as revision `rev` (1 for the first), `wrote` listing its id. "refused": the account
 * has moved on since, so read it again. `isLeaving`: the page is being
 * hidden, so the request must outlive it.
 */
export async function writeCloud(
  session: AuthSession,
  kept: Kept,
  rev: number,
  wrote: string,
  deps: ClientDeps = {},
  isLeaving = false
): Promise<"ok" | "refused" | "error"> {
  try {
    if (kept.save.length > MAX_SAVE || kept.duels.length > MAX_DUELS)
      return "error";
    const config = deps.config ?? firebaseConfig;
    const body = JSON.stringify({
      writes: [
        {
          update: {
            name: `projects/${config.projectId}/databases/(default)/documents/hpSaves/${session.uid}`,
            fields: {
              save: { stringValue: kept.save },
              duels: { stringValue: kept.duels },
              rev: int(rev),
              build: int(BUILD),
              wrote: { stringValue: wrote },
            },
          },
          updateTransforms: [
            { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" },
          ],
          currentDocument: { exists: rev > 1 },
        },
      ],
    });
    const response = await fetchOf(deps)(commitUrl(config, deps.baseUrl), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(await deps.getAppCheckHeaders?.()),
        ...bearer(session),
      },
      body,
      keepalive: isLeaving && body.length < MAX_KEEPALIVE,
    });
    if (response.ok) return "ok";
    // 403: the rules; 404 and 409: it isn't there, or is there already.
    return [403, 404, 409].includes(response.status) ? "refused" : "error";
  } catch {
    return "error";
  }
}

export async function deleteCloud(
  session: AuthSession,
  deps: ClientDeps = {}
): Promise<boolean> {
  try {
    const config = deps.config ?? firebaseConfig;
    const response = await fetchOf(deps)(commitUrl(config, deps.baseUrl), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(await deps.getAppCheckHeaders?.()),
        ...bearer(session),
      },
      body: JSON.stringify({
        writes: [
          {
            delete: `projects/${config.projectId}/databases/(default)/documents/hpSaves/${session.uid}`,
          },
        ],
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
