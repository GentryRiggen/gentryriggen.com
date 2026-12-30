/**
 * Every instrument in the band, worked out as samples: numbers in, numbers
 * out, so a note while playing is one buffer and one gain, cheap enough for
 * an old iPad at 166 beats a minute. Nothing is downloaded.
 */

export type Voice =
  /** A bright solid-body, picked near the bridge. */
  | "lead"
  /** The long-necked one: low, hollow and dark. */
  | "twang"
  | "glass"
  /** Thumb and fingers on loose strings. */
  | "slack"
  | "chug"
  | "strum"
  | "bass"
  | "sax"
  | "organ"
  | "trumpet"
  | "bells"
  | "theremin";

export const VOICES: readonly Voice[] = [
  "lead",
  "twang",
  "glass",
  "slack",
  "chug",
  "strum",
  "bass",
  "sax",
  "organ",
  "trumpet",
  "bells",
  "theremin",
];

export type DrumName =
  | "kick"
  | "snare"
  | "brush"
  | "rim"
  | "hat"
  | "ride"
  | "crash"
  | "tom"
  | "tamb"
  | "clap"
  | "shaker";

export const DRUMS: readonly DrumName[] = [
  "kick",
  "snare",
  "brush",
  "rim",
  "hat",
  "ride",
  "crash",
  "tom",
  "tamb",
  "clap",
  "shaker",
];

/** Pitched samples: after the amplifier there is little over 6 kHz. */
export const TONE_RATE = 24000;
export const DRUM_RATE = 44100;
/** The pitch the tom is made at. */
export const TOM_MIDI = 45;
/** A sample is made every third semitone and sped up or down between. */
const GRID = 3;

export const rootOf = (midi: number): number => Math.round(midi / GRID) * GRID;
export const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** Noise that is the same on every device and every time. */
export function noiseFrom(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 2147483648 - 1;
  };
}

type FilterKind = "low" | "high" | "band" | "peak";

