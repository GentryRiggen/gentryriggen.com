import type {
  ApiError,
  ApiErrorCode,
  Device,
  KidColor,
  LookedAt,
  ParentKid,
  ParentRound,
  Review,
  RoundFilter,
  RoundSummary,
} from "../api";
import type { Levels, Question } from "../types";
import type { ParentSession } from "./parentSession";

/** offline: no answer came. Otherwise it is the function's own word for it. */
export interface ParentFailure {
  why: "offline" | ApiErrorCode;
  /** With "unsettled": what the parent still has to decide, and to look at. */
  questions?: string[];
  answers?: string[];
}

export type ParentReply<T> =
  { ok: true; value: T } | ({ ok: false } & ParentFailure);

export interface KidFields {
  name: string;
  color: KidColor;
  levels: Levels;
}

export interface KidChange extends Partial<Omit<KidFields, "levels">> {
  levels?: Partial<Levels>;
}

export interface ParentApi {
  rounds(status: RoundFilter): Promise<ParentReply<{ rounds: RoundSummary[] }>>;
  round(id: string): Promise<ParentReply<{ round: ParentRound }>>;
  deleteRound(id: string): Promise<ParentReply<object>>;
  review(
    id: string,
    review: Review
  ): Promise<ParentReply<{ round: ParentRound }>>;
  /** Looked at, and nothing decided. */
  seen(
    id: string,
    seenFlags: string[]
  ): Promise<ParentReply<{ round: ParentRound }>>;
  /** A recording, only ever kept in memory. */
  clip(answerId: string): Promise<ParentReply<Blob>>;
  questions(): Promise<ParentReply<{ questions: Question[] }>>;
  kids(): Promise<ParentReply<{ kids: ParentKid[] }>>;
  addKid(fields: KidFields): Promise<ParentReply<{ id: string }>>;
  changeKid(id: string, change: KidChange): Promise<ParentReply<object>>;
  deleteKid(id: string): Promise<ParentReply<object>>;
  pairCode(): Promise<ParentReply<{ code: string; expiresAt: number }>>;
  devices(): Promise<ParentReply<{ devices: Device[] }>>;
  unpair(id: string): Promise<ParentReply<object>>;
}

/** The function may have to wake up first. */
const PATIENCE_MS = 40_000;

interface Call {
  method: string;
  path: string;
  body?: object;
  read?: (response: Response) => Promise<unknown>;
}

const json = (response: Response): Promise<unknown> =>
  response.json().catch(() => null);

type Session = Pick<ParentSession, "token" | "askAgain">;

export function createParentApi(base: string, session: Session): ParentApi {
  async function send(
    token: string,
    { method, path, body, read = json }: Call
  ): Promise<{ ok: boolean; said: unknown }> {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), PATIENCE_MS);
    try {
      const response = await fetch(base + path, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body && { "Content-Type": "application/json" }),
        },
        body: body && JSON.stringify(body),
        cache: "no-store",
        credentials: "omit",
        signal: stop.signal,
      });
      const { ok } = response;
      // Inside the time limit: a reply can stop halfway too.
      return { ok, said: await (ok ? read : json)(response) };
    } finally {
      clearTimeout(timer);
    }
  }

  async function call<T>(
    method: string,
    path: string,
    body?: object,
    read?: Call["read"]
  ): Promise<ParentReply<T>> {
    try {
      for (let isRetry = false; ; isRetry = true) {
        const token = await session.token();
        if (token === null) return { ok: false, why: "sign_in" };
        const { ok, said } = await send(token, { method, path, body, read });
        if (ok) return { ok: true, value: said as T };
        const refusal = (said ?? {}) as Partial<ApiError>;
        const { error = "broken", questions, answers } = refusal;
        const isSignIn = error === "sign_in" || error === "sign_in_again";
        // The password, then the very same thing again, so nothing is lost.
        if (isSignIn && !isRetry && (await session.askAgain())) continue;
        return {
          ok: false,
          why: error,
          ...(questions && { questions }),
          ...(answers && { answers }),
        };
      }
    } catch {
      return { ok: false, why: "offline" };
    }
  }

  const id = encodeURIComponent;
  return {
    rounds: (status) => call("GET", `/parent/rounds?status=${status}`),
    round: (roundId) => call("GET", `/parent/rounds/${id(roundId)}`),
    deleteRound: (roundId) => call("DELETE", `/parent/rounds/${id(roundId)}`),
    review: (roundId, review) =>
      call("POST", `/parent/rounds/${id(roundId)}/review`, review),
    seen: (roundId, seenFlags) => {
      const body: LookedAt = { seenFlags };
      return call("POST", `/parent/rounds/${id(roundId)}/seen`, body);
    },
    clip: (answerId) =>
      call("GET", `/parent/audio/${id(answerId)}`, undefined, async (r) => {
        const sound = await r.arrayBuffer();
        return new Blob([sound], { type: "audio/wav" });
      }),
    questions: () => call("GET", "/parent/questions"),
    kids: () => call("GET", "/parent/kids"),
    addKid: (fields) => call("POST", "/parent/kids", fields),
    changeKid: (kidId, change) =>
      call("PATCH", `/parent/kids/${id(kidId)}`, change),
    deleteKid: (kidId) => call("DELETE", `/parent/kids/${id(kidId)}`),
    pairCode: () => call("POST", "/parent/pair-code"),
    devices: () => call("GET", "/parent/devices"),
    unpair: (deviceId) => call("DELETE", `/parent/devices/${id(deviceId)}`),
  };
}
