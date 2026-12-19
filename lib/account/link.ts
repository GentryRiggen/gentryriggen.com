/**
 * Signing in by an emailed link (Firebase Authentication over REST, no SDK in
 * the games). One account for every game on the site. Players have a pool of
 * accounts of their own, a tenant, which the site's admin is not in: see
 * docs/superpowers/specs/2026-12-16-hardpoint-accounts-design.md for why.
 *
 * A link opens in the browser, which shares nothing with a home-screen app and
 * may be on another device. So the link carries a random id `r` that only the
 * game that asked knows, and a page that isn't that game hands the link's
 * one-time code over through `hpLinks/{r}`, after the player types the number
 * the game shows. Nothing here throws.
 */

import { hasOwn } from "../game-kit/compat";
import { firebaseConfig } from "../firebase/config";
import type { ClientDeps } from "../leaderboard/client";
import { documentsUrl } from "../leaderboard/client";
import { type AccountGame, isAccountGame } from "./games";

/** The players' own pool of accounts. Keep in step with firestore.rules. */
export const PLAYER_TENANT = "players-fwbc1";
export const LINK_PAGE = "/account/link";
/** Where links asked for before every game shared the account lead. */
export const OLD_LINK_PAGE = "/hardpoint/link";
/** Who Firebase's sign-in emails come from. */
export const LINK_SENDER = "noreply@gentryriggen.com";
const SITE = "https://gentryriggen.com";
/**
 * The emailed link's own domain. The project's template can't be changed, so
 * without it links go through gentryriggen.firebaseapp.com; gentryriggen.com
 * is an authorized domain and serves /__/auth/action.
 */
export const LINK_DOMAIN = "gentryriggen.com";
const AUTH_URL = "https://identitytoolkit.googleapis.com/v1/accounts";
const FIRESTORE_URL = "https://firestore.googleapis.com";

/** A link asked for, waiting to be opened. */
export interface LinkRequest {
  /** 64 hex digits, known to this device and the email alone. */
  id: string;
  email: string;
  at: number;
  /** The game it was asked for in, which the link page returns to. */
  from: AccountGame | "account";
}

export const REQUEST_KEY = "gr:signin:v1";
/** Where Hardpoint kept a waiting link before the account was shared. */
export const OLD_REQUEST_KEY = "hardpoint:signin:v1";
/** The rules keep a code handed over no longer than this either. */
export const REQUEST_MS = 60 * 60_000;
export const PATIENCE_MS = 8000;

export const isLinkId = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{64}$/.test(v);

/** Firebase's one-time codes: letters, digits, dashes, 54 of them today. */
export const isLinkCode = (v: unknown): v is string =>
  typeof v === "string" && /^[\w-]{10,200}$/.test(v);

/** Good enough to send to; Firebase has the last word. */
export const isEmail = (v: string): boolean =>
  v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export function newLinkId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** How many digits the number the game shows has. */
export const MATCH_DIGITS = 4;

/**
 * The four digits the game shows while it waits (0000 to 9999, leading zeros
 * kept). Somebody who asked for a link to your address has the number on
 * their screen, not yours, so you can't let them in by tapping it.
 */
export const matchNumber = (id: string): string =>
  String(parseInt(id.slice(0, 8), 16) % 10 ** MATCH_DIGITS).padStart(
    MATCH_DIGITS,
    "0"
  );

export function parseRequest(
  raw: string | null,
  nowMs: number
): LinkRequest | null {
  try {
    const v = JSON.parse(raw ?? "null") as Record<string, unknown> | null;
    if (typeof v !== "object" || v === null) return null;
    const { id, email, at, from } = v;
    if (!isLinkId(id) || typeof email !== "string" || typeof at !== "number")
      return null;
    const age = nowMs - at;
    // A request from before the account was shared was Hardpoint's.
    const game = from === "account" || isAccountGame(from) ? from : "hardpoint";
    return age > REQUEST_MS || age < -REQUEST_MS
      ? null
      : { id, email, at, from: game };
  } catch {
    return null;
  }
}

/**
 * The one-time code in a link the player pasted, or null. A mail app may have
 * wrapped the link in one of its own, so look inside too.
 */