/** A second-order filter, one number at a time. */
export function biquad(
  kind: FilterKind,
  freq: number,
  q: number,
  rate: number,
  db = 0
): (x: number) => number {
  const w = (2 * Math.PI * Math.min(freq, rate * 0.45)) / rate;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / (2 * q);
  let b0: number, b1: number, b2: number;
  let a0 = 1 + alpha;
  let a2 = 1 - alpha;
  if (kind === "low") {
    b1 = 1 - cos;
    b0 = b2 = b1 / 2;
  } else if (kind === "high") {
    b1 = -(1 + cos);
    b0 = b2 = -b1 / 2;
  } else if (kind === "band") {
    b0 = alpha;
    b1 = 0;
    b2 = -alpha;
  } else {
    const a = 10 ** (db / 40);
    b0 = 1 + alpha * a;
    b1 = -2 * cos;
    b2 = 1 - alpha * a;
    a0 = 1 + alpha / a;
    a2 = 1 - alpha / a;
  }
  const a1 = -2 * cos;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  return (x) => {
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

/** Scales to a peak and fades the ends, so nothing starts or stops dead. */
function finish(data: Float32Array, rate: number, peak = 0.9, tail = 0.03) {
  let top = 0;
  for (let n = 0; n < data.length; n += 1)
    top = Math.max(top, Math.abs(data[n]));
  const scale = top > 0 ? peak / top : 0;
  const fade = Math.floor(rate * tail);
  const start = Math.floor(rate * 0.0008);
  for (let n = 0; n < data.length; n += 1) {
    const left = data.length - 1 - n;
    data[n] *= scale * Math.min(1, left / fade) * Math.min(1, n / start);
  }
  return data;
}

interface Pluck {
  seconds: number;
  /** How long it rings (to a thousandth), at middle C. */
  ring: number;
  /** How sharp the pick is, Hz. */
  pick: number;
  /** Where on the string it is picked, and where the pickup listens. */
  at: number;
  ear: number;
  /** Lost at each pass, 0 to 0.5: a dull string or a palm on it. */
  dull: number;
}

const PLUCKS: Partial<Record<Voice, Pluck>> = {
  lead: { seconds: 1.7, ring: 2.6, pick: 5200, at: 0.13, ear: 0.09, dull: 0.1 },
  twang: { seconds: 2.4, ring: 4, pick: 3600, at: 0.17, ear: 0.12, dull: 0.09 },
  glass: { seconds: 2, ring: 3.4, pick: 8000, at: 0.08, ear: 0.31, dull: 0.05 },
  slack: { seconds: 3, ring: 4.5, pick: 1900, at: 0.27, ear: 0.24, dull: 0.16 },
  chug: { seconds: 0.4, ring: 0.36, pick: 2300, at: 0.11, ear: 0.1, dull: 0.4 },
  strum: {
    seconds: 1.8,
    ring: 1.9,
    pick: 4200,
    at: 0.15,
    ear: 0.2,
    dull: 0.16,
  },
  bass: {
    seconds: 1.3,
    ring: 1.5,
    pick: 1700,
    at: 0.18,
    ear: 0.16,
    dull: 0.32,
  },
};

/** A plucked string: a burst goes round and round, a little duller each time. */
function pluck(midi: number, p: Pluck, rate: number): Float32Array {
  const freq = hz(midi);
  const out = new Float32Array(Math.floor(p.seconds * rate));
  const period = rate / freq;
  const loop = period - p.dull;
  const whole = Math.floor(loop - 0.3);
  const rest = loop - whole;
  const tune = (1 - rest) / (1 + rest);
  const line = new Float32Array(whole);
  const random = noiseFrom(midi * 7919 + Math.round(p.pick));
  const soften = biquad("low", p.pick, 0.6, rate);
  // The pick: a sharp corner in the string, and a little scrape.
  for (let n = 0; n < whole; n += 1) {
    const x = n / whole;
    const corner = x < p.at ? x / p.at : (1 - x) / (1 - p.at);
    line[n] = soften((corner - 0.5) * 0.9 + random() * 0.42);
  }
  let mean = 0;
  for (const v of line) mean += v / whole;
  for (let n = 0; n < whole; n += 1) line[n] -= mean;
  const ring = p.ring * Math.min(1.6, (260 / freq) ** 0.45);
  const gain = 10 ** ((-3 * period) / rate / ring);
  const ear = Math.max(1, Math.round(period * p.ear));
  let at = 0;
  let last = 0;
  let passIn = 0;
  let passOut = 0;
  for (let n = 0; n < out.length; n += 1) {
    const v = line[at];
    const dulled = (1 - p.dull) * v + p.dull * last;
    last = v;
    const passed = tune * dulled + passIn - tune * passOut;
    passIn = dulled;
    passOut = passed;
    line[at] = passed * gain;
    at = at + 1 === whole ? 0 : at + 1;
    out[n] = v;
  }
  for (let n = out.length - 1; n >= ear; n -= 1) out[n] -= 0.8 * out[n - ear];
  const body = biquad("high", Math.max(50, freq * 0.6), 0.7, rate);
  for (let n = 0; n < out.length; n += 1) out[n] = body(out[n]);
  return finish(out, rate, 0.9, Math.min(0.15, p.seconds * 0.3));
}

/** A saw with its corner rounded off, so the high notes don't whistle. */
function saw(phase: number, step: number): number {
  let v = 2 * phase - 1;
  if (phase < step) {
    const t = phase / step;
    v -= t + t - t * t - 1;
  } else if (phase > 1 - step) {
    const t = (phase - 1) / step;
    v -= t * t + t + t + 1;
  }
  return v;
}

const HELD_S = 2.7;

/** Something blown: a reed or lips, then the shape of the horn. */
function blown(midi: number, isSax: boolean, rate: number): Float32Array {
  const out = new Float32Array(Math.floor(HELD_S * rate));
  const freq = hz(midi);
  const random = noiseFrom(midi * 31 + (isSax ? 5 : 9));
  const peaks = isSax
    ? [
        biquad("peak", 620, 1.4, rate, 9),
        biquad("peak", 1350, 2, rate, 8),
        biquad("peak", 2600, 2.4, rate, 5),
      ]
    : [biquad("peak", 1150, 1.5, rate, 7), biquad("peak", 2400, 1.8, rate, 6)];
  const thin = biquad("high", isSax ? 170 : 260, 0.7, rate);
  let phase = 0;
  let low1 = 0;
  let low2 = 0;
  for (let n = 0; n < out.length; n += 1) {
    const t = n / rate;
    const vibrato =
      Math.sin(2 * Math.PI * (isSax ? 5.6 : 5.2) * t) *
      Math.min(1, Math.max(0, (t - 0.16) / 0.3)) *
      (isSax ? 0.0085 : 0.006);
    const scoop = isSax ? -0.045 * Math.exp(-t / 0.045) : 0;
    const f = freq * (1 + vibrato + scoop);
    phase = (phase + f / rate) % 1;
    let v = saw(phase, f / rate);
    // The growl in a rock and roll sax: the throat hums along.
    if (isSax) v *= 1 - 0.3 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 31 * t));
    v += random() * (isSax ? 0.16 : 0.05);
    const speak = 1 - Math.exp(-t / (isSax ? 0.02 : 0.035));
    const open = isSax
      ? 1500 + 1700 * speak
      : 700 + 3300 * speak * (0.75 + 0.35 * Math.exp(-t / 0.12));
    const k = 1 - Math.exp((-2 * Math.PI * Math.min(open + freq, 7000)) / rate);
    low1 += (v - low1) * k;
    low2 += (low1 - low2) * k;
    let shaped = low2;
    for (const peak of peaks) shaped = peak(shaped);
    const swell = 0.8 + 0.2 * Math.min(1, t / 0.35);
    out[n] = Math.tanh(thin(shaped) * 0.8) * speak * swell;
  }
  return finish(out, rate, 0.8, 0.1);
}

