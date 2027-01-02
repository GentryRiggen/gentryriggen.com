import { browserEnv, isRealBrowser } from "@/lib/firebase/appCheck";
import { firebaseConfig, isFirebaseConfigured } from "@/lib/firebase/config";
import {
  type AuthSession,
  dropCachedToken,
  getIdToken,
} from "@/lib/leaderboard/auth";
import {
  type ClientDeps,
  commitUrl,
  documentsUrl,
  leaderboardAppCheckHeaders,
} from "@/lib/leaderboard/client";
import { isWayBack } from "./number";

/**
 * Where two devices leave word for each other, in the site's Firestore over
 * REST. What may be written and read there is in firestore.rules (ttMeet,
 * ttTries). Nothing here throws, and nothing read is trusted.
 *
 * The account is an anonymous one for this visit only: kept in memory, never
 * on the device, and deleted on the way out.
 */

const LIVE = "https://firestore.googleapis.com";
const DELETE_URL = "https://identitytoolkit.googleapis.com/v1/accounts:delete";
const PATIENCE_MS = 6000;
/** Not a key in storage: only where the token is kept in memory. */
const ACCOUNT = "tattletale:together";
/** As the rules have them. */
const TRIES = 20;
const MAKING = 4;
const GAME_MS = 9.5 * 60_000;
/** An account lasts an hour, and a game must end with whoever put it up. */
const FRESH_MS = 40 * 60_000;
const SEAT_MS = 100_000;
export const SEATS = [1, 2, 3] as const;
export type SeatNo = (typeof SEATS)[number];

export interface Waiting {
  host: string;
  /** The maker's public key. */
  key: string;
}

/** Somebody at the door. */
export interface Knock {
  seat: SeatNo;
  key: string;
  offer: string;
}

export interface MeetDeps extends ClientDeps {
  /** A new account after the last one is used up. */
  renew?: () => void;
  deleteAccount?: (session: AuthSession) => void;
}

type Fields = Record<
  string,
  | { stringValue: string }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { timestampValue: string }
>;
type Write = Record<string, unknown>;

let fixed: MeetDeps | null = null;
/** Tests and dev: talk to this server (the emulator), never the live one. */
export function setMeetingServer(deps: MeetDeps | null): void {
  fixed = deps;
}

const text = (fields: unknown, name: string, shape: RegExp): string | null => {
  const v = (fields as Record<string, { stringValue?: unknown }> | null)?.[name]
    ?.stringValue;
  return typeof v === "string" && shape.test(v) ? v : null;
};
const KEY = /^[\w-]{87}$/;
const SEALED = /^[\w-]{100,8000}$/;
const UID = /^[\w:-]{1,128}$/;

