import { MAX_CLIP_MS } from "../api";
import { openMeter, type Meter } from "./level";
import type { MicRefusal } from "./mic";
import { micGives, micTakes } from "./session";
import { toWav } from "./wav";

// The real microphone. It keeps no opinion about buttons or time: mic.ts
// decides, and every promise here may be given up on at any moment.

export interface Clip {
  wav: Blob;
  ms: number;
}

export class MicError extends Error {
  constructor(readonly why: MicRefusal | "broken" | "too_short" | "silent") {
    super(why);
  }
}

export interface Recorder {
  /** Opens the microphone. Rejects with a MicError. */
  open(): Promise<void>;
  /** Resolves once the recorder is really running. Needs `open` first. */
  start(): Promise<void>;
  /** The recording as a WAV. Rejects with a MicError. */
  stop(): Promise<Clip>;
  /** How loud it is now, 0 to 1. null when it isn't running or can't tell. */
  level(): number | null;
  /** Lets go of everything, an opening that hasn't finished included. */
  release(): void;
  /** Called when the device takes the microphone away. */
  onLost: (() => void) | null;
}

/** Held for less than this, nobody can have said a word. */
const MIN_HELD_MS = 600;
/** Digital silence, not a quiet child. */
const SILENT_PEAK = 0.0005;
/** iOS mutes for a moment as it switches; a call mutes for good. */
const MUTED_MS = 1_000;
const STOP_MS = 4_000;
const TAIL_MS = 200;
/**
 * It records while it waits for the press, so that a child who talks as they
 * press isn't cut off. Only this much from before the press is ever kept.
 */
const HEAD_MS = 600;
/** While it waits it begins afresh this often, to have little to throw away. */
const AFRESH_MS = 20_000;
const BITS_A_SECOND = 128_000;

const TYPES = [
  "audio/mp4;codecs=mp4a.40.2",
  "audio/mp4",
  "audio/webm;codecs=opus",
  "audio/webm",
];

const refusals: Record<string, MicRefusal> = {
  NotAllowedError: "denied",
  SecurityError: "denied",
  NotFoundError: "none",
  OverconstrainedError: "none",
};

const pause = (ms: number) =>
  new Promise<void>((done) => {
    setTimeout(done, ms);
  });

/**
 * No echo canceller: the voice has stopped by the time this opens, and on an
 * iPad it is what makes a recording sound like an old telephone.
 */
const SOUND: MediaTrackConstraints = {
  echoCancellation: false,
  noiseSuppression: false,
  autoGainControl: true,
};

/** What an iPad calls the one it has inside. */
const isBuiltIn = (label: string) => /^(iPad|iPhone)\b/i.test(label);

const stopTracks = (stream: MediaStream) =>
  stream.getTracks().forEach((track) => track.stop());

interface Take {
  recorder: MediaRecorder;
  parts: Blob[];
  stopped: Promise<void>;
  /** Resolves once it is really running. */
  running: Promise<void>;
  /** null while it only waits for the press. */
  pressedAt: number | null;
}