/** Partials that ring or hold, added up. */
function partials(
  midi: number,
  rate: number,
  seconds: number,
  parts: readonly (readonly [ratio: number, level: number, ring: number])[],
  shake: { hz: number; depth: number; swell: number },
  attack: number
): Float32Array {
  const out = new Float32Array(Math.floor(seconds * rate));
  for (const [ratio, level, ring] of parts) {
    const freq = hz(midi) * ratio;
    if (freq > rate * 0.45) continue;
    let phase = 0;
    for (let n = 0; n < out.length; n += 1) {
      const t = n / rate;
      const deep = shake.depth * Math.min(1, t / shake.swell);
      phase +=
        ((2 * Math.PI * freq) / rate) *
        (1 + deep * Math.sin(2 * Math.PI * shake.hz * t));
      const env =
        (1 - Math.exp(-t / attack)) * (ring ? Math.exp(-t / ring) : 1);
      out[n] += level * env * Math.sin(phase);
    }
  }
  return finish(out, rate, 0.8, 0.1);
}

export function renderVoice(voice: Voice, midi: number): Float32Array {
  const rate = TONE_RATE;
  const p = PLUCKS[voice];
  if (p) return pluck(midi, p, rate);
  switch (voice) {
    case "sax":
    case "trumpet":
      return blown(midi, voice === "sax", rate);
    case "organ":
      return partials(
        midi,
        rate,
        HELD_S,
        [
          [0.5, 0.35, 0],
          [1, 1, 0],
          [2, 0.75, 0],
          [3, 0.3, 0],
          [4, 0.42, 0],
          [6, 0.14, 0],
        ],
        { hz: 6.4, depth: 0.006, swell: 0.01 },
        0.004
      );
    case "bells":
      return partials(
        midi,
        rate,
        2.4,
        [
          [1, 1, 0.8],
          [2.001, 0.16, 0.5],
          [3.98, 0.42, 0.28],
          [9.2, 0.16, 0.06],
        ],
        { hz: 5.5, depth: 0.0015, swell: 0.2 },
        0.0015
      );
    default:
      return partials(
        midi,
        rate,
        HELD_S,
        [
          [1, 1, 0],
          [2, 0.34, 0],
          [3, 0.16, 0],
          [4, 0.05, 0],
        ],
        { hz: 5.9, depth: 0.014, swell: 0.35 },
        0.06
      );
  }
}

