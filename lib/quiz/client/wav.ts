import { CLIP_SAMPLE_RATE } from "../api";

// Whatever the recorder made, as the 16 kHz mono WAV the function takes. From
// the microphone test page that worked on the iPad.

const DECODE_MS = 15_000;

function decode(buffer: ArrayBuffer): Promise<AudioBuffer> {
  return new Promise((done, fail) => {
    // An offline one can't be interrupted by a call or a lock.
    const audio = new OfflineAudioContext(1, 1, 44_100);
    setTimeout(() => fail(new Error("decoding took too long")), DECODE_MS);
    const maybe = audio.decodeAudioData(buffer, done, (e) =>
      fail(e ?? new Error("decoding failed"))
    );
    maybe?.catch(fail);
  });
}

type Decoded = Pick<
  AudioBuffer,
  "length" | "numberOfChannels" | "sampleRate" | "getChannelData"
>;

/** Windowed-sinc, for a browser that refuses to work at 16 kHz. */
export function resample(decoded: Decoded): Float32Array {
  const mono = new Float32Array(decoded.length);
  for (let c = 0; c < decoded.numberOfChannels; c += 1) {
    const data = decoded.getChannelData(c);
    for (let i = 0; i < mono.length; i += 1) {
      mono[i] += data[i] / decoded.numberOfChannels;
    }
  }
  const ratio = decoded.sampleRate / CLIP_SAMPLE_RATE;
  const cut = Math.min(1, 1 / ratio) * 0.95;
  const half = Math.ceil(12 / cut);
  const out = new Float32Array(Math.max(1, Math.round(mono.length / ratio)));
  for (let i = 0; i < out.length; i += 1) {
    const middle = i * ratio;
    const from = Math.max(0, Math.ceil(middle - half));
    const to = Math.min(mono.length - 1, Math.floor(middle + half));
    let sum = 0;
    for (let j = from; j <= to; j += 1) {
      const x = j - middle;
      const a = Math.PI * x * cut;
      const sinc = a === 0 ? 1 : Math.sin(a) / a;
      const hann = 0.5 + 0.5 * Math.cos((Math.PI * x) / half);
      sum += mono[j] * sinc * hann * cut;
    }
    out[i] = sum;
  }
  return out;
}

/** A tenth of a second: about one sound of a word. */
const FRAME = CLIP_SAMPLE_RATE / 10;
/** How loud ordinary talking close by comes out, and what a word is brought to. */
const WANTED = 0.1;
/** Below this it is the room, and a louder room is no help. */
const FAINTEST = 0.001;
const MOST_GAIN = 12;
const HIGHEST_PEAK = 0.95;

/** A quiet voice made louder: never quieter, and never so loud that it breaks. */
export function louder(samples: Float32Array): Float32Array {
  const frames: number[] = [];
  let peak = 0;
  for (let at = 0; at < samples.length; at += FRAME) {
    const frame = samples.subarray(at, at + FRAME);
    let sum = 0;
    for (let i = 0; i < frame.length; i += 1) {
      sum += frame[i] * frame[i];
      peak = Math.max(peak, Math.abs(frame[i]));
    }
    frames.push(Math.sqrt(sum / frame.length));
  }
  frames.sort((a, b) => b - a);
  // The third loudest: one knock on the table isn't the voice.
  const voice = frames[Math.min(2, frames.length - 1)] ?? 0;
  if (voice < FAINTEST) return samples;
  const gain = Math.min(WANTED / voice, HIGHEST_PEAK / peak, MOST_GAIN);
  return gain <= 1 ? samples : samples.map((sample) => sample * gain);
}

/** Plain 16-bit mono WAV: a 44-byte header and the samples. */
export function encodeWav(samples: Float32Array): ArrayBuffer {
  const size = samples.length * 2;
  const bytes = new ArrayBuffer(44 + size);
  const view = new DataView(bytes);
  const text = (at: number, word: string) => {
    for (let i = 0; i < word.length; i += 1) {
      view.setUint8(at + i, word.charCodeAt(i));
    }
  };
  text(0, "RIFF");
  view.setUint32(4, 36 + size, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, CLIP_SAMPLE_RATE, true);
  view.setUint32(28, CLIP_SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, size, true);
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, Math.round(s * 32_767), true);
  }
  return bytes;
}

/**
 * The last `keepMs` of a recording: what came before was never meant for us.
 * `peak` is as it was recorded.
 */
export async function toWav(
  recorded: Blob,
  keepMs = Infinity
): Promise<{
  wav: Blob;
  ms: number;
  peak: number;
}> {
  if (!recorded.size) throw new Error("the recorder gave no data");
  const decoded = await decode(await recorded.arrayBuffer());
  if (!decoded.length) throw new Error("the recording is empty");
  let samples: Float32Array;
  try {
    const offline = new OfflineAudioContext(
      1,
      Math.max(1, Math.round(decoded.duration * CLIP_SAMPLE_RATE)),
      CLIP_SAMPLE_RATE
    );
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start();
    samples = (await offline.startRendering()).getChannelData(0);
  } catch {
    samples = resample(decoded);
  }
  const kept = Math.ceil((keepMs / 1000) * CLIP_SAMPLE_RATE);
  if (samples.length > kept) samples = samples.slice(samples.length - kept);
  let peak = 0;
  for (let i = 0; i < samples.length; i += 1) {
    peak = Math.max(peak, Math.abs(samples[i]));
  }
  const bytes = encodeWav(louder(samples));
  return {
    wav: new Blob([bytes], { type: "audio/wav" }),
    ms: (samples.length / CLIP_SAMPLE_RATE) * 1000,
    peak,
  };
}
