import { fork, type ChildProcess } from "node:child_process";
import { HearingError, type Transcriber } from "./hearing";
import { samplesOf } from "./wav";

export type FromWorker =
  { is: "ready" } | { is: "heard"; words: string } | { is: "failed" };

const LOAD_STEPS = 10;

interface Job {
  samples: Float32Array<ArrayBuffer>;
  done: (words: string) => void;
  failed: (code: string) => void;
}

/**
 * Whisper in one process that loads the model once and hears one recording at a
 * time, in the order they came: two at once would only share the processor.
 * A recording's time starts when it arrives, so waiting counts.
 */
export function whisper({
  worker,
  model,
  threads,
  timeoutMs,
  loadMs,
}: {
  /** The built whisperWorker.ts. */
  worker: string;
  /** The folder with the model's files. */
  model: string;
  threads: number;
  timeoutMs: number;
  /** A load that takes longer is stuck, and is started afresh. */
  loadMs: number;
}): Transcriber {
  let running: ChildProcess | null = null;
  let isReady = false;
  let loading: NodeJS.Timeout | undefined;
  let current: Job | null = null;
  let waiting: Job[] = [];
  const warming: { done: () => void; failed: (code: string) => void }[] = [];

  function next() {
    if (!running) return start();
    if (!isReady || current) return;
    current = waiting.shift() ?? null;
    if (current) running.send(current.samples);
  }

  function start() {
    const mine = fork(worker, [model, String(threads)], {
      // As they are in memory, not as JSON.
      serialization: "advanced",
      // It has no business with the key, or with anything else in there.
      env: {},
      execArgv: [],
      stdio: ["ignore", "ignore", "inherit", "ipc"],
    });
    running = mine;
    // In steps: Google may stop this machine's clock between requests, and a
    // load that was frozen too isn't late when it wakes.
    let steps = 0;
    loading = setInterval(() => {
      steps += 1;
      if (steps >= LOAD_STEPS && running === mine) replace("not_loaded");
    }, loadMs / LOAD_STEPS);
    loading.unref();
    mine.on("message", (received) => {
      const message = received as FromWorker;
      if (running !== mine) return;
      if (message.is === "ready") {
        isReady = true;
        clearInterval(loading);
        for (const { done } of warming.splice(0)) done();
      } else {
        const job = current;
        current = null;
        if (message.is === "heard") job?.done(message.words);
        else job?.failed("whisper");
      }
      next();
    });
    const gone = () => {
      if (running === mine) replace("stopped");
    };
    mine.on("error", gone);
    mine.on("exit", gone);
    // The server keeps the function going, not this.
    mine.unref();
    mine.channel?.unref();
  }

  /** The process is dead, or stuck: whoever still waits gets a new one. */
  function replace(code: string) {
    const [old, job, couldLoad] = [running, current, isReady];
    clearInterval(loading);
    running = null;
    current = null;
    isReady = false;
    old?.kill("SIGKILL");
    job?.failed(code);
    if (!couldLoad) {
      // It would fail for them too. The next recording tries again.
      for (const each of waiting.splice(0)) each.failed("not_loaded");
      for (const each of warming.splice(0)) each.failed("not_loaded");
    }
    if (waiting.length > 0) start();
  }

  return {
    warm: () =>
      new Promise((resolve, reject) => {
        if (isReady) return resolve();
        const failed = (code: string) => reject(new HearingError(code));
        warming.push({ done: resolve, failed });
        if (!running) start();
      }),
    transcribe: (wav) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          if (current === job) return replace("late");
          waiting = waiting.filter((other) => other !== job);
          job.failed("late");
        }, timeoutMs);
        const job: Job = {
          samples: samplesOf(wav),
          done: (words) => {
            clearTimeout(timer);
            resolve(words);
          },
          failed: (code) => {
            clearTimeout(timer);
            reject(new HearingError(code));
          },
        };
        waiting.push(job);
        next();
      }),
  };
}
