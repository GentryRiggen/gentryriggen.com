/**
 * A voice said faster at the same pitch (0.62.0). Web Audio only speeds a
 * clip up by raising it, like a tape; this lays overlapping slices of it
 * closer together, each nudged to where it best carries on from the last
 * (WSOLA). A few seconds of speech takes a few milliseconds.
 */

/** A slice is long enough for a deep voice's slowest wave. */
const SLICE_S = 0.04;
/** How far a slice may be nudged either way. */
const NUDGE_S = 0.01;
/** Every this many samples is plenty to compare by. */
const SKIP = 4;

export function stretchSamples(
  input: Float32Array,
  sampleRate: number,
  speed: number
): Float32Array {
  const half = Math.round((SLICE_S * sampleRate) / 2);
  const size = half * 2;
  if (speed === 1 || input.length < size * 2) return input;
  const nudge = Math.round(NUDGE_S * sampleRate);
  /**
   * An eighth of a millisecond (6 samples at 48 kHz): the voice's strong low
   * waves, which the match follows, are many times longer, so the fine pass
   * round the best coarse step finds the same peak.
   */
  const coarse = Math.max(2, Math.round(sampleRate / 8000));
  const out = new Float32Array(Math.ceil(input.length / speed) + size);
  const fade = Float32Array.from(
    { length: half },
    (_, i) => 0.5 - 0.5 * Math.cos((Math.PI * (i + 0.5)) / half)
  );
  out.set(input.subarray(0, half));
  /** What would have come next in the slice before: this one starts there. */
  let follows = half;
  let at = half;
  for (;;) {
    const ideal = Math.round(at * speed);
    if (ideal + nudge + size > input.length) break;
    // Coarse steps first, then every sample round the best (0.88.0: a
    // third of the work, so a line starts with less of a hitch on a phone).
    let best = ideal;
    let score = -Infinity;
    const lowest = Math.max(0, ideal - nudge);
    const highest = ideal + nudge;
    const fit = (from: number) => {
      let match = 0;
      for (let i = 0; i < half; i += SKIP)
        match += input[follows + i] * input[from + i];
      if (match > score) {
        score = match;
        best = from;
      }
    };
    for (let from = lowest; from <= highest; from += coarse) fit(from);
    const around = best;
    for (
      let from = Math.max(lowest, around - coarse + 1);
      from <= Math.min(highest, around + coarse - 1);
      from += 1
    )
      if (from !== around) fit(from);
    for (let i = 0; i < half; i += 1)
      out[at + i] =
        input[follows + i] * (1 - fade[i]) + input[best + i] * fade[i];
    follows = best + half;
    at += half;
  }
  // What is left goes as it is.
  const tail = input.subarray(
    follows,
    Math.min(input.length, follows + half * 2)
  );
  out.set(tail, at);
  return out.slice(0, at + tail.length);
}

/** The same for a decoded clip. */
export function stretchClip(
  ctx: BaseAudioContext,
  clip: AudioBuffer,
  speed: number
): AudioBuffer {
  if (speed === 1) return clip;
  const channels = Array.from({ length: clip.numberOfChannels }, (_, c) =>
    stretchSamples(clip.getChannelData(c), clip.sampleRate, speed)
  );
  const faster = ctx.createBuffer(
    channels.length,
    channels[0].length,
    clip.sampleRate
  );
  channels.forEach((samples, c) => faster.getChannelData(c).set(samples));
  return faster;
}
