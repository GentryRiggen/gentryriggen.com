import { openMeter, type Meter } from "./level";
import type { MicRefusal } from "./mic";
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

const MIN_CLIP_MS = 300;
/** Digital silence, not a quiet child. */
const SILENT_PEAK = 0.0005;
/** iOS mutes for a moment as it switches; a call mutes for good. */
const MUTED_MS = 1_000;
const STOP_MS = 4_000;
const TAIL_MS = 200;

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

const stopTracks = (stream: MediaStream) =>
  stream.getTracks().forEach((track) => track.stop());

interface Take {
  recorder: MediaRecorder;
  parts: Blob[];
  stopped: Promise<void>;
}

export function createRecorder(): Recorder {
  let stream: MediaStream | null = null;
  let take: Take | null = null;
  let meter: Meter | null = null;
  /** Goes up whenever what came before no longer counts. */
  let turn = 0;

  function closeMeter() {
    meter?.close();
    meter = null;
  }

  function release() {
    turn += 1;
    closeMeter();
    const old = take;
    take = null;
    try {
      if (old && old.recorder.state !== "inactive") old.recorder.stop();
    } catch {
      // It had stopped by itself.
    }
    if (stream) stopTracks(stream);
    stream = null;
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
      try {
        opened = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
      } catch (error) {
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
    },

    async start() {
      if (!stream) throw new MicError("broken");
      const type = TYPES.find((one) => MediaRecorder.isTypeSupported(one));
      const recorder = new MediaRecorder(
        stream,
        type ? { mimeType: type } : undefined
      );
      const parts: Blob[] = [];
      const stopped = new Promise<void>((done) => {
        recorder.onstop = () => done();
      });
      recorder.ondataavailable = ({ data }) => {
        if (data?.size) parts.push(data);
      };
      take = { recorder, parts, stopped };
      await new Promise<void>((running, broke) => {
        recorder.onstart = () => running();
        recorder.onerror = () => {
          broke(new MicError("broken"));
          if (take?.recorder === recorder) self.onLost?.();
        };
        recorder.start();
        // After it, so that nothing of the first word is lost.
        closeMeter();
        meter = stream && openMeter(stream);
        // Some never say "start", but know that they are recording.
        setTimeout(() => {
          if (recorder.state === "recording") running();
        }, 300);
      });
    },

    async stop() {
      const mine = take;
      const used = stream;
      take = null;
      closeMeter();
      if (!mine) throw new MicError("broken");
      const { recorder, parts, stopped } = mine;
      // Children let go on the last word, not after it.
      await pause(TAIL_MS);
      if (recorder.state !== "inactive") recorder.stop();
      await Promise.race([stopped, pause(STOP_MS)]);
      // Off at once: the light goes out while the file is made. Only this one:
      // if we were given up on, another may be open by now.
      if (used) stopTracks(used);
      if (stream === used) stream = null;
      const { wav, ms, peak } = await toWav(
        new Blob(parts, { type: recorder.mimeType })
      );
      if (ms < MIN_CLIP_MS) throw new MicError("too_short");
      if (peak < SILENT_PEAK) throw new MicError("silent");
      return { wav, ms };
    },

    level: () => meter?.level() ?? null,

    release,
  };
  return self;
}
