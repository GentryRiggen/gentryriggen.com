import { MAX_CLIP_MS } from "../api";

// The microphone, as one table. Every way it can go is here and nowhere else:
// `step` takes what it is doing and what happened, and says what it does now
// and what to do about it. The rule that keeps a child from getting stuck: a
// state either has a deadline that ends it, or shows a button that works.

/** Why the last go didn't give a recording. Said kindly on the button. */
export type MicNote =
  /** It didn't open in time. */
  | "slow"
  | "too_short"
  /** It ran, and there was no sound in it at all. */
  | "silent"
  /** A call, another app, or the page being hidden took it. */
  | "lost"
  | "broken";

/** No microphone to be had until somebody does something about it. */
export type MicRefusal = "denied" | "none";

export type Mic = {
  /** Which opening this is, so what a given-up one does late is ignored. */
  attempt: number;
} & (
  | { at: "closed"; note: MicNote | null }
  /** Opening ahead of the press, once the question has been read out. */
  /** `isRetry`: asked for by a button, so how it ends has to be told. */
  | { at: "warming"; since: number; isRetry?: true }
  /** Open, and waiting for a press. */
  | { at: "ready" }
  /** Pressed: "Getting ready". `isOpen` once only the recorder is awaited. */
  | {
      at: "opening";
      since: number;
      isHeld: boolean;
      isOpen: boolean;
      isSlow: boolean;
    }
  /**
   * Recording is really running. `isHeld`: letting go ends it. `heldFrom`: it
   * was pressed again just after it began, so that is where a hold is timed from.
   */
  | { at: "listening"; since: number; isHeld: boolean; heldFrom?: number }
  /** Turning it into a file. */
  | { at: "finishing"; since: number }
  | { at: "refused"; why: MicRefusal }
);

export type MicEvent =
  /** The question has been read out: get ready for the answer. */
  | { type: "WARM"; now: number }
  /** Refused before, and a grown-up may have helped. Nobody is talking yet. */
  | { type: "RETRY"; now: number }
  | { type: "PRESS"; now: number }
  /** `isCancel`: iOS took the finger away, nobody lifted it. */
  | { type: "LIFT"; now: number; isCancel?: boolean }
  /** Something is about to be read out, or the question is over. */
  | { type: "CLOSE" }
  | { type: "HIDDEN" }
  | { type: "TICK"; now: number }
  | { type: "OPENED"; attempt: number }
  | { type: "NOT_OPENED"; attempt: number; why: MicRefusal | "broken" }
  | { type: "RECORDING"; attempt: number; now: number }
  | { type: "RECORDER_BROKE"; attempt: number }
  | { type: "LOST"; attempt: number }
  | { type: "CLIP"; attempt: number }
  | {
      type: "NO_CLIP";
      attempt: number;
      why: "too_short" | "silent" | "broken";
    };

/** What the runner does to the real microphone. */
export type MicEffect = "open" | "record" | "finish" | "close" | "deliver";

export interface MicStep {
  mic: Mic;
  effects: MicEffect[];
}

export const SLOW_MS = 1_500;
export const OPEN_MS = 5_000;
export const FINISH_MS = 20_000;
/** A press shorter than this is a tap: it listens until the next one. */
export const TAP_MS = 400;

export const CLOSED: Mic = { at: "closed", attempt: 0, note: null };

/** When this state does something by itself, or null if a button ends it. */
export function deadline(mic: Mic): number | null {
  switch (mic.at) {
    case "warming":
      return mic.since + OPEN_MS;
    case "opening":
      return mic.since + (mic.isSlow ? OPEN_MS : SLOW_MS);
    case "listening":
      return mic.since + MAX_CLIP_MS;
    case "finishing":
      return mic.since + FINISH_MS;
    default:
      return null;
  }
}

const stay = (mic: Mic): MicStep => ({ mic, effects: [] });

const close = ({ attempt }: Mic, note: MicNote | null = null): MicStep => ({
  mic: { at: "closed", attempt, note },
  effects: ["close"],
});

const finish = ({ attempt }: Mic, now: number): MicStep => ({
  mic: { at: "finishing", attempt, since: now },
  effects: ["finish"],
});

/** Everything but a clip being made, which is safely off the microphone. */
const isHolding = ({ at }: Mic) =>
  at === "warming" || at === "ready" || at === "opening" || at === "listening";