type DrumShape = (t: number, noise: () => number) => number;

const TAU = 2 * Math.PI;

export function renderDrum(name: DrumName): Float32Array {
  const rate = DRUM_RATE;
  const noise = noiseFrom(name.length * 104729 + name.charCodeAt(0));
  const f = (kind: FilterKind, freq: number, q = 0.7) =>
    biquad(kind, freq, q, rate);
  const make = (seconds: number, shape: DrumShape, peak = 0.9) => {
    const out = new Float32Array(Math.floor(seconds * rate));
    for (let n = 0; n < out.length; n += 1) out[n] = shape(n / rate, noise);
    return finish(out, rate, peak, seconds * 0.2);
  };
  // Cymbals: a handful of tones that don't belong together, and hiss.
  const metal = (t: number) => {
    let v = 0;
    for (const freq of [2113, 2867, 3491, 4259, 5417, 6733])
      v += Math.sin(TAU * freq * t + 3 * Math.sin(TAU * freq * 0.317 * t));
    return v / 6;
  };
  switch (name) {
    case "kick": {
      // A phone plays little under 200 Hz: the knock and the beater carry it.
      const beater = f("band", 2600, 0.8);
      return make(0.34, (t, n) => {
        const phase = TAU * (58 * t + 0.045 * 130 * (1 - Math.exp(-t / 0.045)));
        const body = Math.sin(phase) * Math.exp(-t / 0.1);
        const knock = Math.sin(TAU * 172 * t) * Math.exp(-t / 0.032);
        return (
          Math.tanh(2.4 * body + 1.1 * knock) * 0.85 +
          beater(n()) * Math.exp(-t / 0.006) * 1.3
        );
      });
    }
    case "snare": {
      const wires = f("band", 3100, 0.45);
      const thin = f("high", 900);
      return make(0.3, (t, n) => {
        const skin =
          (Math.sin(TAU * 196 * t + 1.4 * (1 - Math.exp(-t / 0.012))) +
            0.6 * Math.sin(TAU * 331 * t)) *
          Math.exp(-t / 0.055);
        const buzz = thin(wires(n())) * (Math.exp(-t / 0.075) * 2.6);
        const crack = n() * Math.exp(-t / 0.004) * 0.6;
        return Math.tanh(1.5 * (0.62 * skin + buzz + crack));
      });
    }
    case "brush": {
      const sweep = f("band", 3600, 0.6);
      return make(
        0.26,
        (t, n) =>
          sweep(n()) *
          (Math.exp(-t / 0.05) +
            0.4 * Math.sin(Math.PI * Math.min(1, t / 0.24))),
        0.6
      );
    }
    case "rim":
      return make(
        0.07,
        (t) =>
          (Math.sin(TAU * 1710 * t) + 0.7 * Math.sin(TAU * 2380 * t)) *
            Math.exp(-t / 0.009) +
          0.7 * Math.sin(TAU * 480 * t) * Math.exp(-t / 0.014)
      );
    case "hat": {
      const top = f("high", 7200);
      return make(
        0.09,
        (t, n) => top(metal(t) + 0.8 * n()) * Math.exp(-t / 0.018),
        0.55
      );
    }
    case "ride": {
      const top = f("high", 3800);
      return make(
        0.75,
        (t, n) =>
          top(metal(t) + 0.25 * n()) * (0.35 * Math.exp(-t / 0.22)) +
          Math.sin(TAU * 3120 * t) * Math.exp(-t / 0.05) * 0.22,
        0.5
      );
    }
    case "crash": {
      const top = f("high", 2400);
      return make(
        2.4,
        (t, n) =>
          top(metal(t) * 0.8 + 0.9 * n()) *
          (Math.exp(-t / 0.65) + 0.5 * Math.exp(-t / 0.05)),
        0.75
      );
    }
    case "tom": {
      const stick = f("band", 1500, 0.7);
      const freq = hz(TOM_MIDI);
      return make(0.42, (t, n) => {
        const phase = TAU * (freq * t + 0.03 * 60 * (1 - Math.exp(-t / 0.03)));
        const skin =
          (Math.sin(phase) +
            0.55 * Math.sin(phase * 1.59) * Math.exp(-t / 0.06) +
            0.3 * Math.sin(phase * 2.14) * Math.exp(-t / 0.04)) *
          Math.exp(-t / 0.13);
        return Math.tanh(1.7 * skin) + stick(n()) * Math.exp(-t / 0.007) * 0.8;
      });
    }
    case "tamb": {
      const top = f("high", 5600);
      return make(
        0.17,
        (t, n) =>
          top(metal(t * 1.31) + 0.6 * n()) *
          (Math.exp(-t / 0.03) +
            0.35 * Math.max(0, Math.sin(TAU * 27 * t)) * Math.exp(-t / 0.06)),
        0.5
      );
    }
    case "clap": {
      const hands = f("band", 1400, 0.8);
      return make(0.24, (t, n) => {
        let env =
          Math.exp(-Math.max(0, t - 0.028) / 0.05) * (t > 0.028 ? 1 : 0);
        for (const at of [0, 0.011, 0.02])
          if (t >= at) env += 0.7 * Math.exp(-(t - at) / 0.004);
        return hands(n()) * env;
      });
    }
    case "shaker": {
      const top = f("high", 5200);
      return make(
        0.1,
        (t, n) => top(n()) * Math.sin(Math.PI * Math.min(1, t / 0.085)) ** 2,
        0.45
      );
    }
  }
}

