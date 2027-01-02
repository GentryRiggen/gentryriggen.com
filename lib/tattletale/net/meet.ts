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
 * The account is an anonymous one for finding each other and nothing more: kept
 * in memory, never on the device, and deleted as soon as it is done with. A
 * place that was left stays left: whatever is late to say something there, or
 * to clear up, must never make another account for it.
 */

const LIVE = "https://firestore.googleapis.com";
const DELETE_URL = "https://identitytoolkit.googleapis.com/v1/accounts:delete";
const PATIENCE_MS = 6000;
/** Not a key in storage: only where the token is kept in memory. */
const ACCOUNT = "tattletale:together";
let places = 0;
/** As the rules have them. */
const TRIES = 20;
const MAKING = 4;
const GAME_MS = 9.5 * 60_000;
/** The rules know an account for an hour, and a game must end with its maker. */
const FRESH_MS = 40 * 60_000;
/** A try is good for half a minute; with less than this left, pay again. */
const PAID_MS = 20_000;
const SEAT_MS = 100_000;
/** A day: right even for an iPad whose clock is hours out. */
const TRIES_MS = 24 * 3_600_000;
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
const SEALED = /^[\w-]{100,6800}$/;
const UID = /^[\w:-]{1,128}$/;

export class MeetingPlace {
  /** The account there is now, when it was first used, and its tries. */
  private held: AuthSession | null = null;
  private since = 0;
  private spent = 0;
  private asked: Promise<unknown> = Promise.resolve();
  /** When the last try was paid. */
  private paidAt = 0;
  /** How far the server's clock is ahead of ours. */
  private ahead = 0;
  private hasLeft = false;
  /** The last thing we asked for got an answer, if only a no. */
  isReached = false;
  private readonly account = `${ACCOUNT}:${(places += 1)}`;

  constructor(private readonly own?: MeetDeps) {}

  private readonly patiently = async (
    url: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PATIENCE_MS);
    this.isReached = false;
    try {
      const response = await (this.deps.fetchImpl ?? fetch)(url, {
        ...init,
        signal: controller.signal,
      });
      this.isReached = true;
      return response;
    } finally {
      clearTimeout(timer);
    }
  };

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
    if (this.hasLeft) return null;
    const asked = this.signIn();
    this.asked = asked;
    const session = await asked;
    if (session && session.uid !== this.held?.uid) {
      this.since = Date.now();
      this.spent = 0;
    }
    if (session) this.held = session;
    return session;
  }

  private async signIn(): Promise<AuthSession | null> {
    try {
      if (this.deps.getSession) return await this.deps.getSession();
      if (!this.isOnline()) return null;
      void leaderboardAppCheckHeaders(this.deps);
      return await getIdToken({
        storageKey: this.account,
        storage: null,
        fetchImpl: this.patiently,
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
      const response = await this.patiently(url, {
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
      const cost = isMaker ? MAKING : 1;
      if (this.spent + cost <= TRIES) {
        const status = await this.commit(
          this.set(
            `ttTries/${session.uid}`,
            {
              game: { stringValue: id },
              isMaker: { booleanValue: isMaker },
              n: { integerValue: String(this.spent + cost) },
              expireAt: this.due(TRIES_MS),
            },
            {
              updateTransforms: [
                { fieldPath: "at", setToServerValue: "REQUEST_TIME" },
              ],
            }
          )
        );
        if (status === 200) {
          this.paidAt = Date.now();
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

  /** Done with this account: the next word is another's. */
  private renew(): void {
    const old = this.held;
    this.held = null;
    if (this.deps.renew) this.deps.renew();
    else dropCachedToken(this.account);
    if (old) void this.forget(old);
  }

  /** The rules won't know an old account much longer. */
  private freshen(): void {
    if (this.held && Date.now() - this.since > FRESH_MS) this.renew();
  }

  // ---- The maker's side

  /** Puts a game up. "taken": other people have that number. */
  async open(id: string, key: string): Promise<"ok" | "taken" | "error"> {
    this.freshen();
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
    this.freshen();
    if (!(await this.pay(id, false))) return "error";
    const path = `ttMeet/${id}`;
    const found = await this.read(path);
    // Not there, or run out: the rules say no more than that.
    if (found === "refused") return "none";
    if (found === null) return "error";
    const fields = found.get(path);
    if (fields === null) return "none";
    const host = text(fields, "host", UID);
    const key = text(fields, "key", KEY);
    return host && key ? { host, key } : "none";
  }

  /** Leaves `offer` at the first free seat, which uses up the try. */
  async knock(
    id: string,
    game: Waiting,
    key: string,
    offer: string
  ): Promise<SeatNo | "full" | "error"> {
    // Ours was long in coming: what was paid for the look has run out.
    if (Date.now() - this.paidAt > PAID_MS && !(await this.pay(id, false)))
      return "error";
    const session = await this.session();
    if (!session) return "error";
    for (const seat of SEATS) {
      const status = await this.commit(
        ...(isWayBack(id)
          ? []
          : [
              this.set(
                `ttTries/${session.uid}`,
                { seat: { stringValue: String(seat) } },
                { updateMask: { fieldPaths: ["seat"] } }
              ),
            ]),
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

  /**
   * Nobody new. A number stays where it is, shut, for ten minutes: gone, it
   * would be anybody's to take, and whoever types it late would find them.
   */
  async close(id: string): Promise<void> {
    if (isWayBack(id))
      return void (await this.commit({ delete: this.name(`ttMeet/${id}`) }));
    if (!this.held) return;
    await this.commit(
      this.set(
        `ttMeet/${id}`,
        { host: { stringValue: this.held.uid } },
        {
          updateMask: { fieldPaths: ["host"] },
          updateTransforms: [
            { fieldPath: "expireAt", setToServerValue: "REQUEST_TIME" },
          ],
        }
      )
    );
  }

  /** Nothing more to say here, ever: the account goes. */
  async leave(): Promise<void> {
    this.hasLeft = true;
    // One that is only now being made would be left behind.
    await this.asked;
    if (this.held) this.renew();
  }

  private async forget({ uid, idToken }: AuthSession): Promise<void> {
    if (this.deps.deleteAccount)
      return this.deps.deleteAccount({ uid, idToken });
    if (this.deps.getSession) return;
    const { apiKey } = this.deps.config ?? firebaseConfig;
    try {
      await fetch(`${DELETE_URL}?key=${apiKey}`, {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
    } catch {
      // It holds nothing, and no device remembers it.
    }
  }
}
