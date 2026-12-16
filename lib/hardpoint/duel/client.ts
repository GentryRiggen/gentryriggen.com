/**
 * Hardpoint duels against Firestore, over REST (no SDK in the game; the
 * pattern of lib/flamelings/online/client.ts). Nothing here throws, and
 * nothing read is trusted: decks go through `parseSharedDeck`.
 *
 * Reading opponents needs no account, so a player who doesn't share leaves
 * nothing behind. Writing uses an anonymous account of Hardpoint's own.
 */

import { browserEnv, isRealBrowser } from "@/lib/firebase/appCheck";
import { firebaseConfig, isFirebaseConfigured } from "@/lib/firebase/config";
import { getIdToken, resetAuthCache } from "@/lib/leaderboard/auth";
import {
  type ClientDeps,
  type FirestoreValue,
  commitUrl,
  documentsUrl,
  int,
  leaderboardAppCheckHeaders,
} from "@/lib/leaderboard/client";
import { TOP_RANK, clampRank } from "../ranked/ranks";
import {
  type DuelFoe,
  type SharedDeck,
  fieldsOf,
  parseSharedDeck,
} from "./deck";

/** Hardpoint's own anonymous account (made only by sharing a deck). */
export const HARDPOINT_AUTH_KEY = "hardpoint:auth";
const DEFAULT_BASE_URL = "https://firestore.googleapis.com";

/** A deck's place in the query: `rank * SPOTS + roll`. */
export const SPOTS = 1_000_000;
/** The most decks a query may ask for (the rules refuse more). */
export const FOES_PER_QUERY = 10;
/** Results read per visit; more wait for the next one. */
export const RESULTS_PER_VISIT = 100;
/** Small commits: the rules may evaluate only so much for each. */
const DELETES_PER_COMMIT = 20;
/** A slow network gets this long before the house decks stand in. */
export const PATIENCE_MS = 5000;

/**
 * refused: the rules said no (banned, or past today's edits).
 * error: offline, signed out or a server fault; worth trying again.
 */
export type WriteResult = "ok" | "refused" | "error";

export type DuelDeps = ClientDeps & { now?: () => number };

/**
 * Dev, e2e and automated browsers never reach the live database: without
 * `deps` from a test they behave as if offline.
 */
function isOnline(deps: DuelDeps): boolean {
  return deps.fetchImpl !== undefined || isRealBrowser(browserEnv());
}

interface Line {
  base: string;
  key: string;
  project: string;
  send: (
    url: string,
    init: RequestInit & { headers?: Record<string, string> }
  ) => Promise<Response>;
  commitUrl: string;
}

async function lineTo(deps: DuelDeps): Promise<Line | null> {
  const config = deps.config ?? firebaseConfig;
  if (!isFirebaseConfigured(config) || !isOnline(deps)) return null;
  const fetchImpl = deps.fetchImpl ?? ((...args) => fetch(...args));
  const appCheck = await leaderboardAppCheckHeaders(deps);
  return {
    base: documentsUrl(config, deps.baseUrl ?? DEFAULT_BASE_URL),
    key: config.apiKey,
    project: config.projectId,
    commitUrl: commitUrl(config, deps.baseUrl),
    send: (url, init) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), PATIENCE_MS);
      return fetchImpl(url, {
        ...init,
        headers: { ...appCheck, ...init.headers },
        signal: controller.signal,
      }).finally(() => clearTimeout(timer));
    },
  };
}

interface Session {
  uid: string;
  idToken: string;
}

function signIn(deps: DuelDeps): Promise<Session | null> {
  if (deps.getSession) return deps.getSession();
  if (!isOnline(deps)) return Promise.resolve(null);
  return getIdToken({ storageKey: HARDPOINT_AUTH_KEY });
}

const bearer = (session: Session) => ({
  Authorization: `Bearer ${session.idToken}`,
});

async function hash(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text)
  );
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("");
}

/** The id of an account's one deck, as `hpDeckId` in firestore.rules. */
export const deckIdOf = (uid: string) => hash(`hardpoint:${uid}`);

/** One fight a day per pair, as the rules work it out. */
export const resultIdOf = (uid: string, deckId: string, day: string) =>
  hash(`${uid}:${deckId}:${day}`);

const isDeckId = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{64}$/.test(v);

/** The UTC day, as the rules compare it with the server's. */
const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

// --- Firestore's JSON, both ways ---

type Stored = FirestoreValue | { arrayValue: { values: FirestoreValue[] } };

const str = (stringValue: string): FirestoreValue => ({ stringValue });

function encode(v: string | number | readonly string[]): Stored {
  if (typeof v === "number") return int(v);
  if (typeof v === "string") return str(v);
  return { arrayValue: { values: v.map(str) } };
}

