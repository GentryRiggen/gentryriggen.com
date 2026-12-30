import type {
  ApiError,
  ApiErrorCode,
  Device,
  KidColor,
  LookedAt,
  NewNote,
  NoDraft,
  Note,
  ParentKid,
  ParentRound,
  Pretended,
  Review,
  RoundFilter,
  RoundSummary,
  TryAnswer,
  TryState,
  TryView,
} from "../api";
import { PATIENCE_MS as JUDGING_MS } from "../api";
import type { GrownBoat } from "../boat/view";
import {
  SET_PATIENCE_MS,
  type Declined,
  type DraftRequest,
  type GiveAgain,
  type ParentSet,
  type SetCard,
  type SetChange,
} from "../sets";
import type { UndoMove } from "../levels/view";
import type { Levels, Question, SkillId } from "../types";
import { zoneHere, type Answer } from "./api";
import type { ParentSession } from "./parentSession";

/** offline: no answer came. Otherwise it is the function's own word for it. */
export interface ParentFailure {
  why: "offline" | ApiErrorCode;
  /** With "unsettled": what the parent still has to decide, and to look at. */
  questions?: string[];
  answers?: string[];
  /** With "no_draft": what came between, if the function said. */
  reason?: NoDraft;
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
  focus?: SkillId[];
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
  /** Their boat, and what it says to a grown-up. */
  boat(kidId: string): Promise<ParentReply<GrownBoat>>;
  /** Wakes a skill that rests, or lets it rest again. */
  wake(
    kidId: string,
    skill: SkillId,
    isAwake: boolean
  ): Promise<ParentReply<object>>;
  /** Takes back one move. "level_changed": it was changed again since. */
  undo(kidId: string, move: UndoMove): Promise<ParentReply<object>>;
  pairCode(): Promise<ParentReply<{ code: string; expiresAt: number }>>;
  devices(): Promise<ParentReply<{ devices: Device[] }>>;
  unpair(id: string): Promise<ParentReply<object>>;
  // What the grown-up has to say about the game.
  notes(): Promise<ParentReply<{ notes: Note[] }>>;
  addNote(note: NewNote): Promise<ParentReply<{ id: string }>>;
  addNoteClip(id: string, wav: Blob): Promise<ParentReply<object>>;
  deleteNote(id: string): Promise<ParentReply<object>>;
  // Sets of their own. An older function knows none of these: "not_found".
  sets(): Promise<ParentReply<{ sets: ParentSet[] }>>;
  set(id: string): Promise<ParentReply<{ set: ParentSet }>>;
  /** Claude writes it, which may take over a minute. */
  draftSet(
    draft: DraftRequest
  ): Promise<ParentReply<{ set: ParentSet } | Declined>>;
  /** A second look at a draft, by Claude without the answers. */
  checkSet(id: string): Promise<ParentReply<{ set: ParentSet }>>;
  /** One more, unlike the ones in `asked`. */
  anotherQuestion(like: {
    topic: string;
    kidId: string;
    asked: string[];
  }): Promise<ParentReply<{ question: SetCard } | Declined>>;
  /** From then on the children it is for get it. */
  saveSet(
    id: string,
    change: SetChange
  ): Promise<ParentReply<{ set: ParentSet }>>;
  /** All of it once more, for some of the children who have it. */
  giveAgain(id: string, again: GiveAgain): Promise<ParentReply<object>>;
  deleteSet(id: string): Promise<ParentReply<object>>;
  // Trying it out. Nothing of it is kept, here or there.
  /** Wakes the function's ears. Nobody waits for it. */
  tryWarm(): void;
  /** What this child would be asked now, without the ones in `not`. */
  tryDeal(
    kidId: string,
    not: string[],
    /** From this set, given to them or not. */
    set?: string
  ): Promise<ParentReply<{ questionIds: string[] }>>;
  tryShow(state: TryState): Promise<ParentReply<TryView>>;
  tryPretend(state: TryState, as: Pretended): Promise<ParentReply<TryAnswer>>;
  tryAnswer(state: TryState, answer: Answer): Promise<ParentReply<TryAnswer>>;
}

/** The function may have to wake up first. */
const PATIENCE_MS = 40_000;

interface Call {
  method: string;
  path: string;
  body?: object | Blob;
  read?: (response: Response) => Promise<unknown>;
  patienceMs?: number;
}

const json = (response: Response): Promise<unknown> =>
  response.json().catch(() => null);

type Session = Pick<ParentSession, "token" | "askAgain">;

