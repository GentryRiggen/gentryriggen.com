/**
 * A game's save online: `players/{uid}/saves/{slug}`, over REST (no Firebase
 * SDK in the games). Only its owner, signed in by emailed link, may read or
 * write it (firestore.rules). A write carries the next `rev`, so a device
 * that is behind is refused rather than writing over a newer game, and
 * `build` (the game's version less its patch) keeps an older build from
 * writing over what a newer one saved. Nothing here throws.
 */

import { compressToBase64, decompressFromBase64 } from "lz-string";
import { firebaseConfig } from "../firebase/config";
import type { AuthSession } from "../leaderboard/auth";
import {
  type ClientDeps,
  commitUrl,
  documentsUrl,
  int,
} from "../leaderboard/client";
import { type CloudSlug, type SavedSlug, isCloudSlug } from "./games";
import { patiently } from "./link";

export interface CloudSave {
  /** The game's stored keys, as one text (`bundle.ts`). */
  data: string;
  rev: number;
  /** The newest build that has written it. */
  build: number;
  /** The last writes' ids: how a device whose answer was lost finds its own. */
  wrote: string;
  /** When it was last written (server time), or null. */
  at: number | null;
}

/** The most the rules take (a Firestore document holds 1 MiB in all). */
export const MAX_DATA = 900_000;
/** Ids are 8 letters and a space: the last 44 writes. */
const MAX_WROTE = 396;
/** A request that outlives the page may carry 64 KB. */
const MAX_KEEPALIVE = 60_000;
const DEFAULT_BASE_URL = "https://firestore.googleapis.com";

/** Saves are packed on the way up (JSON shrinks several times over). */
const PACKED = "lz:";

export function pack(text: string): string {
  return PACKED + compressToBase64(text);
}

/** The text `pack` was given; null when it can't be read. */
export function unpack(stored: string): string | null {
  if (!stored.startsWith(PACKED)) return stored;
  try {
    return decompressFromBase64(stored.slice(PACKED.length)) || null;
  } catch {
    return null;
  }
}

/** `major * 1000 + minor` of a version: 1.33.2 is 1033. */
export function buildOf(version: string): number {
  const [major, minor] = version.split(".").map(Number);
  return (major || 0) * 1000 + (minor || 0);
}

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

const docPath = (session: AuthSession, slug: SavedSlug) =>
  `players/${session.uid}/saves/${slug}`;

type Fields = Record<
  string,
  { stringValue?: unknown; integerValue?: unknown; timestampValue?: unknown }
>;

function parseDoc(fields: Fields | undefined): CloudSave | null {
  const stored = fields?.data?.stringValue;
  // Unreadable: an empty game, which this device's then goes over.
  const data = typeof stored === "string" ? (unpack(stored) ?? "") : null;
  const rev = Number(fields?.rev?.integerValue);
  const build = Number(fields?.build?.integerValue ?? 0);
  const wrote = fields?.wrote?.stringValue;
  const at = Date.parse(String(fields?.updatedAt?.timestampValue));
  return typeof data === "string" && Number.isInteger(rev)
    ? {
        data,
        rev,
        build: Number.isInteger(build) ? build : 0,
        wrote: typeof wrote === "string" ? wrote : "",
        at: Number.isFinite(at) ? at : null,
      }
    : null;
}

/** The account's save of `slug`; "none" when it has none; null when out of reach. */
export async function readCloudSave(
  session: AuthSession,
  slug: CloudSlug,
  deps: ClientDeps = {}
): Promise<CloudSave | "none" | null> {
  try {
    const config = deps.config ?? firebaseConfig;
    const base = documentsUrl(config, deps.baseUrl ?? DEFAULT_BASE_URL);
    const response = await fetchOf(deps)(
      `${base}/${docPath(session, slug)}?key=${config.apiKey}`,
      {
        headers: { ...(await deps.getAppCheckHeaders?.()), ...bearer(session) },
        cache: "no-store",
      }
    );
    if (response.status === 404) return "none";
    if (!response.ok) return null;
    const { fields } = (await response.json()) as { fields?: Fields };
    return parseDoc(fields);
  } catch {
    return null;
  }
}

