import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Plain sums on sound: quiet ends cut off, every clip as loud as the next.

/** How loud every clip is, in LUFS: speech, on a small speaker. */
export const LOUDNESS = -18;
/** The highest a clip may go, or AAC would crackle. */
const PEAK = 0.84;

function filtered(
  input: Float32Array,
  [b0, b1, b2, a1, a2]: [number, number, number, number, number]
) {
  const out = new Float32Array(input.length);
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  for (let i = 0; i < input.length; i += 1) {
    const x = input[i];
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    [x2, x1, y2, y1] = [x1, x, y1, y];
    out[i] = y;
  }
  return out;
}

/** What the ear makes of it (ITU BS.1770), worked out for `rate`. */
function heard(samples: Float32Array, rate: number) {
  let k = Math.tan((Math.PI * 1681.9744509555319) / rate);
  const vh = 10 ** (3.99984385397 / 20);
  const vb = vh ** 0.499666774155;
  let q = 0.7071752369554193;
  let a0 = 1 + k / q + k * k;
  const shelf = filtered(samples, [
    (vh + (vb * k) / q + k * k) / a0,
    (2 * (k * k - vh)) / a0,
    (vh - (vb * k) / q + k * k) / a0,
    (2 * (k * k - 1)) / a0,
    (1 - k / q + k * k) / a0,
  ]);
  k = Math.tan((Math.PI * 38.13547087613982) / rate);
  q = 0.5003270373253953;
  a0 = 1 + k / q + k * k;
  return filtered(shelf, [
    1,
    -2,
    1,
    (2 * (k * k - 1)) / a0,
    (1 - k / q + k * k) / a0,
  ]);
}

const lufs = (power: number) => -0.691 + 10 * Math.log10(power || 1e-12);

/** In LUFS, the pauses left out. */
export function loudness(samples: Float32Array, rate: number): number {
  const weighted = heard(samples, rate);
  // Shorter than the 0.4 s of the standard, for a clip of one word.
  const block = Math.round(rate * 0.2);
  const powers: number[] = [];
  for (let at = 0; at < weighted.length; at += block / 4) {
    const part = weighted.subarray(at, at + block);
    if (part.length < block && powers.length > 0) break;
    let sum = 0;
    for (const each of part) sum += each * each;
    powers.push(sum / part.length);
  }
  const mean = (all: number[]) =>
    all.reduce((sum, each) => sum + each, 0) / (all.length || 1);
  const loud = powers.filter((power) => lufs(power) > -70);
  const gate = lufs(mean(loud)) - 10;
  return lufs(mean(loud.filter((power) => lufs(power) > gate)));
}

export const peak = (samples: Float32Array) =>
  samples.reduce((most, each) => Math.max(most, Math.abs(each)), 0);

/** Where the voice starts and stops, in samples. */
export function voiced(samples: Float32Array, rate: number): [number, number] {
  const step = Math.round(rate * 0.005);
  // As good as silence, next to the loudest it gets.
  const quiet = peak(samples) * 0.012;
  const isLoud = (at: number) => {
    let sum = 0;
    const part = samples.subarray(at, at + step);
    for (const each of part) sum += each * each;
    return Math.sqrt(sum / part.length) > quiet;
  };
  let from = 0;
  while (from + step < samples.length && !isLoud(from)) from += step;
  let to = samples.length;
  while (to - step > from && !isLoud(to - step)) to -= step;
  return [from, to];
}

/** Held under `PEAK` by turning down only the few hundredths around a peak. */
function limited(samples: Float32Array, rate: number) {
  const reach = Math.round(rate * 0.006);
  const gains = Float32Array.from(samples, (each) =>
    Math.min(1, PEAK / (Math.abs(each) || 1))
  );
  // The least of what is near, then smoothed over the same stretch.
  const least = gains.map((_, i) => {
    let low = 1;
    const to = Math.min(gains.length - 1, i + reach);
    for (let at = Math.max(0, i - reach); at <= to; at += 1) {
      if (gains[at] < low) low = gains[at];
    }
    return low;
  });
  let sum = 0;
  const width = 2 * reach + 1;
  for (let at = -reach; at <= reach; at += 1) sum += least[at] ?? 1;
  return samples.map((each, i) => {
    const gain = sum / width;
    sum += (least[i + reach + 1] ?? 1) - (least[i - reach] ?? 1);
    return each * gain;
  });
}

