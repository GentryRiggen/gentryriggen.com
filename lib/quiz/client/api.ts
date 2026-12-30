import type {
  AnswerBody,
  ApiError,
  ApiErrorCode,
  CurrentRound,
  Kid,
  RoundView,
} from "../api";
import { PATIENCE_MS } from "../api";
import { LOCAL_PORT } from "../localPort";

const LIVE = "https://us-central1-gentryriggen.cloudfunctions.net/quiz";
/** Nothing answers here unless somebody starts npm run quiz:dev. */
const LOCAL = `http://127.0.0.1:${LOCAL_PORT}`;

/**
 * Where the function is. Only the site as it ships, opened at its own address,
 * ever talks to the live one: not a dev server, not an e2e build, and not a
 * production build tried on this machine.
 */
export function apiBase(
  hostname: string,
  env: { isProduction: boolean; isE2e: boolean; override?: string }
): string {
  if (env.override) return env.override;
  const isHere = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(hostname);
  return env.isProduction && !env.isE2e && !isHere ? LIVE : LOCAL;
}

/** offline: no answer came. Otherwise it is the function's own word for it. */
export type Failure =
  { why: "offline" } | { why: ApiErrorCode; round?: RoundView };

export type Reply<T> = { ok: true; value: T } | ({ ok: false } & Failure);

/** One answer, kept as it is until the function has it. */
export interface Answer {
  /** The same however often it is sent, so it counts once. */
  clientId: string;
  turn: number;
  /** Which way of asking was heard last. */
  wording: 0 | 1;
  /** null when it can't be known: they left the app, say. */
  thinkMs: number | null;
  given: AnswerBody | { wav: Blob };
}

export interface QuizApi {
  pair(code: string): Promise<Reply<{ deviceKey: string }>>;
  kids(): Promise<Reply<{ kids: Kid[] }>>;
  round(kidId: string): Promise<Reply<CurrentRound>>;
  start(kidId: string): Promise<Reply<{ round: RoundView }>>;
  answer(roundId: string, answer: Answer): Promise<Reply<{ round: RoundView }>>;
  /** Wakes the function's ears. Nobody waits for it. */
  warm(): void;
}

function query(params: Record<string, string | number | null>): string {
  return Object.entries(params)
    .filter(([, value]) => value !== null)
    .map(([name, value]) => `${name}=${encodeURIComponent(String(value))}`)
    .join("&");
}

export function createQuizApi(
  base: string,
  deviceKey: () => string | null
): QuizApi {
  async function call<T>(
    method: "GET" | "POST",
    path: string,
    body?: object | Blob
  ): Promise<Reply<T>> {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), PATIENCE_MS);
    // iOS can leave a request hanging long after the Wi-Fi has gone.
    const gone = () => stop.abort();
    window.addEventListener("offline", gone);
    try {
      const key = deviceKey();
      const isSound = body instanceof Blob;
      const response = await fetch(base + path, {
        method,
        headers: {
          ...(key && { Authorization: `Bearer ${key}` }),
          ...(body && {
            "Content-Type": isSound ? "audio/wav" : "application/json",
          }),
        },
        body: body && (isSound ? body : JSON.stringify(body)),
        cache: "no-store",
        credentials: "omit",
        signal: stop.signal,
      });
      const answered: unknown = await response.json().catch(() => null);
      if (response.ok) return { ok: true, value: answered as T };
      const { error = "broken", round } = (answered ?? {}) as Partial<ApiError>;
      return { ok: false, why: error, ...(round && { round }) };
    } catch {
      return { ok: false, why: "offline" };
    } finally {
      clearTimeout(timer);
      window.removeEventListener("offline", gone);
    }
  }

  const id = encodeURIComponent;
  return {
    pair: (code) => call("POST", "/pair", { code }),
    kids: () => call("GET", "/kids"),
    round: (kidId) => call("GET", `/kids/${id(kidId)}/round`),
    start: (kidId) => call("POST", `/kids/${id(kidId)}/round`),
    answer: (roundId, { clientId, turn, wording, thinkMs, given }) => {
      const params = query({ turn, clientId, wording, thinkMs });
      return call(
        "POST",
        `/rounds/${id(roundId)}/answers?${params}`,
        "wav" in given ? given.wav : given
      );
    },
    warm: () => {
      void call("GET", "/warm");
    },
  };
}

/** crypto.randomUUID is newer than some of our iPads. */
export function newClientId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
