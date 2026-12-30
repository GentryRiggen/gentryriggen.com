import type { AnswerBody, RoundView } from "../api";
import { newClientId, type Answer, type QuizApi } from "./api";
import { CLOSED, type Mic } from "./mic";
import { runMic } from "./micRunner";
import {
  HOW_TO_TALK,
  MIC_NOTES,
  NEARLY_THERE,
  NEW_ONE,
  NEXT_STEP,
  NO_MIC,
  NOTICES,
  QUESTION_NEXT,
  READ_FIRST,
  type Notice,
} from "./notes";
import type { Clip, Recorder } from "./recorder";
import type { Voice } from "./speech";
import { shapeOf, startWait, type Wait } from "./wait";

// One round on the iPad: what is read out and when, when the microphone may be
// open, and getting an answer to the function. No React here, so the order of
// things can be tested without a screen. The function decides everything about
// the answers; this only shows what it is sent.

export type Phase =
  /** What the function said about the last answer is being read out. */
  | "lead"
  /** Only something to read is on the screen, until they say they have. */
  | "passage"
  | "asking"
  /** An answer is on its way, or waiting for the internet. */
  | "checking"
  /** Nothing more to ask. */
  | "over";

/** What is being read out, and how far it has got. */
export interface Reading {
  what: "lead" | "say" | "passage" | "choice" | "note";
  /** The word it is at, or -1 before the first. */
  word: number;
}

export interface RoundState {
  view: RoundView;
  phase: Phase;
  /** Whether `view.lead` is about an answer given here, just now. */
  isFresh: boolean;
  /** It asks something else than it did before that answer. */
  isNewAsk: boolean;
  reading: Reading | null;
  /** 1 once they have asked for it another way. */
  wording: 0 | 1;
  mic: Mic;
  /** Goes at this question that gave no recording anybody could use. */
  micFailures: number;
  picked: string | null;
  /** How far the answer has got. Only while checking. */
  wait: Wait | null;
  /** The place on the line of the question that was finished just now. */
  finished: number | null;
  /** What he drew of it is on its way up there. */
  isHangingUp: boolean;
  /** Why the answer is still here. It is sent again by itself. */
  waitingFor: "internet" | "server" | null;
  notice: Notice | null;
}

export interface RoundStore {
  get(): RoundState;
  subscribe(notify: () => void): () => void;
  /** Reads the passage to them, if they would rather. */
  readToMe(): void;
  /** They have read it: on to the question. */
  haveRead(): void;
  /** Reads the question out again. */
  listen(): void;
  anotherWay(): void;
  /** Reads the last hint out again. */
  hearLead(): void;
  /** Past what is being said about the last answer. */
  goOn(): void;
  press(): void;
  /** After a refusal: opens the microphone, and records nothing yet. */
  retryMic(): void;
  lift(isCancel?: boolean): void;
  /** How loud the microphone is now, 0 to 1. null when nobody can tell. */
  level(): number | null;
  pick(choiceId: string): void;
  confirm(): void;
  startTyping(): void;
  type(words: string): void;
  /** `touchedAt`: when the finger came down, if it was one. */
  dontKnow(touchedAt?: number): void;
  /** Can't be said here and can't be typed: on to the next. */
  noMic(): void;
  tryNow(): void;
  hidden(): void;
  visible(): void;
  dispose(): void;
}

interface Options {
  api: Pick<QuizApi, "answer" | "round">;
  voice: Voice;
  recorder: Recorder;
  kidId: string;
  view: RoundView;
  /** Started just now. One they come back to can't be timed. */
  isNew: boolean;
  /** The round is over, or can't go on here. */
  onOver: (view: RoundView) => void;
  onSignedOut: () => void;
  onGone: () => void;
  now?: () => number;
}