/** How much quiet is left before and after the voice, in seconds. */
const LEAD = 0.03;
const TAIL = 0.06;

/**
 * The quiet ends cut off, faded, and made level. `said`: when the voice model
 * begins and ends its words, so that a soft F or S is never cut away.
 */
export function finished(
  samples: Float32Array,
  rate: number,
  said: [from: number, to: number]
): { samples: Float32Array; from: number } {
  const [loudFrom, loudTo] = voiced(samples, rate);
  const start = Math.min(loudFrom, Math.round(said[0] * rate));
  const stop = Math.max(loudTo, Math.round(said[1] * rate));
  const from = Math.max(0, start - Math.round(LEAD * rate));
  let cut = samples.slice(
    from,
    Math.min(samples.length, stop + Math.round(TAIL * rate))
  );
  // Twice, as holding the peaks down takes a little off.
  for (let pass = 0; pass < 2; pass += 1) {
    const gain = 10 ** ((LOUDNESS - loudness(cut, rate)) / 20);
    cut = limited(
      cut.map((each) => each * gain),
      rate
    );
  }
  const [fadeIn, fadeOut] = [rate * 0.004, rate * 0.02];
  for (let i = 0; i < cut.length; i += 1) {
    const left = cut.length - i;
    cut[i] *= Math.min(1, i / fadeIn, left / fadeOut);
  }
  return { samples: cut, from: from / rate };
}

export function wavOf(samples: Float32Array, rate: number): Buffer {
  const bytes = Buffer.alloc(44 + samples.length * 2);
  bytes.write("RIFF", 0);
  bytes.writeUInt32LE(36 + samples.length * 2, 4);
  bytes.write("WAVEfmt ", 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(rate, 24);
  bytes.writeUInt32LE(rate * 2, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write("data", 36);
  bytes.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((each, i) => {
    const level = Math.max(-1, Math.min(1, each));
    bytes.writeInt16LE(Math.round(level * 32767), 44 + i * 2);
  });
  return bytes;
}

/**
 * An .m4a without the empty room afconvert leaves in it, which is most of a
 * short clip. Where the sound is says "stco", so that is moved along.
 */
export function packed(file: Buffer): Buffer {
  const boxes: { type: string; bytes: Buffer }[] = [];
  for (let at = 0; at < file.length; ) {
    const size = file.readUInt32BE(at);
    if (size < 8) throw new Error("Not an .m4a this knows how to pack");
    const type = file.toString("latin1", at + 4, at + 8);
    boxes.push({ type, bytes: Buffer.from(file.subarray(at, at + size)) });
    at += size;
  }
  const isEmpty = ({ type }: { type: string }) => type === "free";
  const sound = boxes.findIndex(({ type }) => type === "mdat");
  const gone = boxes
    .slice(0, sound)
    .filter(isEmpty)
    .reduce((sum, { bytes }) => sum + bytes.length, 0);
  for (const { type, bytes } of boxes) {
    const at = type === "moov" ? bytes.indexOf("stco") + 8 : 7;
    if (at === 7) continue;
    for (let i = 0; i < bytes.readUInt32BE(at); i += 1) {
      const place = at + 4 + i * 4;
      bytes.writeUInt32BE(bytes.readUInt32BE(place) - gone, place);
    }
  }
  return Buffer.concat(
    boxes.filter((box) => !isEmpty(box)).map(({ bytes }) => bytes)
  );
}

/** As AAC in an .m4a, with the converter every Mac has. */
export function writeM4a(
  samples: Float32Array,
  rate: number,
  to: string,
  bitsPerSecond: number
) {
  const folder = mkdtempSync(join(tmpdir(), "dunno-voice-"));
  try {
    const [wav, m4a] = [join(folder, "clip.wav"), join(folder, "clip.m4a")];
    writeFileSync(wav, wavOf(samples, rate));
    execFileSync("/usr/bin/afconvert", [
      ...["-f", "m4af", "-d", "aac", "-b", String(bitsPerSecond)],
      ...["-q", "127", "-s", "0", wav, m4a],
    ]);
    writeFileSync(to, packed(readFileSync(m4a)));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