export const SPRING_S = 1.9;

/**
 * An amplifier's spring tank, what surf is made of. A click goes down a
 * spring and back, its low notes running ahead of its high ones, so each
 * echo is a little "dripped" chirp and they pile up into a tail. In a spring
 * the time a tone takes is T / sqrt(1 - (f / top)²), so the chirp has an
 * exact form and needs no simulating.
 */
export function renderSpring(rate: number, side: number): Float32Array {
  const out = new Float32Array(Math.floor(SPRING_S * rate));
  const springs = side
    ? [
        { turn: 0.0353, top: 4300 },
        { turn: 0.0421, top: 3700 },
      ]
    : [
        { turn: 0.0337, top: 4500 },
        { turn: 0.0447, top: 3500 },
      ];
  for (const { turn, top } of springs)
    for (let k = 1; k <= 34; k += 1) {
      const late = turn * k;
      const level = 0.84 ** (k - 1) * (k % 2 ? 1 : -1);
      const from = Math.ceil(late * rate) + 1;
      const until = Math.min(out.length, Math.floor(late * 2.4 * rate));
      for (let n = from; n < until; n += 1) {
        const t = n / rate;
        const root = Math.sqrt(t * t - late * late);
        const phase = TAU * top * (root - late * Math.acos(late / t));
        const f = (top * root) / t;
        // As loud at every pitch, whatever the time it takes to pass it.
        const speed = (top * late * late) / (t * t * root);
        const edge = Math.min(1, f / 220);
        out[n] +=
          level *
          Math.sqrt(Math.min(speed, 4e5)) *
          edge *
          edge *
          Math.exp(-(t - late) * 9) *
          Math.cos(phase);
      }
    }
  let energy = 0;
  for (const v of out) energy += v * v;
  const scale = 1 / Math.sqrt(energy);
  const fade = Math.floor(0.3 * rate);
  for (let n = 0; n < out.length; n += 1)
    out[n] *= scale * Math.min(1, (out.length - 1 - n) / fade);
  return out;
}

const kept = new Map<string, Float32Array>();

/** Worked out once a visit, however often iOS throws the audio away. */
export function keep(key: string, make: () => Float32Array): Float32Array {
  let data = kept.get(key);
  if (!data) {
    data = make();
    kept.set(key, data);
  }
  return data;
}