const AFTER_LEAD_MS = 350;
/** A right answer is never over before he has jumped for it. */
const RIGHT_MS = 1_400;
/** With no voice, long enough to read why: a tap goes on sooner. */
const RIGHT_UNSAID_MS = 2_500;
const RIGHT_UNSAID_LETTER_MS = 60;
/** From his hands to the line. */
const HANG_UP_MS = 400;
/** A try that fails sooner than this changes nothing on the screen. */
const TRYING_MS = 500;
const LEVEL_MS = 80;
/** From a passage to its question, or back: time to look at the other one. */
const HANDOVER_MS = 700;
const RETRY_MS = [1_500, 3_000, 6_000, 10_000];
/** All that this turn may have read out, the likeliest first. */
const introTo = (part: RoundView["part"]) =>
  !part?.done ? NEW_ONE : part.left > 1 ? NEXT_STEP : NEARLY_THERE;

function saidIn({ ask, lead, readPassageToThem }: RoundView): string[] {
  const { say, otherWay, passage, choices = [], quietChoices } = ask ?? {};
  const labels = choices.map((one) =>
    "label" in one && !quietChoices ? one.label : undefined
  );
  return [
    lead,
    say,
    readPassageToThem ? passage : undefined,
    otherWay,
    ...labels,
  ].filter((text): text is string => text !== undefined);
}

/** After this many, typing or moving on is offered without being asked for. */
export const MIC_FAILURES = 2;