async function patiently(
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

export class MeetingPlace {
  private spent = 0;
  private spender = "";
  /** When this account was first used. */
  private since = 0;
  /** How far the server's clock is ahead of ours. */
  private ahead = 0;

  constructor(private readonly own?: MeetDeps) {}

  private get deps(): MeetDeps {
    return this.own ?? fixed ?? {};
  }

  /** Signs in ahead of time, so that the first word is quick. */
  async ready(): Promise<boolean> {
    return (await this.session()) !== null;
  }

  private isOnline(): boolean {
    return this.deps.fetchImpl !== undefined || isRealBrowser(browserEnv());
  }

  private async session(): Promise<AuthSession | null> {
    try {
      if (this.deps.getSession) return await this.deps.getSession();
      if (!this.isOnline()) return null;
      void leaderboardAppCheckHeaders(this.deps);
      return await getIdToken({
        storageKey: ACCOUNT,
        storage: null,
        fetchImpl: patiently,
      });
    } catch {
      return null;
    }
  }

  private async post(
    to: "commit" | "batchGet",
    body: object
  ): Promise<{ status: number; json: unknown }> {
    const config = this.deps.config ?? firebaseConfig;
    const none = { status: 0, json: null };
    if (!isFirebaseConfigured(config) || !this.isOnline()) return none;
    try {
      const session = await this.session();
      if (!session) return none;
      const base = this.deps.baseUrl ?? LIVE;
      const url =
        to === "commit"
          ? commitUrl(config, base)
          : `${documentsUrl(config, base)}:batchGet?key=${config.apiKey}`;
      const response = await (this.deps.fetchImpl ?? patiently)(url, {
        method: "POST",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.idToken}`,
          ...(await leaderboardAppCheckHeaders(this.deps)),
        },
        body: JSON.stringify(body),
      });
      const json: unknown = await response.json().catch(() => null);
      return { status: response.status, json };
    } catch {
      return none;
    }
  }

  private name(path: string): string {
    const { projectId } = this.deps.config ?? firebaseConfig;
    return `projects/${projectId}/databases/(default)/documents/${path}`;
  }

  private due(ms: number): { timestampValue: string } {
    return {
      timestampValue: new Date(Date.now() + this.ahead + ms).toISOString(),
    };
  }

  private hear(stamp: unknown): void {
    const ms = typeof stamp === "string" ? Date.parse(stamp) : NaN;
    if (Number.isFinite(ms)) this.ahead = ms - Date.now();
  }

  private async commit(...writes: Write[]): Promise<number> {
    const { status, json } = await this.post("commit", { writes });
    this.hear((json as { commitTime?: unknown } | null)?.commitTime);
    return status;
  }

  private set(path: string, fields: Fields, more: object = {}): Write {
    return { update: { name: this.name(path), fields }, ...more };
  }

  /**
   * The documents at `paths`, null where there is none. All or nothing: null
   * if any was refused or didn't come.
   */
  private async read(
    ...paths: string[]
  ): Promise<Map<string, unknown> | "refused" | null> {
    const { status, json } = await this.post("batchGet", {
      documents: paths.map((p) => this.name(p)),
    });
    if (status === 403) return "refused";
    if (status !== 200 || !Array.isArray(json)) return null;
    const out = new Map<string, unknown>();
    for (const row of json as {
      found?: { name?: unknown; fields?: unknown };
      missing?: unknown;
      readTime?: unknown;
    }[]) {
      this.hear(row.readTime);
      for (const p of paths) {
        if (row.found?.name === this.name(p)) out.set(p, row.found.fields);
        if (row.missing === this.name(p)) out.set(p, null);
      }
    }
    return out.size === paths.length ? out : null;
  }

  /** Says which game the next look or make is for, which costs a try. */
  private async pay(id: string, isMaker: boolean): Promise<boolean> {
    if (isWayBack(id)) return true;
    for (let again = 0; again < 2; again += 1) {
      const session = await this.session();
      if (!session) return false;
      if (session.uid !== this.spender) {
        this.spender = session.uid;
        this.spent = 0;
        this.since = Date.now();
      }
      const cost = isMaker ? MAKING : 1;
      if (this.spent + cost <= TRIES) {
        const status = await this.commit(
          this.set(
            `ttTries/${session.uid}`,
            {
              game: { stringValue: id },
              isMaker: { booleanValue: isMaker },
              n: { integerValue: String(this.spent + cost) },
            },
            {
              updateTransforms: [
                { fieldPath: "at", setToServerValue: "REQUEST_TIME" },
              ],
            }
          )
        );
        if (status === 200) {
          this.spent += cost;
          return true;
        }
        if (status !== 403) {
          // Kept or not, nobody knows, and the count must be right.
          this.spent = TRIES;
          return false;
        }
      }
      this.renew();
    }
    return false;
  }

  private renew(): void {
    this.spender = "";
    if (this.deps.renew) this.deps.renew();
    else dropCachedToken(ACCOUNT);
  }

  // ---- The maker's side

  /** Puts a game up. "taken": other people have that number. */
  async open(id: string, key: string): Promise<"ok" | "taken" | "error"> {
    if (this.spender && Date.now() - this.since > FRESH_MS) this.renew();
    if (!(await this.pay(id, true))) return "error";
    const session = await this.session();
    if (!session) return "error";
    const status = await this.commit(
      this.set(`ttMeet/${id}`, {
        host: { stringValue: session.uid },
        key: { stringValue: key },
        expireAt: this.due(GAME_MS),
      })
    );
    return status === 200 ? "ok" : status === 403 ? "taken" : "error";
  }

  /** Who is at the door; null when nobody could be asked. */
  async knocks(id: string): Promise<Knock[] | null> {
    const paths = SEATS.map((n) => `ttMeet/${id}/seats/${n}`);
    const seats = await this.read(...paths);
    if (seats === null || seats === "refused") return null;
    const out: Knock[] = [];
    SEATS.forEach((seat, i) => {
      const fields = seats.get(paths[i]);
      const key = text(fields, "key", KEY);
      const offer = text(fields, "offer", SEALED);
      if (key && offer) out.push({ seat, key, offer });
    });
    return out;
  }

  async answer(id: string, seat: SeatNo, answer: string): Promise<boolean> {
    return (
      (await this.commit(
        this.set(
          `ttMeet/${id}/seats/${seat}`,
          { answer: { stringValue: answer } },
          { updateMask: { fieldPaths: ["answer"] } }
        )
      )) === 200
    );
  }

  // ---- The one who comes in

  /** "none": nobody is there (or it is over). */
  async look(id: string): Promise<Waiting | "none" | "error"> {
    if (!(await this.pay(id, false))) return "error";
    const path = `ttMeet/${id}`;
    const found = await this.read(path);
    // Run out: the rules refuse it, and a try for it was just paid.
    if (found === "refused") return "none";
    if (found === null) return "error";
    const fields = found.get(path);
    if (fields === null) return "none";
    const host = text(fields, "host", UID);
    const key = text(fields, "key", KEY);
    return host && key ? { host, key } : "none";
  }

  /** Leaves `offer` at the first free seat. */
  async knock(
    id: string,
    game: Waiting,
    key: string,
    offer: string
  ): Promise<SeatNo | "full" | "error"> {
    const session = await this.session();
    if (!session) return "error";
    for (const seat of SEATS) {
      const status = await this.commit(
        this.set(`ttMeet/${id}/seats/${seat}`, {
          host: { stringValue: game.host },
          guest: { stringValue: session.uid },
          key: { stringValue: key },
          offer: { stringValue: offer },
          expireAt: this.due(SEAT_MS),
        })
      );
      if (status === 200) return seat;
      if (status !== 403) return "error";
    }
    return "full";
  }

  /** The maker's answer; null: not yet. "gone": it was cleared away. */
  async answered(id: string, seat: SeatNo): Promise<string | null | "gone"> {
    const path = `ttMeet/${id}/seats/${seat}`;
    const found = await this.read(path);
    if (found === "refused") return "gone";
    return found && text(found.get(path), "answer", SEALED);
  }

  // ---- Both

  async clearSeat(id: string, seat: SeatNo): Promise<void> {
    await this.commit({ delete: this.name(`ttMeet/${id}/seats/${seat}`) });
  }

  async close(id: string): Promise<void> {
    await this.commit({ delete: this.name(`ttMeet/${id}`) });
  }

  /** On the way out: the account goes too. */
  async leave(): Promise<void> {
    // Never make one just to delete it.
    if (!this.spender && !this.deps.deleteAccount) return;
    const session = await this.session();
    if (!session) return;
    this.renew();
    if (this.deps.deleteAccount) return this.deps.deleteAccount(session);
    if (this.deps.getSession) return;
    const { apiKey } = this.deps.config ?? firebaseConfig;
    try {
      await fetch(`${DELETE_URL}?key=${apiKey}`, {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: session.idToken }),
      });
    } catch {
      // It holds nothing, and no device remembers it.
    }
  }
}
