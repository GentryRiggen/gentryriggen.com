import { CLIP_SAMPLE_RATE, MAX_CLIP_BYTES, MAX_CLIP_MS } from "@/lib/quiz/api";
import { Refusal } from "./http";

/** The iPad stops at 45 seconds by itself, give or take. */
const GRACE_MS = 1000;
const BYTES_A_SECOND = CLIP_SAMPLE_RATE * 2;

/** The sound in a recording, once it is known to be 16 kHz mono 16-bit WAV. */
function soundIn(wav: Buffer): Buffer {
  if (wav.length > MAX_CLIP_BYTES) throw new Refusal(400, "too_big");
  const bad = () => new Refusal(400, "bad_audio");
  const tag = (at: number) => wav.toString("latin1", at, at + 4);
  if (wav.length < 44 || tag(0) !== "RIFF" || tag(8) !== "WAVE") throw bad();
  let isOurs = false;
  let sound: Buffer | null = null;
  for (let at = 12; at + 8 <= wav.length;) {
    const size = wav.readUInt32LE(at + 4);
    const start = at + 8;
    if (start + size > wav.length) throw bad();
    if (tag(at) === "fmt ") {
      isOurs =
        size >= 16 &&
        wav.readUInt16LE(start) === 1 &&
        wav.readUInt16LE(start + 2) === 1 &&
        wav.readUInt32LE(start + 4) === CLIP_SAMPLE_RATE &&
        wav.readUInt32LE(start + 8) === BYTES_A_SECOND &&
        wav.readUInt16LE(start + 12) === 2 &&
        wav.readUInt16LE(start + 14) === 16;
    }
    if (tag(at) === "data") {
      // A second one would be sound that nobody measured.
      if (!isOurs || size === 0 || sound) throw bad();
      sound = wav.subarray(start, start + size);
    }
    at = start + size + (size % 2);
  }
  if (!sound || !isOurs) throw bad();
  return sound;
}

/** How long a recording is. One that isn't ours, or is too long, is refused. */
export function clipLength(wav: Buffer): number {
  const ms = Math.round((soundIn(wav).length / BYTES_A_SECOND) * 1000);
  if (ms > MAX_CLIP_MS + GRACE_MS) throw new Refusal(400, "too_long");
  return ms;
}

/** The sound as numbers from -1 to 1, in memory of its own. */
export function samplesOf(wav: Buffer): Float32Array<ArrayBuffer> {
  const sound = soundIn(wav);
  const samples = new Float32Array(Math.floor(sound.length / 2));
  for (let i = 0; i < samples.length; i += 1) {
    samples[i] = sound.readInt16LE(i * 2) / 32_768;
  }
  return samples;
}

/** What digital silence counts as: no sound at all has no level in dB. */
const NOTHING_DB = -100;
const FRAME = CLIP_SAMPLE_RATE / 50;
/** A tap or a click is over sooner than this many fiftieths of a second. */
const FRAMES_OF_SOUND = 5;

/** How loud the loudest tenth of a second is, all told, in dB. */
export function loudness(samples: Float32Array): number {
  const powers: number[] = [];
  for (let at = 0; at < samples.length; at += FRAME) {
    const frame = samples.subarray(at, at + FRAME);
    let sum = 0;
    for (const sample of frame) sum += sample * sample;
    powers.push(sum / frame.length);
  }
  const power = powers.sort((a, b) => b - a)[FRAMES_OF_SOUND - 1] ?? 0;
  return Math.max(NOTHING_DB, Math.round(10 * Math.log10(power)));
}

/**
 * Below this there is nothing to hear. Whisper made out grown-up words, in a
 * room with no noise, all the way down to about -75, so this is far on the side
 * of listening. To be set from real rounds: every clip it stops is logged.
 */
export const SILENT_DB = -70;

/** Whether nobody can have said anything. */
export const isSilent = (samples: Float32Array) =>
  loudness(samples) < SILENT_DB;