export function createRound(options: Options): RoundStore {
  const { api, voice, recorder, kidId } = options;
  const { onOver, onSignedOut, onGone, now = Date.now } = options;
  const listeners = new Set<() => void>();

  let state: RoundState = {
    view: options.view,
    phase: "asking",
    isFresh: false,
    isNewAsk: false,
    reading: null,
    wording: 0,
    mic: CLOSED,
    micFailures: 0,
    picked: null,
    wait: null,
    finished: null,
    isHangingUp: false,
    waitingFor: null,
    notice: null,
  };
  /** Goes up when what was being read, or waited for, no longer matters. */
  let run = 0;
  let isDisposed = false;
  let isHidden = false;
  /** Reading was cut off by leaving the app: to be taken up again. */
  let wasCutOff = false;

  // Thinking time: from the end of the question to the start of the answer.
  let askedAt: number | null = null;
  let beganAt: number | null = null;
  let isTimed = options.isNew;

  /** When the talk button was last let go of, one way or another. */
  let heldUntil = -Infinity;

  /** They have been told how to talk, or have shown that they know. */
  let knowsHow = false;

  /** The question they have been told how to go about. */
  let introduced: string | null = null;

  /**
   * The passage they have read, or had their chance to. With a hint they come
   * back to a question they had already begun.
   */
  let hasRead =
    options.view.feedback === "hint" ||
    options.view.feedback === "say_again" ||
    options.view.feedback === "once_more"
      ? options.view.ask?.passage
      : undefined;

  /** How loud they were, all through what is being recorded. */
  let levels: number[] = [];
  let sampler: ReturnType<typeof setInterval> | undefined;

  /** Still to be said aloud, before the question. */
  let unsaid: Notice | null = null;

  let wake: (() => void) | null = null;

  function set(change: Partial<RoundState>) {
    state = { ...state, ...change };
    listeners.forEach((notify) => notify());
  }

  const mic = runMic({
    recorder,
    now,
    onChange: (next) => {
      if (isDisposed) return;
      if (isHeld()) heldUntil = now();
      // A slip of the finger isn't the microphone's fault.
      const note = next.at === "closed" ? next.note : null;
      const failed = note !== null && note !== "too_short" ? 1 : 0;
      if (next.at === "listening") beganAt ??= now();
      sample(next.at === "listening");
      set({
        mic: next,
        micFailures: state.micFailures + failed,
        ...(next.at === "opening" && { notice: null }),
      });
      // Not at once: the microphone is let go right after this.
      // One lost by leaving the app is told on the way back.
      if (note && !isHidden) queueMicrotask(() => void tell(MIC_NOTES[note]));
      if (next.at === "refused") {
        queueMicrotask(() => void tell(`${NO_MIC.title}. ${NO_MIC.detail}`));
      }
    },
    onClip: ({ wav, ms }: Clip) => {
      if (!isDisposed && state.phase === "asking") void send({ wav }, ms);
    },
  });

  function sample(isListening: boolean) {
    if (!isListening) {
      clearInterval(sampler);
      sampler = undefined;
    } else if (!sampler) {
      levels = [];
      sampler = setInterval(() => {
        const level = recorder.level();
        if (level !== null) levels.push(level);
      }, LEVEL_MS);
    }
  }

  /** Reads one thing. False when it was cut short and nothing should follow. */
  async function read(
    mine: number,
    what: Reading["what"],
    text: string
  ): Promise<"on" | "off" | "silent"> {
    set({ reading: { what, word: -1 } });
    const isOnScreen = what === "passage" || what === "say" || what === "lead";
    const follow =
      isOnScreen && text !== QUESTION_NEXT
        ? (word: number) => {
            if (mine === run) set({ reading: { what, word } });
          }
        : undefined;
    const said = await voice.say(text, follow);
    if (mine !== run || isDisposed) return "off";
    set({ reading: null });
    return said === "silent" ? "silent" : "on";
  }

  /** Stops the voice, and whatever was to come after it. */
  function quiet(): number {
    run += 1;
    voice.hush();
    if (state.reading) set({ reading: null });
    return run;
  }

  /** Says what went wrong, for those who can't read it. */
  async function tell(text: string, thenWarm = false) {
    if (!isAsking() || isHidden) return;
    const said = await read(quiet(), "note", text);
    if (said !== "off" && thenWarm && !state.view.ask?.isTap) mic.warm();
  }

  /** `isAgain`: they asked for it. */
  async function readAsk(isAgain = false) {
    const { ask, readPassageToThem, check } = state.view;
    if (!ask) return;
    const mine = quiet();
    // Closed before a word is said: an open one makes iOS play voices thinly.
    mic.close();
    const say = state.wording === 1 ? (ask.otherWay ?? ask.say) : ask.say;
    const parts: [Reading["what"], string][] = [["say", say]];
    const mustExplain = !knowsHow && !ask.isTap && state.mic.at !== "refused";
    if (readPassageToThem && ask.passage) {
      const passage: [Reading["what"], string] = ["passage", ask.passage];
      // "Listen, then read it back" comes before; a question comes after.
      if (ask.isReadAloud) parts.push(passage);
      else parts.unshift(passage, ["say", QUESTION_NEXT]);
    }
    if (check && !isAgain && check.says) {
      parts.unshift(["lead", check.says]);
    } else if (check && isAgain && !say.startsWith(check.claim)) {
      // It is about his work, so that comes with it.
      parts.unshift(["passage", check.claim]);
    }
    const intro =
      !check &&
      // That it is one more, and a hard one, has just been said.
      !(state.view.tricky && !state.view.part?.done) &&
      introduced !== ask.say &&
      state.isNewAsk &&
      // They were told so, or have just come from reading for it.
      state.view.feedback !== "prove" &&
      !isTheirsToRead()
        ? introTo(state.view.part)
        : null;
    if (intro) parts.unshift(["note", intro]);
    if (mustExplain) parts.unshift(["note", HOW_TO_TALK]);
    if (unsaid) parts.unshift(["note", NOTICES[unsaid]]);
    let last: Reading["what"] = "note";
    for (const [what, text] of parts) {
      if (last !== "note" && last !== what) {
        // The screen turns to it first, and then the voice does.
        set({ reading: { what, word: -1 } });
        await new Promise((done) => setTimeout(done, HANDOVER_MS));
        if (mine !== run || isDisposed) return;
      }
      const said = await read(mine, what, text);
      if (said === "off") return;
      last = said === "on" ? what : "note";
      if (text === HOW_TO_TALK) knowsHow = true;
      if (text === intro) introduced = ask.say;
      if (what === "note") unsaid = null;
    }
    askedAt ??= now();
    if (!ask.isTap && !isHidden) mic.warm();
  }

  /** There is something to read that nobody reads to them. */
  function isTheirsToRead(): boolean {
    const { ask, readPassageToThem } = state.view;
    return !!ask?.passage && !readPassageToThem && !ask.isReadAloud;
  }

  /** What to do with it, which is in his bubble too. */
  async function tellToRead() {
    const mine = quiet();
    mic.close();
    if (unsaid && (await read(mine, "note", NOTICES[unsaid])) === "off") return;
    unsaid = null;
    await read(mine, "note", READ_FIRST);
  }

  function ask() {
    if (isTheirsToRead() && hasRead !== state.view.ask?.passage) {
      set({ phase: "passage" });
      if (isHidden) wasCutOff = true;
      else void tellToRead();
      return;
    }
    set({ phase: "asking" });
    if (isHidden) wasCutOff = true;
    else void readAsk();
  }

  async function lead() {
    const mine = quiet();
    mic.close();
    const { lead: words = "", feedback } = state.view;
    const isRight =
      feedback === "yes" ||
      feedback === "prove" ||
      state.view.check?.end !== undefined;
    const began = now();
    const said = await read(mine, "lead", words);
    // With no voice it is there to be read, until they go on.
    if (said === "off" || (said === "silent" && !isRight)) return;
    const least =
      said === "silent"
        ? RIGHT_UNSAID_MS + words.length * RIGHT_UNSAID_LETTER_MS
        : RIGHT_MS;
    const left = isRight ? least - (now() - began) : 0;
    await new Promise((done) =>
      setTimeout(done, Math.max(AFTER_LEAD_MS, left))
    );
    if (mine !== run || isDisposed) return;
    if (isRight && state.finished !== null) {
      set({ isHangingUp: true });
      await new Promise((done) => setTimeout(done, HANG_UP_MS));
      if (mine !== run || isDisposed) return;
    }
    afterLead();
  }

  function afterLead() {
    set({ finished: null, isHangingUp: false });
    if (state.view.ask) return ask();
    quiet();
    set({ phase: "over" });
    onOver(state.view);
  }

  function show(
    view: RoundView,
    isFresh: boolean,
    notice: Notice | null = null
  ) {
    voice.ready?.(saidIn(view));
    unsaid = notice;
    askedAt = null;
    beganAt = null;
    isTimed = isFresh && !isHidden;
    const isSameTurn =
      view.id === state.view.id && view.turn === state.view.turn;
    set({
      view,
      isFresh,
      isNewAsk: isFresh && view.ask?.say !== state.view.ask?.say,
      wait: null,
      finished:
        isFresh && view.index > state.view.index ? state.view.index : null,
      waitingFor: null,
      wording: isSameTurn ? state.wording : 0,
      picked: isSameTurn ? state.picked : null,
      notice,
      micFailures: view.turn === state.view.turn ? state.micFailures : 0,
    });
    // What he says about his own work comes with the next question about it.
    const isSaidThere = view.check?.says === view.lead && !view.check?.end;
    if (isFresh && view.lead && !isSaidThere) {
      set({ phase: "lead" });
      if (isHidden) wasCutOff = true;
      else void lead();
    } else {
      afterLead();
    }
  }

  function thinkMs(): number | null {
    if (!isTimed || askedAt === null || beganAt === null) return null;
    // They began before it had all been said.
    if (beganAt < askedAt) return null;
    return Math.max(1, Math.round(beganAt - askedAt));
  }

  function pause(ms: number): Promise<void> {
    return new Promise((done) => {
      const timer = setTimeout(done, ms);
      wake = () => {
        clearTimeout(timer);
        done();
      };
    });
  }

  /** Until the function has it, the same answer with the same id. */
  async function send(given: AnswerBody | { wav: Blob }, ms = 0) {
    beganAt ??= now();
    const mine = quiet();
    mic.close();
    const answer: Answer = {
      clientId: newClientId(),
      turn: state.view.turn,
      wording: state.wording,
      thinkMs: thinkMs(),
      given,
    };
    const isVoice = "wav" in given;
    const voice = isVoice ? shapeOf(levels) : null;
    set({ phase: "checking", notice: null });
    for (let tries = 0; ; tries += 1) {
      const stages = startWait({
        clipMs: isVoice ? ms : null,
        voice,
        now,
        onChange: (change) => {
          if (mine !== run || isDisposed || !state.wait) return;
          set({ wait: { ...state.wait, ...change } });
        },
      });
      const begin = () => set({ wait: stages.first, waitingFor: null });
      let trying: ReturnType<typeof setTimeout> | undefined;
      if (tries === 0) begin();
      else {
        // One that fails at once again doesn't flicker.
        trying = setTimeout(() => {
          if (mine === run && !isDisposed) begin();
        }, TRYING_MS);
      }
      const reply = await api.answer(state.view.id, answer, stages.onSent);
      clearTimeout(trying);
      const left = stages.stop();
      if (mine !== run || isDisposed) return;
      if (reply.ok) {
        if (left > 0) await new Promise((done) => setTimeout(done, left));
        if (mine !== run || isDisposed) return;
        return show(reply.value.round, true);
      }
      switch (reply.why) {
        case "offline":
        case "busy":
        case "broken":
        case "not_allowed":
          set({
            waitingFor: reply.why === "offline" ? "internet" : "server",
          });
          await pause(RETRY_MS[Math.min(tries, RETRY_MS.length - 1)]);
          if (mine !== run || isDisposed) return;
          break;
        case "sign_in":
          return onSignedOut();
        case "no_round":
        case "no_kid":
          return onGone();
        case "bad_audio":
        case "too_big":
        case "too_long":
          // It got there and was no use. The same question, once more. After
          // two, they can type it or move on: it may never be any use.
          set({
            phase: "asking",
            wait: null,
            waitingFor: null,
            notice: "say_it_again",
            micFailures: state.micFailures + ("wav" in given ? 1 : 0),
          });
          if (isHidden) {
            unsaid = "say_it_again";
            wasCutOff = true;
          } else void tell(NOTICES.say_it_again, true);
          return;
        default: {
          // Somebody else answered, or we are behind: show what is so now.
          const round = "round" in reply ? reply.round : undefined;
          return catchUp(mine, answer, reply.why === "turn_taken", round);
        }
      }
    }
  }

  async function catchUp(
    mine: number,
    { turn, given }: Answer,
    isTaken: boolean,
    known?: RoundView
  ) {
    let round = known;
    for (let tries = 0; !round; tries += 1) {
      const reply = await api.round(kidId);
      if (mine !== run || isDisposed) return;
      if (reply.ok) {
        if (!reply.value.round) return onGone();
        round = reply.value.round;
      } else if (reply.why === "sign_in") {
        return onSignedOut();
      } else if (reply.why === "no_kid") {
        return onGone();
      } else {
        set({ waitingFor: reply.why === "offline" ? "internet" : "server" });
        await pause(RETRY_MS[Math.min(tries, RETRY_MS.length - 1)]);
        if (mine !== run || isDisposed) return;
      }
    }
    if (round.turn !== turn || !round.ask) return show(round, false);
    // Still at the same question, so the answer was no use to anybody.
    if (!isTaken && "wav" in given) {
      set({ micFailures: state.micFailures + 1 });
    }
    show(round, false, isTaken ? "other_ipad" : "say_it_again");
  }

  const isAsking = () => state.phase === "asking" && !isDisposed;
  /** A finger is on the talk button, so any other touch is a palm. */
  const isHeld = () =>
    (state.mic.at === "opening" || state.mic.at === "listening") &&
    state.mic.isHeld;
  /** Making or sending something: no other answer may start. */
  const isBusy = () => !isAsking() || state.mic.at === "finishing" || isHeld();

  voice.ready?.(saidIn(options.view));
  // Begins where the round is. A lead in it is from last time.
  queueMicrotask(() => {
    if (!isDisposed) afterLead();
  });

  return {
    get: () => state,
    subscribe(notify) {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    readToMe() {
      const { ask } = state.view;
      if (state.phase !== "passage" || !ask?.passage) return;
      void read(quiet(), "passage", ask.passage);
    },
    haveRead() {
      if (state.phase !== "passage") return;
      hasRead = state.view.ask?.passage;
      quiet();
      ask();
    },
    listen() {
      if (isBusy()) return;
      void readAsk(true);
    },
    anotherWay() {
      if (isBusy() || !state.view.ask?.otherWay) return;
      set({ wording: state.wording === 1 ? 0 : 1 });
      void readAsk();
    },
    hearLead() {
      if (isBusy() || !state.view.lead) return;
      const mine = quiet();
      mic.close();
      void read(mine, "lead", state.view.lead).then((said) => {
        if (said !== "off" && !state.view.ask?.isTap && !isHidden) mic.warm();
      });
    },
    goOn() {
      if (state.phase !== "lead") return;
      afterLead();
    },
    press() {
      if (!isAsking() || state.view.ask?.isTap) return;
      // "I know it already!": the voice stops, then the microphone opens.
      quiet();
      knowsHow = true;
      introduced = state.view.ask?.say ?? null;
      mic.press();
    },
    retryMic() {
      if (!isAsking()) return;
      quiet();
      mic.retry();
    },
    lift: (isCancel) => mic.lift(isCancel),
    level: () => (state.mic.at === "listening" ? recorder.level() : null),
    pick(choiceId) {
      const { ask } = state.view;
      if (isBusy() || !ask?.isTap) return;
      const choice = ask.choices?.find(({ id }) => id === choiceId);
      if (!choice) return;
      beganAt ??= now();
      set({ picked: choiceId, notice: null });
      const mine = quiet();
      if ("label" in choice && !ask.quietChoices) {
        void read(mine, "choice", choice.label);
      }
    },
    confirm() {
      if (isBusy() || state.picked === null) return;
      void send({ tapped: state.picked });
    },
    startTyping() {
      if (isBusy()) return;
      beganAt ??= now();
      quiet();
      mic.close();
    },
    type(words) {
      if (isBusy() || !words.trim()) return;
      void send({ typed: words.trim() });
    },
    dontKnow(touchedAt) {
      if (!isAsking() || isHeld()) return;
      // A palm that lay there during the hold, and is only lifted now.
      if (touchedAt !== undefined && touchedAt <= heldUntil) return;
      void send({ dontKnow: true });
    },
    noMic() {
      if (isBusy() || state.view.ask?.isTap) return;
      void send({ noMic: true });
    },
    tryNow: () => wake?.(),
    hidden() {
      if (isHidden) return;
      isHidden = true;
      isTimed = false;
      wasCutOff =
        state.phase === "lead" ||
        (state.phase === "passage" && state.reading !== null) ||
        (isAsking() &&
          state.reading !== null &&
          state.reading.what !== "choice");
      if (state.phase !== "checking") quiet();
      mic.hidden();
    },
    visible() {
      if (!isHidden) return;
      isHidden = false;
      wake?.();
      if (state.phase === "lead") {
        if (wasCutOff) void lead();
      } else if (state.phase === "passage") {
        if (wasCutOff) void tellToRead();
      } else if (isAsking()) {
        // Off the ready microphone too: iOS may have taken it.
        if (wasCutOff) void readAsk();
        else if (state.mic.at === "closed" && state.mic.note) {
          void tell(MIC_NOTES[state.mic.note], true);
        } else if (!state.view.ask?.isTap && state.mic.at === "closed") {
          mic.warm();
        }
      }
      wasCutOff = false;
    },
    dispose() {
      if (isDisposed) return;
      isDisposed = true;
      quiet();
      wake?.();
      sample(false);
      mic.close();
      recorder.release();
      listeners.clear();
    },
  };
}
