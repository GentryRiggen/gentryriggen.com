import {
  CLOSED,
  deadline,
  step,
  type Mic,
  type MicEffect,
  type MicEvent,
} from "./mic";
import { MicError, type Clip, type Recorder } from "./recorder";

/** Runs the table in mic.ts on a real microphone and a real clock. */
export interface MicRunner {
  get(): Mic;
  warm(): void;
  retry(): void;
  press(): void;
  lift(isCancel?: boolean): void;
  close(): void;
  hidden(): void;
}

interface Options {
  recorder: Recorder;
  onChange: (mic: Mic) => void;
  onClip: (clip: Clip) => void;
  now?: () => number;
}

const whyOf = (error: unknown) =>
  error instanceof MicError ? error.why : "broken";

export function runMic({
  recorder,
  onChange,
  onClip,
  now = Date.now,
}: Options): MicRunner {
  let mic = CLOSED;
  let clip: Clip | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function setTimer() {
    clearTimeout(timer);
    const due = deadline(mic);
    if (due === null) return;
    // Never a wait of nothing, should the clock be behind the timer.
    const wait = Math.max(10, due - now());
    timer = setTimeout(() => send({ type: "TICK", now: now() }), wait);
  }

  function run(effect: MicEffect) {
    const { attempt } = mic;
    switch (effect) {
      case "open":
        recorder.open().then(
          () => send({ type: "OPENED", attempt }),
          (error) => {
            const why = whyOf(error);
            send({
              type: "NOT_OPENED",
              attempt,
              why: why === "denied" || why === "none" ? why : "broken",
            });
          }
        );
        break;
      case "record":
        recorder.start().then(
          () => send({ type: "RECORDING", attempt, now: now() }),
          () => send({ type: "RECORDER_BROKE", attempt })
        );
        break;
      case "finish":
        recorder.stop().then(
          (made) => {
            if (mic.at !== "finishing" || mic.attempt !== attempt) return;
            clip = made;
            send({ type: "CLIP", attempt });
          },
          (error) => {
            const why = whyOf(error);
            send({
              type: "NO_CLIP",
              attempt,
              why: why === "too_short" || why === "silent" ? why : "broken",
            });
          }
        );
        break;
      case "close":
        recorder.release();
        break;
      case "deliver": {
        const made = clip;
        clip = null;
        if (made) onClip(made);
        break;
      }
    }
  }

  function send(event: MicEvent) {
    const before = mic;
    const next = step(mic, event);
    mic = next.mic;
    if (mic !== before) {
      setTimer();
      onChange(mic);
    }
    next.effects.forEach(run);
  }

  recorder.onLost = () => send({ type: "LOST", attempt: mic.attempt });

  return {
    get: () => mic,
    warm: () => send({ type: "WARM", now: now() }),
    retry: () => send({ type: "RETRY", now: now() }),
    press: () => send({ type: "PRESS", now: now() }),
    lift: (isCancel) => send({ type: "LIFT", now: now(), isCancel }),
    close: () => send({ type: "CLOSE" }),
    hidden: () => send({ type: "HIDDEN" }),
  };
}