function press(mic: Mic, now: number): MicStep {
  const opening = {
    at: "opening",
    since: now,
    isHeld: true,
    isOpen: false,
    isSlow: false,
  } as const;
  switch (mic.at) {
    case "closed":
    case "refused":
      return {
        mic: { ...opening, attempt: mic.attempt + 1 },
        effects: ["open"],
      };
    // It is on its way already, with a fresh five seconds.
    case "warming":
      return stay({ ...opening, attempt: mic.attempt });
    case "ready":
      return {
        mic: { ...opening, attempt: mic.attempt, isOpen: true },
        effects: ["record"],
      };
    // The second tap of a double one, or a hold after all: letting go tells.
    case "listening":
      return now - mic.since >= TAP_MS
        ? finish(mic, now)
        : stay({ ...mic, isHeld: true, heldFrom: now });
    // Let go before it was ready, and now held again.
    case "opening":
      return stay({ ...mic, isHeld: true });
    case "finishing":
      return stay(mic);
  }
}

/**
 * Letting go before it is ready doesn't cancel: it goes on to listen until the
 * next tap. So does a finger iOS took away.
 */
function lift(mic: Mic, now: number, isCancel: boolean): MicStep {
  if (mic.at === "opening") return stay({ ...mic, isHeld: false });
  if (mic.at !== "listening" || !mic.isHeld) return stay(mic);
  return !isCancel && now - (mic.heldFrom ?? mic.since) >= TAP_MS
    ? finish(mic, now)
    : stay({ ...mic, isHeld: false });
}

function tick(mic: Mic, now: number): MicStep {
  const due = deadline(mic);
  if (due === null || now < due) return stay(mic);
  switch (mic.at) {
    case "warming":
      return close(mic, mic.isRetry ? "slow" : null);
    case "opening":
      return now < mic.since + OPEN_MS
        ? stay({ ...mic, isSlow: true })
        : close(mic, "slow");
    case "listening":
      return finish(mic, now);
    default:
      return close(mic, "broken");
  }
}

export function step(mic: Mic, event: MicEvent): MicStep {
  switch (event.type) {
    case "WARM":
      return mic.at === "closed"
        ? {
            mic: {
              at: "warming",
              attempt: mic.attempt + 1,
              since: event.now,
            },
            effects: ["open"],
          }
        : stay(mic);
    case "RETRY":
      return mic.at === "refused"
        ? {
            mic: {
              at: "warming",
              attempt: mic.attempt + 1,
              since: event.now,
              isRetry: true,
            },
            effects: ["open"],
          }
        : stay(mic);
    case "PRESS":
      return press(mic, event.now);
    case "LIFT":
      return lift(mic, event.now, event.isCancel === true);
    case "CLOSE":
      // Refused is kept: the next question needs the same help.
      return mic.at === "refused" ? stay(mic) : close(mic);
    case "HIDDEN":
      if (!isHolding(mic)) return stay(mic);
      return close(mic, mic.at === "listening" ? "lost" : null);
    case "TICK":
      return tick(mic, event.now);
  }

  // The rest come from the microphone itself, perhaps from one given up on.
  if (event.attempt !== mic.attempt) return stay(mic);
  switch (event.type) {
    case "OPENED":
      if (mic.at === "warming") {
        return stay({ at: "ready", attempt: mic.attempt });
      }
      return mic.at === "opening" && !mic.isOpen
        ? { mic: { ...mic, isOpen: true }, effects: ["record"] }
        : stay(mic);
    case "NOT_OPENED":
      // Nobody has asked for it yet, and Safari may only say yes to a press.
      if (mic.at === "warming" && !mic.isRetry) return close(mic);
      if (mic.at !== "opening" && mic.at !== "warming") return stay(mic);
      return event.why === "broken"
        ? close(mic, "broken")
        : {
            mic: { at: "refused", attempt: mic.attempt, why: event.why },
            effects: ["close"],
          };
    case "RECORDING":
      return mic.at === "opening" && mic.isOpen
        ? stay({
            at: "listening",
            attempt: mic.attempt,
            since: event.now,
            isHeld: mic.isHeld,
          })
        : stay(mic);
    case "RECORDER_BROKE":
      return mic.at === "opening" || mic.at === "listening"
        ? close(mic, "broken")
        : stay(mic);
    case "LOST":
      if (!isHolding(mic)) return stay(mic);
      return close(
        mic,
        mic.at === "warming" || mic.at === "ready" ? null : "lost"
      );
    case "CLIP":
      return mic.at === "finishing"
        ? {
            mic: { at: "closed", attempt: mic.attempt, note: null },
            effects: ["close", "deliver"],
          }
        : stay(mic);
    case "NO_CLIP":
      return mic.at === "finishing" ? close(mic, event.why) : stay(mic);
  }
}