/**
 * Puts `data` up as revision `rev` (1 for the first). "refused": the
 * account has moved on since, so read it again. `isLeaving`: the page is
 * being hidden, so the request must outlive it.
 */
export async function writeCloudSave(
  session: AuthSession,
  slug: CloudSlug,
  save: { data: string; rev: number; build: number; wrote: string },
  deps: ClientDeps = {},
  isLeaving = false
): Promise<"ok" | "refused" | "tooBig" | "error"> {
  try {
    const data = pack(save.data);
    if (data.length > MAX_DATA) return "tooBig";
    const config = deps.config ?? firebaseConfig;
    const body = JSON.stringify({
      writes: [
        {
          update: {
            name: `projects/${config.projectId}/databases/(default)/documents/${docPath(session, slug)}`,
            fields: {
              data: { stringValue: data },
              rev: int(save.rev),
              build: int(save.build),
              wrote: { stringValue: save.wrote },
            },
          },
          updateTransforms: [
            { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" },
          ],
          currentDocument: { exists: save.rev > 1 },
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

/** Deletes every game's save (a missing one is no failure). */
export async function deleteCloudSaves(
  session: AuthSession,
  slugs: readonly SavedSlug[],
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
        writes: slugs.map((slug) => ({
          delete: `projects/${config.projectId}/databases/(default)/documents/${docPath(session, slug)}`,
        })),
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * When each game was last saved to the account (the saves themselves are
 * not fetched). Null when out of reach.
 */
export async function listCloudSaves(
  session: AuthSession,
  deps: ClientDeps = {}
): Promise<Partial<Record<CloudSlug, number | null>> | null> {
  try {
    const config = deps.config ?? firebaseConfig;
    const base = documentsUrl(config, deps.baseUrl ?? DEFAULT_BASE_URL);
    const response = await fetchOf(deps)(
      `${base}/players/${session.uid}/saves?key=${config.apiKey}&pageSize=50&mask.fieldPaths=updatedAt`,
      {
        headers: { ...(await deps.getAppCheckHeaders?.()), ...bearer(session) },
        cache: "no-store",
      }
    );
    if (!response.ok) return null;
    const { documents } = (await response.json()) as {
      documents?: { name?: unknown; fields?: Fields }[];
    };
    const out: Partial<Record<CloudSlug, number | null>> = {};
    for (const doc of documents ?? []) {
      const slug = String(doc.name ?? "")
        .split("/")
        .pop();
      if (!isCloudSlug(slug)) continue;
      const at = Date.parse(String(doc.fields?.updatedAt?.timestampValue));
      out[slug] = Number.isFinite(at) ? at : null;
    }
    return out;
  } catch {
    return null;
  }
}

/**
 * When Hardpoint's game (its own document, `hpSaves/{uid}`) was last saved;
 * "none" when there is none; undefined when out of reach.
 */
export async function readHardpointSavedAt(
  session: AuthSession,
  deps: ClientDeps = {}
): Promise<number | null | "none" | undefined> {
  try {
    const config = deps.config ?? firebaseConfig;
    const base = documentsUrl(config, deps.baseUrl ?? DEFAULT_BASE_URL);
    const response = await fetchOf(deps)(
      `${base}/hpSaves/${session.uid}?key=${config.apiKey}&mask.fieldPaths=updatedAt`,
      {
        headers: { ...(await deps.getAppCheckHeaders?.()), ...bearer(session) },
        cache: "no-store",
      }
    );
    if (response.status === 404) return "none";
    if (!response.ok) return undefined;
    const { fields } = (await response.json()) as { fields?: Fields };
    const at = Date.parse(String(fields?.updatedAt?.timestampValue));
    return Number.isFinite(at) ? at : null;
  } catch {
    return undefined;
  }
}