export function createParentApi(base: string, session: Session): ParentApi {
  async function send(
    token: string,
    { method, path, body, read = json, patienceMs = PATIENCE_MS }: Call
  ): Promise<{ ok: boolean; said: unknown }> {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), patienceMs);
    const isSound = body instanceof Blob;
    try {
      const response = await fetch(base + path, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body && {
            "Content-Type": isSound ? "audio/wav" : "application/json",
          }),
        },
        body: isSound ? body : body && JSON.stringify(body),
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
    body?: Call["body"],
    more: Pick<Call, "read" | "patienceMs"> = {}
  ): Promise<ParentReply<T>> {
    try {
      for (let isRetry = false; ; isRetry = true) {
        const token = await session.token();
        if (token === null) return { ok: false, why: "sign_in" };
        const { ok, said } = await send(token, {
          method,
          path,
          body,
          ...more,
        });
        if (ok) return { ok: true, value: said as T };
        const refusal = (said ?? {}) as Partial<ApiError>;
        const { error = "broken", questions, answers, reason } = refusal;
        const isSignIn = error === "sign_in" || error === "sign_in_again";
        // The password, then the very same thing again, so nothing is lost.
        if (isSignIn && !isRetry && (await session.askAgain())) continue;
        return {
          ok: false,
          why: error,
          ...(questions && { questions }),
          ...(answers && { answers }),
          ...(reason && { reason }),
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
    review: (roundId, review) => {
      const zone = id(zoneHere());
      return call(
        "POST",
        `/parent/rounds/${id(roundId)}/review?zone=${zone}`,
        review
      );
    },
    seen: (roundId, seenFlags) => {
      const body: LookedAt = { seenFlags };
      return call("POST", `/parent/rounds/${id(roundId)}/seen`, body);
    },
    clip: (answerId) =>
      call("GET", `/parent/audio/${id(answerId)}`, undefined, {
        read: async (r) => {
          const sound = await r.arrayBuffer();
          return new Blob([sound], { type: "audio/wav" });
        },
      }),
    questions: () => call("GET", "/parent/questions"),
    kids: () => call("GET", "/parent/kids"),
    addKid: (fields) => call("POST", "/parent/kids", fields),
    changeKid: (kidId, change) =>
      call("PATCH", `/parent/kids/${id(kidId)}`, change),
    deleteKid: (kidId) => call("DELETE", `/parent/kids/${id(kidId)}`),
    boat: (kidId) => {
      const zone = id(zoneHere());
      return call("GET", `/parent/kids/${id(kidId)}/boat?zone=${zone}`);
    },
    wake: (kidId, skill, isAwake) =>
      call("POST", `/parent/kids/${id(kidId)}/wake`, { skill, isAwake }),
    undo: (kidId, { skill, at, from, to }) =>
      call("POST", `/parent/kids/${id(kidId)}/undo`, { skill, at, from, to }),
    pairCode: () => call("POST", "/parent/pair-code"),
    devices: () => call("GET", "/parent/devices"),
    unpair: (deviceId) => call("DELETE", `/parent/devices/${id(deviceId)}`),
    notes: () => call("GET", "/parent/notes"),
    addNote: (note) => call("POST", "/parent/notes", note),
    addNoteClip: (noteId, wav) =>
      call("POST", `/parent/notes/${id(noteId)}/clip`, wav),
    deleteNote: (noteId) => call("DELETE", `/parent/notes/${id(noteId)}`),
    tryWarm: () => {
      void call("GET", "/parent/try/warm");
    },
    sets: () => call("GET", "/parent/sets"),
    set: (setId) => call("GET", `/parent/sets/${id(setId)}`),
    draftSet: (draft) =>
      call("POST", "/parent/sets/draft", draft, {
        patienceMs: SET_PATIENCE_MS,
      }),
    checkSet: (setId) =>
      call("POST", `/parent/sets/${id(setId)}/check`, undefined, {
        patienceMs: SET_PATIENCE_MS,
      }),
    anotherQuestion: (like) =>
      call("POST", "/parent/sets/another", like, {
        patienceMs: SET_PATIENCE_MS,
      }),
    saveSet: (setId, change) =>
      call("POST", `/parent/sets/${id(setId)}`, change),
    giveAgain: (setId, again) =>
      call("POST", `/parent/sets/${id(setId)}/again`, again),
    deleteSet: (setId) => call("DELETE", `/parent/sets/${id(setId)}`),
    tryDeal: (kidId, not, set) =>
      call("POST", "/parent/try/deal", { kidId, not, ...(set && { set }) }),
    tryShow: (state) => call("POST", "/parent/try/show", state),
    tryPretend: (state, as) =>
      call("POST", "/parent/try/pretend", { state, as }),
    tryAnswer: (state, { clientId, turn, wording, thinkMs, given }) => {
      const query = new URLSearchParams({
        turn: String(turn),
        clientId,
        wording: String(wording),
        ...(thinkMs !== null && { thinkMs: String(thinkMs) }),
        state: JSON.stringify(state),
      });
      const body = "wav" in given ? given.wav : given;
      return call("POST", `/parent/try/answers?${query}`, body, {
        patienceMs: JUDGING_MS,
      });
    },
  };
}
