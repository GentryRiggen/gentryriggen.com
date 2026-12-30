// How loud the microphone is right now, for showing a child that it hears them.
// It only looks on: the recording never depends on it.

/** Ordinary quiet talking at arm's length. A quiet room is well below. */
export const HEARD_LEVEL = 0.35;

const QUIETEST_DB = -55;
const LOUDEST_DB = -15;

/** From nothing (0) to as loud as it needs to be (1), as an ear has it. */
export function levelOf(samples: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < samples.length; i += 1) sum += samples[i] * samples[i];
  const db = 10 * Math.log10(sum / Math.max(1, samples.length) + 1e-12);
  const level = (db - QUIETEST_DB) / (LOUDEST_DB - QUIETEST_DB);
  return Math.min(1, Math.max(0, level));
}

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
    const wake = () => void made.resume().catch(() => undefined);
    wake();
    return {
      level() {
        if (made.state !== "running") {
          wake();
          return null;
        }
        analyser.getFloatTimeDomainData(samples);
        return levelOf(samples);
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