export function codeIn(pasted: string): string | null {
  let text = pasted;
  for (let depth = 0; depth < 4; depth += 1) {
    const match = /[?&]oobCode=([\w-]{10,200})(?![\w-])/.exec(text);
    if (match) return match[1];
    try {
      text = decodeURIComponent(text);
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * `fetch` that gives up after a while, reading the answer included: the timer
 * runs on, as a phone that freezes the page half way leaves it hanging.
 * Giving up on an answer already read does nothing.
 */
export function patiently(fetchImpl: typeof fetch): typeof fetch {
  return async (url, init) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PATIENCE_MS);
    try {
      return await fetchImpl(url, { ...init, signal: controller.signal });
    } catch (error) {
      clearTimeout(timer);
      throw error;
    }
  };
}

const fetchOf = (deps: ClientDeps) =>
  patiently(deps.fetchImpl ?? ((...args) => fetch(...args)));

type Answer = { ok: boolean; status: number; json: Record<string, unknown> };

async function post(
  url: string,
  body: object,
  deps: ClientDeps,
  headers: Record<string, string> = {}
): Promise<Answer> {
  const response = await fetchOf(deps)(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  const json: unknown = await response.json().catch(() => ({}));
  return {
    ok: response.ok,
    status: response.status,
    json:
      typeof json === "object" && json !== null
        ? (json as Record<string, unknown>)
        : {},
  };
}

/** The App Check header when one comes; never waits on enforcement. */
async function appCheckOf(deps: ClientDeps): Promise<Record<string, string>> {
  try {
    return (await deps.getAppCheckHeaders?.()) ?? {};
  } catch {
    return {};
  }
}

const auth = async (method: string, body: object, deps: ClientDeps) =>
  post(
    `${AUTH_URL}:${method}?key=${(deps.config ?? firebaseConfig).apiKey}`,
    { tenantId: PLAYER_TENANT, ...body },
    deps,
    await appCheckOf(deps)
  );

/** Firebase's reason, like "INVALID_OOB_CODE", without its explanation. */
function reasonOf({ json }: Answer): string {
  const { error } = json as { error?: { message?: unknown } };
  return typeof error?.message === "string"
    ? error.message.split(" ")[0].replace(/:$/, "")
    : "";
}

export type SendResult = "ok" | "badEmail" | "tooMany" | "error";

/** Links sent from this device, to keep the emails few. */
export const SENT_KEY = "gr:signin:sent";
/** One link a minute at most, and a handful an hour. */
export const SEND_GAP_MS = 60_000;
export const SENDS_PER_HOUR = 5;

/** The send times still counted, from what the device kept. */
export function recentSends(raw: string | null, now: number): number[] {
  let parsed: unknown;
  try {
    parsed = raw ? JSON.parse(raw) : [];
  } catch {
    parsed = [];
  }
  return Array.isArray(parsed)
    ? parsed.filter(
        (t): t is number =>
          typeof t === "number" && t <= now && now - t < 60 * 60_000
      )
    : [];
}

/** Whether this device may ask for another link now. */
export function maySend(sent: number[], now: number): boolean {
  if (sent.length >= SENDS_PER_HOUR) return false;
  return sent.every((t) => now - t >= SEND_GAP_MS);
}

/** Emails `request` its link. */
export async function sendLink(
  request: LinkRequest,
  deps: ClientDeps = {}
): Promise<SendResult> {
  try {
    const answer = await auth(
      "sendOobCode",
      {
        requestType: "EMAIL_SIGNIN",
        email: request.email,
        continueUrl: `${SITE}${LINK_PAGE}?r=${request.id}&from=${request.from}`,
        canHandleCodeInApp: true,
        linkDomain: LINK_DOMAIN,
      },
      deps
    );
    if (answer.ok) return "ok";
    const reason = reasonOf(answer);
    if (reason === "INVALID_EMAIL" || reason === "MISSING_EMAIL")
      return "badEmail";
    return answer.status === 429 ||
      reason === "QUOTA_EXCEEDED" ||
      reason === "TOO_MANY_ATTEMPTS_TRY_LATER"
      ? "tooMany"
      : "error";
  } catch {
    return "error";
  }
}

export interface SignedIn {
  uid: string;
  email: string;
  idToken: string;
  refreshToken: string;
  expiresIn: unknown;
}

/**
 * Trades a link's one-time code for an account. "used": the link was used
 * already, is too old, or isn't for this email.
 */
export async function redeemLink(
  email: string,
  code: string,
  deps: ClientDeps = {}
): Promise<SignedIn | "used" | "error"> {
  try {
    const answer = await auth(
      "signInWithEmailLink",
      { email, oobCode: code },
      deps
    );
    if (!answer.ok) return answer.status === 400 ? "used" : "error";
    const { idToken, refreshToken, localId, expiresIn } = answer.json;
    return typeof idToken === "string" &&
      typeof refreshToken === "string" &&
      typeof localId === "string"
      ? { uid: localId, email, idToken, refreshToken, expiresIn }
      : "error";
  } catch {
    return "error";
  }
}

/** Deletes the account. "stale": Firebase wants a fresh sign-in first. */
export async function deleteLogin(
  idToken: string,
  deps: ClientDeps = {}
): Promise<"ok" | "stale" | "error"> {
  try {
    const answer = await auth("delete", { idToken }, deps);
    if (answer.ok) return "ok";
    const reason = reasonOf(answer);
    if (reason === "USER_NOT_FOUND") return "ok";
    return reason === "CREDENTIAL_TOO_OLD_LOGIN_AGAIN" ||
      reason === "TOKEN_EXPIRED"
      ? "stale"
      : "error";
  } catch {
    return "error";
  }
}

// --- Handing a code over to the game that asked ---

async function links(deps: ClientDeps) {
  const config = deps.config ?? firebaseConfig;
  return {
    base: documentsUrl(config, deps.baseUrl ?? FIRESTORE_URL),
    key: config.apiKey,
    project: config.projectId,
    // A broken App Check never stops a hand-off.
    headers: await appCheckOf(deps),
  };
}

const nameOf = (project: string, id: string) =>
  `projects/${project}/databases/(default)/documents/hpLinks/${id}`;

/** The link page: leaves the code for the game waiting on `id`. */
export async function handOver(
  id: string,
  code: string,
  nowMs: number,
  deps: ClientDeps = {}
): Promise<boolean> {
  try {
    const { base, key, project, headers } = await links(deps);
    const answer = await post(
      `${base}:commit?key=${key}`,
      {
        writes: [
          {
            update: {
              name: nameOf(project, id),
              fields: {
                code: { stringValue: code },
                // Half of what the rules take: clocks differ, by an hour even.
                expireAt: {
                  timestampValue: new Date(nowMs + 60 * 60_000).toISOString(),
                },
              },
            },
            currentDocument: { exists: false },
          },
        ],
      },
      deps,
      headers
    );
    // 409: it is there already (a double tap).
    return answer.ok || answer.status === 409;
  } catch {
    return false;
  }
}

/** The waiting game: the code left for it, or null if none is there yet. */
export async function pickUp(
  id: string,
  deps: ClientDeps = {}
): Promise<string | null> {
  try {
    const { base, key, headers } = await links(deps);
    const response = await fetchOf(deps)(`${base}/hpLinks/${id}?key=${key}`, {
      headers,
      // "None yet" must not be remembered.
      cache: "no-store",
    });
    if (!response.ok) return null;
    const json = (await response.json()) as { fields?: unknown } | null;
    const fields = json?.fields;
    if (typeof fields !== "object" || fields === null) return null;
    const code = hasOwn(fields, "code")
      ? (fields as { code?: { stringValue?: unknown } }).code?.stringValue
      : null;
    return isLinkCode(code) ? code : null;
  } catch {
    return null;
  }
}

/** The code was picked up: leave nothing behind. */
export async function clearHandOver(
  id: string,
  deps: ClientDeps = {}
): Promise<void> {
  try {
    const { base, key, project, headers } = await links(deps);
    await post(
      `${base}:commit?key=${key}`,
      { writes: [{ delete: nameOf(project, id) }] },
      deps,
      headers
    );
  } catch {
    // It goes by itself within the hour.
  }
}
