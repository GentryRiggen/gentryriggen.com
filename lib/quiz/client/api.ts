import type {
  AnswerBody,
  ApiError,
  ApiErrorCode,
  CurrentRound,
  Kid,
  KidColor,
  RoundView,
  StartBody,
} from "../api";
import { PATIENCE_MS } from "../api";
import type { KidBoat } from "../boat/view";
import { LOCAL_PORT } from "../localPort";
import type { SkillId } from "../types";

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
  /** `set`: a round of one of `sets`, and not an ordinary one. */
  start(kidId: string, set?: string): Promise<Reply<{ round: RoundView }>>;
  /**
   * `onSent`: how much of a recording has gone, 0 to 1, for as long as it is on
   * its way. Not everything that stands in for the function can tell.
   */
  answer(
    roundId: string,
    answer: Answer,
    onSent?: (part: number) => void
  ): Promise<Reply<{ round: RoundView }>>;
  /** All they have learned. An older function has never heard of it. */
  boat(kidId: string): Promise<Reply<KidBoat>>;
  /** Wakes one that rests. Only ever for a room that says it does. */
  wake(kidId: string, skill: SkillId): Promise<Reply<unknown>>;
  /** One about it in the next round. Only for a room that says they may. */
  ask(kidId: string, skill: SkillId): Promise<Reply<unknown>>;
  /** The ink they picked. An older function has never heard of it. */
  color(kidId: string, color: KidColor): Promise<Reply<unknown>>;
  /** Wakes the function's ears. Nobody waits for it. */
  warm(): void;
}

/** "America/Denver": where a day begins and ends. */
export const zoneHere = (): string =>
  Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";

function query(params: Record<string, string | number | null>): string {
  return Object.entries(params)
    .filter(([, value]) => value !== null)
    .map(([name, value]) => `${name}=${encodeURIComponent(String(value))}`)
    .join("&");
}

/** What `fetch` gives back, as far as it is used here. */
interface Answered {
  ok: boolean;
  json(): Promise<unknown>;
}

/** Sends a body and says how far it has got, which `fetch` can't. */
function upload(
  url: string,
  headers: Record<string, string>,
  body: Blob,
  signal: AbortSignal,
  onSent: (part: number) => void
): Promise<Answered> {
  return new Promise((done, fail) => {
    const request = new XMLHttpRequest();
    request.open("POST", url);
    for (const [name, value] of Object.entries(headers)) {
      request.setRequestHeader(name, value);
    }
    request.upload.onprogress = ({ loaded, total }) => {
      if (total > 0) onSent(Math.min(1, loaded / total));
    };
    request.upload.onload = () => onSent(1);
    request.onload = () =>
      done({
        ok: request.status >= 200 && request.status < 300,
        json: async () => JSON.parse(request.responseText) as unknown,
      });
    request.onerror = () => fail(new Error("not sent"));
    request.onabort = () => fail(new Error("given up on"));
    signal.addEventListener("abort", () => request.abort());
    request.send(body);
  });
}

export function createQuizApi(
  base: string,
  deviceKey: () => string | null
): QuizApi {
  async function call<T>(
    method: "GET" | "POST",
    path: string,
    body?: object | Blob,
    onSent?: (part: number) => void
  ): Promise<Reply<T>> {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), PATIENCE_MS);
    // iOS can leave a request hanging long after the Wi-Fi has gone.
    const gone = () => stop.abort();
    window.addEventListener("offline", gone);
    try {
      const key = deviceKey();
      const isSound = body instanceof Blob;
      const headers = {
        ...(key && { Authorization: `Bearer ${key}` }),
        ...(body && {
          "Content-Type": isSound ? "audio/wav" : "application/json",
        }),
      };
      const response: Answered =
        isSound && onSent
          ? await upload(base + path, headers, body, stop.signal, onSent)
          : await fetch(base + path, {
              method,
              headers,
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
    start: (kidId, set) => {
      const body: StartBody | undefined = set === undefined ? set : { set };
      return call("POST", `/kids/${id(kidId)}/round`, body);
    },
    answer: (roundId, { clientId, turn, wording, thinkMs, given }, onSent) => {
      const params = query({ turn, clientId, wording, thinkMs });
      return call(
        "POST",
        `/rounds/${id(roundId)}/answers?${params}`,
        "wav" in given ? given.wav : given,
        onSent
      );
    },
    boat: (kidId) =>
      call("GET", `/kids/${id(kidId)}/boat?${query({ zone: zoneHere() })}`),
    wake: (kidId, skill) => call("POST", `/kids/${id(kidId)}/wake`, { skill }),
    ask: (kidId, skill) => call("POST", `/kids/${id(kidId)}/ask`, { skill }),
    color: (kidId, color) =>
      call("POST", `/kids/${id(kidId)}/color`, { color }),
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