export function createRecorder(): Recorder {
  let stream: MediaStream | null = null;
  let take: Take | null = null;
  let meter: Meter | null = null;
  /** The iPad's own microphone, once it is known. */
  let builtIn: string | null = null;
  let afresh: ReturnType<typeof setInterval> | undefined;
  /** Goes up whenever what came before no longer counts. */
  let turn = 0;

  function closeMeter() {
    meter?.close();
    meter = null;
  }

  function drop() {
    const old = take;
    take = null;
    try {
      if (old && old.recorder.state !== "inactive") old.recorder.stop();
    } catch {
      // It had stopped by itself.
    }
  }

  function record(from: MediaStream): Take {
    const type = TYPES.find((one) => MediaRecorder.isTypeSupported(one));
    const recorder = new MediaRecorder(from, {
      ...(type && { mimeType: type }),
      audioBitsPerSecond: BITS_A_SECOND,
    });
    const parts: Blob[] = [];
    const stopped = new Promise<void>((done) => {
      recorder.onstop = () => done();
    });
    recorder.ondataavailable = ({ data }) => {
      if (data?.size) parts.push(data);
    };
    const running = new Promise<void>((done, broke) => {
      recorder.onstart = () => done();
      recorder.onerror = () => {
        broke(new MicError("broken"));
        if (take?.recorder === recorder) self.onLost?.();
      };
      recorder.start();
      // Some never say "start", but know that they are recording.
      setTimeout(() => {
        if (recorder.state === "recording") done();
      }, 300);
    });
    // Whoever presses is told. Until then nobody asks.
    running.catch(() => undefined);
    return { recorder, parts, stopped, running, pressedAt: null };
  }

  /** Records ahead of the press. It is only a help, so it may fail. */
  function listenAhead(opened: MediaStream) {
    const begin = () => {
      if (stream !== opened || (take && take.pressedAt !== null)) return;
      drop();
      try {
        take = record(opened);
      } catch {
        take = null;
      }
    };
    begin();
    afresh = setInterval(begin, AFRESH_MS);
  }

  /**
   * The iPad's own microphone, even with headphones on: a Bluetooth one sends
   * a child's voice as a telephone would. Whatever else is there will do.
   */
  async function openBest(isWanted: () => boolean): Promise<MediaStream> {
    const get = (id: string | null) =>
      navigator.mediaDevices.getUserMedia({
        audio: { ...SOUND, ...(id !== null && { deviceId: { exact: id } }) },
      });
    if (builtIn !== null) {
      try {
        return await get(builtIn);
      } catch {
        builtIn = null;
      }
    }
    const opened = await get(null);
    try {
      const label = opened.getAudioTracks()[0]?.label ?? "";
      if (!label || isBuiltIn(label)) return opened;
      const all = await navigator.mediaDevices.enumerateDevices();
      const own = all.find(
        (one) => one.kind === "audioinput" && isBuiltIn(one.label)
      );
      if (!own?.deviceId || !isWanted()) return opened;
      stopTracks(opened);
      builtIn = own.deviceId;
      return await get(builtIn);
    } catch {
      builtIn = null;
      if (opened.getAudioTracks()[0]?.readyState === "live") return opened;
      return get(null);
    }
  }

  function release() {
    turn += 1;
    closeMeter();
    clearInterval(afresh);
    drop();
    if (stream) stopTracks(stream);
    stream = null;
    micGives();
  }

  function watch(opened: MediaStream) {
    const lost = () => {
      if (stream === opened) self.onLost?.();
    };
    for (const track of opened.getAudioTracks()) {
      track.onended = lost;
      track.onmute = () => {
        setTimeout(() => {
          if (track.muted) lost();
        }, MUTED_MS);
      };
    }
  }

  const self: Recorder = {
    onLost: null,

    async open() {
      release();
      const mine = turn;
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        throw new MicError("none");
      }
      let opened: MediaStream;
      micTakes();
      try {
        opened = await openBest(() => mine === turn);
      } catch (error) {
        if (mine === turn) micGives();
        const name = (error as { name?: string } | null)?.name ?? "";
        throw new MicError(refusals[name] ?? "broken");
      }
      if (mine !== turn) {
        // Given up on while it was opening: nobody would ever close it.
        stopTracks(opened);
        throw new MicError("broken");
      }
      stream = opened;
      watch(opened);
      listenAhead(opened);
    },

    async start() {
      if (!stream) throw new MicError("broken");
      clearInterval(afresh);
      // Its own may have ended while nobody looked.
      if (take?.recorder.state !== "recording") {
        drop();
        take = record(stream);
      }
      const mine = take!;
      mine.pressedAt = Date.now();
      closeMeter();
      meter = openMeter(stream);
      await mine.running;
    },

    async stop() {
      const mine = take;
      const used = stream;
      take = null;
      closeMeter();
      if (!mine || mine.pressedAt === null) throw new MicError("broken");
      const { recorder, parts, stopped, pressedAt } = mine;
      const heldMs = Date.now() - pressedAt;
      // Children let go on the last word, not after it.
      await pause(TAIL_MS);
      const keepMs = Math.min(
        Date.now() - pressedAt + HEAD_MS,
        // The function takes a second more than that, and no longer.
        MAX_CLIP_MS + 500
      );
      if (recorder.state !== "inactive") recorder.stop();
      await Promise.race([stopped, pause(STOP_MS)]);
      // Off at once: the light goes out while the file is made. Only this one:
      // if we were given up on, another may be open by now.
      if (used) stopTracks(used);
      if (stream === used) {
        stream = null;
        micGives();
      }
      if (heldMs < MIN_HELD_MS) throw new MicError("too_short");
      const { wav, ms, peak } = await toWav(
        new Blob(parts, { type: recorder.mimeType }),
        keepMs
      );
      if (peak < SILENT_PEAK) throw new MicError("silent");
      return { wav, ms };
    },

    level: () => meter?.level() ?? null,

    release,
  };
  return self;
}
