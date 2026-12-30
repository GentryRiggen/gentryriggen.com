// How loud the microphone is right now, for showing a child that it hears them.
// It only looks on: the recording never depends on it.

/** Somebody talking, and not the room. */
export const HEARD_LEVEL = 0.35;

/** What a room is taken to be before anything is known about this one. */
export const ROOM_DB = -52;
/** No room is quieter. Less than this is a microphone still waking up. */
const QUIETEST_DB = -66;
const ASLEEP_DB = -90;
/** This much above the room is nothing (0), and that much is loud (1). */
const FROM_DB = 4;
const TO_DB = 36;

export function decibels(samples: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < samples.length; i += 1) sum += samples[i] * samples[i];
  return 10 * Math.log10(sum / Math.max(1, samples.length) + 1e-12);
}

/** The room, once this has been heard: the quietest it has been so far. */
export const roomAfter = (room: number, db: number) =>
  db < ASLEEP_DB ? room : Math.max(QUIETEST_DB, Math.min(room, db));

/**
 * From the room (0) to a loud voice (1), as an ear has it. Microphones differ
 * a lot in how loud they are, so only what stands out from the room counts.
 */
export const levelIn = (room: number, db: number) =>
  Math.min(1, Math.max(0, (db - room - FROM_DB) / (TO_DB - FROM_DB)));

export interface Meter {
  /** null while it can't tell: never drawn as silence. */
  level(): number | null;
  close(): void;
}

/** Listens in on the microphone. null where that can't be done. */
export function openMeter(stream: MediaStream): Meter | null {
  let audio: AudioContext | null = null;
  try {
    const made = new AudioContext();
    audio = made;
    const source = made.createMediaStreamSource(stream);
    const analyser = made.createAnalyser();
    analyser.fftSize = 1024;
    // Not on to the speakers: they would hear themselves.
    source.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    let room = ROOM_DB;
    const wake = () => void made.resume().catch(() => undefined);
    wake();
    return {
      level() {
        if (made.state !== "running") {
          wake();
          return null;
        }
        analyser.getFloatTimeDomainData(samples);
        const db = decibels(samples);
        room = roomAfter(room, db);
        return levelIn(room, db);
      },
      close() {
        source.disconnect();
        void made.close().catch(() => undefined);
      },
    };
  } catch {
    void audio?.close().catch(() => undefined);
    return null;
  }
}