function decode(v: unknown): unknown {
  if (typeof v !== "object" || v === null) return undefined;
  const o = v as Record<string, unknown>;
  if (typeof o.stringValue === "string") return o.stringValue;
  if (typeof o.booleanValue === "boolean") return o.booleanValue;
  if (typeof o.integerValue === "string") return Number(o.integerValue);
  const list = o.arrayValue as { values?: unknown } | null | undefined;
  if (typeof list === "object" && list !== null) {
    // Firestore leaves `values` out of an empty list.
    if (list.values === undefined) return [];
    // A list is never longer than a deck; a longer one isn't worth reading.
    return Array.isArray(list.values) && list.values.length <= 20
      ? list.values.map(decode)
      : undefined;
  }
  return undefined;
}

interface Doc {
  id: string;
  data: Record<string, unknown>;
}

function docOf(v: unknown): Doc | null {
  if (typeof v !== "object" || v === null) return null;
  const { name, fields } = v as { name?: unknown; fields?: unknown };
  const id = typeof name === "string" ? (name.split("/").pop() ?? "") : "";
  if (!isDeckId(id) || typeof fields !== "object" || fields === null) {
    return null;
  }
  return {
    id,
    data: Object.fromEntries(
      Object.entries(fields).map(([k, f]) => [k, decode(f)])
    ),
  };
}

