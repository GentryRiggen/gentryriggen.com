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
import {
  type AuthSession,
  forgetSignIn,
  getIdToken,
} from "@/lib/leaderboard/auth";
import {
  type ClientDeps,
  type FirestoreValue,
  commitUrl,
  documentsUrl,
  int,
  leaderboardAppCheckHeaders,
} from "@/lib/leaderboard/client";
import { PLAYER_AUTH_KEY, isPlayerKept } from "../account/keys";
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
/**
 * A deck nobody has put up again for this many days is stale: it is never
 * offered, and any player who shares may delete it (the rules say the same).
 * So a deck whose account is lost still goes away. A live one is put up
 * again well before (`RENEW_DAYS` in ./record.ts).
 */
export const STALE_DAYS = 30;
/** A slow network gets this long before the house decks stand in. */
export const PATIENCE_MS = 5000;

/**
 * refused: the rules said no (banned, or past today's edits).
 * error: offline, signed out or a server fault; worth trying again.
 * gone: the account the deck belongs to no longer exists, so this device can
 * never change or delete it.
 */
export type WriteResult = "ok" | "refused" | "error" | "gone";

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

type Session = AuthSession;

/** `fetch` that gives up after a while. */
async function patientFetch(
  url: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PATIENCE_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Whose deck it is: the signed-in player's (the same on all their devices),
 * or this device's anonymous account.
 */
const authKey = () => (isPlayerKept() ? PLAYER_AUTH_KEY : HARDPOINT_AUTH_KEY);

/**
 * Signs in to Hardpoint's account. Only a first share may make one
 * (`canSignUp`): anything else would find itself somebody new, whose deck
 * isn't the one it came for. A player who is signed in never gets another.
 */
async function signIn(
  deps: DuelDeps,
  canSignUp = false
): Promise<Session | null | "gone"> {
  if (deps.getSession) return deps.getSession();
  if (!isOnline(deps)) return null;
  let isGone = false;
  const storageKey = authKey();
  const session = await getIdToken({
    storageKey,
    fetchImpl: patientFetch,
    isExistingOnly: !canSignUp || storageKey === PLAYER_AUTH_KEY,
    onGone: () => {
      isGone = true;
    },
  });
  return isGone ? "gone" : session;
}

/** Will this device still be `uid` after a reload? */
function isKept(uid: string, deps: DuelDeps): boolean {
  if (deps.getSession) return true;
  try {
    const raw = window.localStorage.getItem(authKey());
    return (JSON.parse(raw ?? "null") as { uid?: unknown } | null)?.uid === uid;
  } catch {
    return false;
  }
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

/** How far this device's clock is behind the server's, once it has said. */
let skewMs = 0;

/** Firestore says when it read something: the rules go by that clock. */
function heardTime(row: unknown, deps: DuelDeps): void {
  const { readTime } = (row ?? {}) as { readTime?: unknown };
  const at = typeof readTime === "string" ? Date.parse(readTime) : NaN;
  if (Number.isFinite(at)) skewMs = at - (deps.now ?? Date.now)();
}

/** The server's UTC day (`back` days ago), as the rules compare it. */
function utcDay(deps: DuelDeps, back = 0): string {
  const now = (deps.now ?? Date.now)() + skewMs;
  return new Date(now - back * 86_400_000).toISOString().slice(0, 10);
}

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
  deps: DuelDeps,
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
  heardTime(rows[0], deps);
  return rows
    .map((row) => docOf((row as { document?: unknown } | null)?.document))
    .filter((doc): doc is Doc => doc !== null);
}

// --- Reading opponents ---

/**
 * A handful of decks from one rank below `rank` to one above, starting
 * somewhere at random. Anything that isn't a legal deck is dropped. Null
 * when the service couldn't be reached. `stale` are decks to clear away.
 */
export async function findFoes(
  rank: number,
  random: () => number,
  deps: DuelDeps = {}
): Promise<{ foes: DuelFoe[]; stale: string[] } | null> {
  try {
    const line = await lineTo(deps);
    if (!line) return null;
    const from = clampRank(rank - 1) * SPOTS;
    const to = (Math.min(TOP_RANK, clampRank(rank) + 1) + 1) * SPOTS;
    const start = from + Math.floor(random() * (to - from));
    const between = (lo: number, hi: number) =>
      query(line, deps, "", {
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
    const oldest = utcDay(deps, STALE_DAYS);
    const seen = new Set<string>();
    const foes: DuelFoe[] = [];
    const stale: string[] = [];
    for (const { id, data } of [...after, ...before]) {
      if (seen.has(id)) continue;
      seen.add(id);
      const { day } = data;
      if (typeof day === "string" && day < oldest) {
        stale.push(id);
        continue;
      }
      const deck = parseSharedDeck(data);
      if (deck) foes.push({ ...deck, id });
    }
    return { foes, stale };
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

/** Clears away decks nobody has renewed. Whatever fails, someone else does. */
export async function sweepDecks(
  ids: readonly string[],
  deps: DuelDeps = {}
): Promise<void> {
  try {
    const line = await lineTo(deps);
    const session = line && (await signIn(deps));
    if (!line || !session || session === "gone") return;
    // One at a time: a deck renewed since would refuse the rest with it.
    for (const id of ids) {
      await commit(line, session, [{ delete: nameOf(line, `hpDecks/${id}`) }]);
    }
  } catch {
    // Another time.
  }
}

const nameOf = (line: Line, path: string) =>
  `projects/${line.project}/databases/(default)/documents/${path}`;

/**
 * Puts `deck` up as this account's one shared deck, over whatever was there.
 * `roll` (0 to SPOTS - 1) is where it sits within its rank. `oldId` is the
 * deck this device already has up, or null: then an account may be made, and
 * `keepId` must remember the deck's id before anything is sent, or the
 * device could forget a deck it ought to delete.
 */
export async function shareDeck(
  deck: SharedDeck,
  roll: number,
  oldId: string | null,
  keepId: (id: string) => boolean,
  deps: DuelDeps = {}
): Promise<WriteResult> {
  try {
    const line = await lineTo(deps);
    const session = line && (await signIn(deps, oldId === null));
    if (!line || !session) return "error";
    if (session === "gone") return "gone";
    const id = await deckIdOf(session.uid);
    if (oldId !== null && oldId !== id) return "gone";
    if (!isKept(session.uid, deps)) return "error";
    const name = nameOf(line, `hpDecks/${id}`);
    // The stored count says which number today's next write has to carry,
    // and the answer says which day it is.
    const response = await line.send(`${line.base}:batchGet?key=${line.key}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ documents: [name] }),
    });
    if (!response.ok) return "error";
    const [row] = (await response.json()) as [
      { found?: unknown; missing?: unknown } | undefined,
    ];
    if (!row || (!row.found && !row.missing)) return "error";
    heardTime(row, deps);
    const day = utcDay(deps);
    const old = row.found ? docOf(row.found) : null;
    if (!keepId(id)) return "error";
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
          name,
          fields: Object.fromEntries(
            Object.entries(fields).map(([k, v]) => [k, encode(v)])
          ),
        },
        currentDocument: { exists: Boolean(row.found) },
      },
    ]);
  } catch {
    return "error";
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
    if (!line || !session || session === "gone") return null;
    const deck = `hpDecks/${await deckIdOf(session.uid)}`;
    const docs = await query(
      line,
      deps,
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

/**
 * Deletes your shared deck, `deckId`, and every result on it. The deck goes
 * first: nothing new can land on a deck that isn't there. "ok" only once all
 * of it is gone, so a caller can try again; "gone" when the account that
 * owns it is, so nobody but a sweep (`STALE_DAYS`) can delete it.
 */
export async function unshareDeck(
  deckId: string,
  deps: DuelDeps = {}
): Promise<WriteResult> {
  try {
    const line = await lineTo(deps);
    const session = line && (await signIn(deps));
    if (!line || !session) return "error";
    if (session === "gone" || (await deckIdOf(session.uid)) !== deckId)
      return "gone";
    const deleted = await commit(line, session, [
      { delete: nameOf(line, `hpDecks/${deckId}`) },
    ]);
    if (deleted !== "ok") return deleted;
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
    if (!line || !session || session === "gone") return "error";
    const day = utcDay(deps);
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
/**
 * This device's own anonymous account, never a new one: what shared a deck
 * before the player signed in, once the site's sign-in is already kept.
 */
export async function anonymousSession(): Promise<Session | null> {
  return getIdToken({
    storageKey: HARDPOINT_AUTH_KEY,
    fetchImpl: patientFetch,
    isExistingOnly: true,
  });
}

export function forgetAccount(): void {
  forgetSignIn(HARDPOINT_AUTH_KEY);
}