async function query(
  line: Line,
  parent: string,
  structuredQuery: object,
  headers: Record<string, string> = {}
): Promise<Doc[] | null> {
  const response = await line.send(
    `${line.base}${parent}:runQuery?key=${line.key}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({ structuredQuery }),
    }
  );
  if (!response.ok) return null;
  const rows = (await response.json()) as unknown;
  if (!Array.isArray(rows)) return null;
  return rows
    .map((row) => docOf((row as { document?: unknown } | null)?.document))
    .filter((doc): doc is Doc => doc !== null);
}

// --- Reading opponents ---

/**
 * A handful of decks from one rank below `rank` to one above, starting
 * somewhere at random. Anything that isn't a legal deck is dropped. Null
 * when the service couldn't be reached.
 */
export async function findFoes(
  rank: number,
  random: () => number,
  deps: DuelDeps = {}
): Promise<DuelFoe[] | null> {
  try {
    const line = await lineTo(deps);
    if (!line) return null;
    const from = clampRank(rank - 1) * SPOTS;
    const to = (Math.min(TOP_RANK, clampRank(rank) + 1) + 1) * SPOTS;
    const start = from + Math.floor(random() * (to - from));
    const between = (lo: number, hi: number) =>
      query(line, "", {
        from: [{ collectionId: "hpDecks" }],
        where: {
          compositeFilter: {
            op: "AND",
            filters: (
              [
                ["GREATER_THAN_OR_EQUAL", lo],
                ["LESS_THAN", hi],
              ] as const
            ).map(([op, value]) => ({
              fieldFilter: {
                field: { fieldPath: "spot" },
                op,
                value: int(value),
              },
            })),
          },
        },
        orderBy: [{ field: { fieldPath: "spot" }, direction: "ASCENDING" }],
        limit: FOES_PER_QUERY,
      });
    const after = await between(start, to);
    if (!after) return null;
    const before =
      after.length < FOES_PER_QUERY && start > from
        ? ((await between(from, start)) ?? [])
        : [];
    const seen = new Set<string>();
    return [...after, ...before].flatMap(({ id, data }) => {
      const deck = seen.has(id) ? null : parseSharedDeck(data);
      seen.add(id);
      return deck ? [{ ...deck, id }] : [];
    });
  } catch {
    return null;
  }
}

// --- Your own deck ---

async function commit(
  line: Line,
  session: Session,
  writes: object[]
): Promise<WriteResult> {
  const response = await line.send(line.commitUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...bearer(session) },
    body: JSON.stringify({ writes }),
  });
  if (response.ok) return "ok";
  return response.status === 403 ? "refused" : "error";
}

const nameOf = (line: Line, path: string) =>
  `projects/${line.project}/databases/(default)/documents/${path}`;

/**
 * Puts `deck` up as this account's one shared deck, over whatever was there.
 * `roll` (0 to SPOTS - 1) is where it sits within its rank.
 */
export async function shareDeck(
  deck: SharedDeck,
  roll: number,
  deps: DuelDeps = {}
): Promise<WriteResult> {
  try {
    const line = await lineTo(deps);
    const session = line && (await signIn(deps));
    if (!line || !session) return "error";
    const id = await deckIdOf(session.uid);
    const path = `hpDecks/${id}`;
    const day = utcDay((deps.now ?? Date.now)());
    // The stored count says which number today's next write has to carry.
    const now = await line.send(`${line.base}/${path}?key=${line.key}`, {
      method: "GET",
    });
    if (!now.ok && now.status !== 404) return "error";
    const old = now.ok ? docOf(await now.json()) : null;
    const edits =
      old && old.data.day === day && typeof old.data.edits === "number"
        ? old.data.edits + 1
        : 1;
    const fields = {
      ...fieldsOf(deck),
      spot: deck.rank * SPOTS + roll,
      day,
      edits,
    };
    return await commit(line, session, [
      {
        update: {
          name: nameOf(line, path),
          fields: Object.fromEntries(
            Object.entries(fields).map(([k, v]) => [k, encode(v)])
          ),
        },
        currentDocument: { exists: now.ok },
      },
    ]);
  } catch {
    return "error";
  }
}

/** Your own deck's id, so you never meet yourself. Null when signed out. */
export async function ownDeckId(deps: DuelDeps = {}): Promise<string | null> {
  try {
    const session = await signIn(deps);
    return session ? await deckIdOf(session.uid) : null;
  } catch {
    return null;
  }
}

/** How a deck did: the fights it won and lost. */
export interface Tally {
  held: number;
  lost: number;
}

/**
 * Reads the results waiting on your deck and removes them, so each is
 * counted once. Null when that couldn't be done.
 */
export async function collectResults(
  deps: DuelDeps = {}
): Promise<Tally | null> {
  try {
    const line = await lineTo(deps);
    const session = line && (await signIn(deps));
    if (!line || !session) return null;
    const deck = `hpDecks/${await deckIdOf(session.uid)}`;
    const docs = await query(
      line,
      `/${deck}`,
      { from: [{ collectionId: "results" }], limit: RESULTS_PER_VISIT },
      bearer(session)
    );
    if (!docs) return null;
    const tally: Tally = { held: 0, lost: 0 };
    for (let i = 0; i < docs.length; i += DELETES_PER_COMMIT) {
      const some = docs.slice(i, i + DELETES_PER_COMMIT);
      const gone = await commit(
        line,
        session,
        some.map(({ id }) => ({
          delete: nameOf(line, `${deck}/results/${id}`),
        }))
      );
      // What is gone counts now; the rest is still there for next time.
      if (gone !== "ok") return i === 0 ? null : tally;
      const held = some.filter((d) => d.data.held === true).length;
      tally.held += held;
      tally.lost += some.length - held;
    }
    return tally;
  } catch {
    return null;
  }
}

/** Has this device ever made Hardpoint's account? */
function hasAccount(): boolean {
  try {
    return window.localStorage.getItem(HARDPOINT_AUTH_KEY) !== null;
  } catch {
    return false;
  }
}

/**
 * Deletes your shared deck and every result on it. The deck goes first:
 * nothing new can land on a deck that isn't there. "ok" only once all of it
 * is gone, so a caller can try again.
 */
export async function unshareDeck(deps: DuelDeps = {}): Promise<WriteResult> {
  try {
    // Never sign up just to delete nothing.
    if (!deps.getSession && !hasAccount()) return "ok";
    const line = await lineTo(deps);
    const session = line && (await signIn(deps));
    if (!line || !session) return "error";
    const gone = await commit(line, session, [
      { delete: nameOf(line, `hpDecks/${await deckIdOf(session.uid)}`) },
    ]);
    if (gone !== "ok") return gone;
    // Enough for a thousand; a worse flood finishes on the next try.
    for (let i = 0; i < 10; i += 1) {
      const left = await collectResults(deps);
      if (!left) return "error";
      if (left.held + left.lost === 0) return "ok";
    }
    return "error";
  } catch {
    return "error";
  }
}

/** Tells the deck you fought how it did (only if you share one yourself). */
export async function leaveResult(
  deckId: string,
  held: boolean,
  deps: DuelDeps = {}
): Promise<WriteResult> {
  try {
    if (!isDeckId(deckId)) return "error";
    const line = await lineTo(deps);
    const session = line && (await signIn(deps));
    if (!line || !session) return "error";
    const day = utcDay((deps.now ?? Date.now)());
    const id = await resultIdOf(session.uid, deckId, day);
    return await commit(line, session, [
      {
        update: {
          name: nameOf(line, `hpDecks/${deckId}/results/${id}`),
          fields: { held: { booleanValue: held } },
        },
        currentDocument: { exists: false },
      },
    ]);
  } catch {
    return "error";
  }
}

/** Forgets Hardpoint's anonymous account (only once its deck is gone). */
export function forgetAccount(): void {
  try {
    window.localStorage.removeItem(HARDPOINT_AUTH_KEY);
  } catch {
    // Nothing was kept.
  }
  resetAuthCache();
}
