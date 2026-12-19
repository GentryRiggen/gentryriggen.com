import type { FactionId } from "@/lib/hardpoint/battle/types";

/**
 * The score's drums (0.80.0), worked out as samples once per kit and kept,
 * so a hit in a fight is one buffer playing, never a graph of oscillators
 * built for it: cheap enough for an old iPad at 170 beats a minute. Pure
 * (numbers in, numbers out), so tests can measure the hits.
 *
 * A phone's speaker plays almost nothing under 200 Hz, so every kick here
 * carries its thump higher up: a pitched knock between 100 and 250 Hz, a
 * beater's click, and the low body driven until it throws off harmonics the
 * ear reads as the missing bass.
 */
export type DrumName =
  | "kick"
  | "snare"
  | "clap"
  | "hat"
  | "open"
  | "shaker"
  | "rim"
  | "tom"
  | "taiko"
  | "crash"
  | "boom"
  | "heart";

export const DRUMS: readonly DrumName[] = [
  "kick",
  "snare",
  "clap",
  "hat",
  "open",
  "shaker",
  "rim",
  "tom",
  "taiko",
  "crash",
  "boom",
  "heart",
];

/** The pitch a tom is made at; a fill plays it faster or slower. */
export const TOM_HZ = 110;

export type Kit = Record<DrumName, Float32Array>;

interface KickShape {
  /** Where the pitch starts and where it settles, Hz. */
  from: number;
  to: number;
  /** How fast it falls, seconds. */
  fall: number;
  /** How long the body rings. */
  decay: number;
  /** The knock a phone can play: its pitch and how loud. */
  knock: number;
  knockLevel: number;
  /** How hard it is driven (harmonics). */
  drive: number;
  click: number;
}

interface SnareShape {
  /** The drum's own note, Hz. */
  body: number;
  bodyLevel: number;
  /** The wires: their band and how long they ring. */
  low: number;
  high: number;
  ring: number;
  noiseLevel: number;
  /** A gated snare holds its noise, then stops dead. */
  gate?: number;
  drive: number;
}

interface KitShape {
  kick: KickShape;
  snare: SnareShape;
  /** A hat's brightness (its high-pass) and the open one's length. */
  hatHz: number;
  openRing: number;
  /** Tom and taiko drive. */
  skin: number;
}

/**
 * Each faction's kit. Brass: a field drum and drums the size of a door.
 * Rattlers: short and cracked, everything pushed into the red. The Quiet:
 * a round techno kick and a dry clap. Overwatch: an eighties kick and the
 * big gated snare.
 */
export const KITS: Record<FactionId, KitShape> = {
  brass: {
    kick: {
      from: 190,
      to: 52,
      fall: 0.05,
      decay: 0.34,
      knock: 148,
      knockLevel: 0.75,
      drive: 3,
      click: 0.35,
    },
    snare: {
      body: 225,
      bodyLevel: 0.55,
      low: 1800,
      high: 9000,
      ring: 0.11,
      noiseLevel: 0.9,
      drive: 2,
    },
    hatHz: 7000,
    openRing: 0.3,
    skin: 2.4,
  },
  rattlers: {
    kick: {
      from: 240,
      to: 54,
      fall: 0.028,
      decay: 0.26,
      knock: 160,
      knockLevel: 0.8,
      drive: 5,
      click: 0.6,
    },
    snare: {
      body: 240,
      bodyLevel: 0.7,
      low: 1200,
      high: 7500,
      ring: 0.16,
      noiseLevel: 1,
      drive: 4,
    },
    hatHz: 5500,
    openRing: 0.22,
    skin: 3.5,
  },
  quiet: {
    kick: {
      from: 170,
      to: 54,
      fall: 0.045,
      decay: 0.36,
      knock: 150,
      knockLevel: 0.6,
      drive: 2.6,
      click: 0.3,
    },
    snare: {
      body: 200,
      bodyLevel: 0.4,
      low: 900,
      high: 5000,
      ring: 0.09,
      noiseLevel: 0.7,
      drive: 1.6,
    },
    hatHz: 7000,
    openRing: 0.18,
    skin: 2,
  },
  overwatch: {
    kick: {
      from: 210,
      to: 50,
      fall: 0.038,
      decay: 0.36,
      knock: 145,
      knockLevel: 0.85,
      drive: 3.4,
      click: 0.45,
    },
    snare: {
      body: 190,
      bodyLevel: 0.65,
      low: 700,
      high: 6500,
      ring: 0.07,
      noiseLevel: 1,
      gate: 0.2,
      drive: 2.2,
    },
    hatHz: 7500,
    openRing: 0.26,
    skin: 2.8,
  },
};

/** The same noise every time, so a kit sounds the same on every device. */
function noiseOf(length: number, seed: number): Float32Array {
  const out = new Float32Array(length);
  let s = seed >>> 0 || 1;
  for (let n = 0; n < length; n += 1) {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    out[n] = ((s >>> 0) / 4294967296) * 2 - 1;
  }
  return out;
}

type FilterType = "lowpass" | "highpass" | "bandpass";

/** A second-order filter run over a signal, in place. */
function filtered(
  signal: Float32Array,
  type: FilterType,
  freq: number,
  rate: number,
  q = 0.707
): Float32Array {
  const f = Math.min(freq, rate * 0.45);
  const w = (2 * Math.PI * f) / rate;
  const alpha = Math.sin(w) / (2 * q);
  const cos = Math.cos(w);
  const [b0, b1, b2] =
    type === "lowpass"
      ? [(1 - cos) / 2, 1 - cos, (1 - cos) / 2]
      : type === "highpass"
        ? [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2]
        : [alpha, 0, -alpha];
  const a0 = 1 + alpha;
  const a1 = -2 * cos;
  const a2 = 1 - alpha;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let n = 0; n < signal.length; n += 1) {
    const x = signal[n];
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    signal[n] = y;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
  }
  return signal;
}

const drive = (x: number, amount: number) =>
  Math.tanh(x * amount) / Math.tanh(amount);

/** Scales a hit so its loudest sample is `peak`. */
function normalised(signal: Float32Array, peak = 0.9): Float32Array {
  let top = 0;
  for (let n = 0; n < signal.length; n += 1)
    top = Math.max(top, Math.abs(signal[n]));
  if (top > 0)
    for (let n = 0; n < signal.length; n += 1) signal[n] *= peak / top;
  // The last few samples fade, so a hit never ends on a click.
  const tail = Math.min(signal.length, 32);
  for (let n = 0; n < tail; n += 1) signal[signal.length - 1 - n] *= n / tail;
  return signal;
}

/** A sine whose pitch falls from `from` to `to`, `fall` seconds to settle. */
function falling(
  length: number,
  rate: number,
  from: number,
  to: number,
  fall: number
): Float32Array {
  const out = new Float32Array(length);
  let phase = 0;
  for (let n = 0; n < length; n += 1) {
    const t = n / rate;
    phase += (2 * Math.PI * (to + (from - to) * Math.exp(-t / fall))) / rate;
    out[n] = Math.sin(phase);
  }
  return out;
}

function kick(rate: number, k: KickShape, seed: number): Float32Array {
  const length = Math.floor(rate * (k.decay * 1.3 + 0.05));
  const body = falling(length, rate, k.from, k.to, k.fall);
  const click = filtered(noiseOf(length, seed), "highpass", 2500, rate);
  const out = new Float32Array(length);
  for (let n = 0; n < length; n += 1) {
    const t = n / rate;
    const env = Math.exp(-t / (k.decay / 3));
    // The knock: what a phone plays of the kick.
    const knock =
      (Math.sin(2 * Math.PI * k.knock * t) +
        0.45 * Math.sin(2 * Math.PI * k.knock * 1.5 * t)) *
      Math.exp(-t / 0.06) *
      k.knockLevel *
      1.4;
    out[n] =
      drive(body[n] * env * 0.8 + knock, k.drive) +
      click[n] * Math.exp(-t / 0.0025) * k.click +
      Math.sin(2 * Math.PI * 1700 * t) * Math.exp(-t / 0.004) * k.click * 0.5;
  }
  return normalised(out);
}

function snare(rate: number, s: SnareShape, seed: number): Float32Array {
  const length = Math.floor(rate * ((s.gate ?? s.ring * 2.5) + 0.12));
  const wires = filtered(
    filtered(noiseOf(length, seed), "highpass", s.low, rate),
    "lowpass",
    s.high,
    rate
  );
  const out = new Float32Array(length);
  for (let n = 0; n < length; n += 1) {
    const t = n / rate;
    const wireEnv = s.gate
      ? t < s.gate
        ? 0.55 + 0.45 * Math.exp(-t / 0.03)
        : Math.exp(-(t - s.gate) / 0.008)
      : Math.exp(-t / (s.ring / 2));
    const tone =
      (Math.sin(2 * Math.PI * s.body * t) +
        0.5 * Math.sin(2 * Math.PI * s.body * 1.6 * t)) *
      Math.exp(-t / 0.045) *
      s.bodyLevel;
    out[n] = drive(tone + wires[n] * wireEnv * s.noiseLevel, s.drive);
  }
  return normalised(out);
}

function clap(rate: number, seed: number): Float32Array {
  const length = Math.floor(rate * 0.32);
  const noise = filtered(
    filtered(noiseOf(length, seed), "bandpass", 1300, rate, 0.9),
    "highpass",
    600,
    rate
  );
  const out = new Float32Array(length);
  for (let n = 0; n < length; n += 1) {
    const t = n / rate;
    let env = Math.exp(-Math.max(0, t - 0.024) / 0.07) * (t >= 0.024 ? 1 : 0);
    for (const at of [0, 0.009, 0.017])
      if (t >= at) env = Math.max(env, Math.exp(-(t - at) / 0.0035));
    out[n] = noise[n] * env;
  }
  return normalised(out, 0.85);
}

/** Six detuned squares, like the old drum machines, then only the top. */
function metal(length: number, rate: number, base: number): Float32Array {
  const out = new Float32Array(length);
  const ratios = [2, 3, 4.16, 5.43, 6.79, 8.21];
  for (let n = 0; n < length; n += 1) {
    const t = n / rate;
    let sum = 0;
    for (const r of ratios)
      sum += Math.sin(2 * Math.PI * base * r * t) > 0 ? 1 : -1;
    out[n] = sum / ratios.length;
  }
  return out;
}

function hat(
  rate: number,
  hz: number,
  ring: number,
  seed: number
): Float32Array {
  const length = Math.floor(rate * (ring * 4 + 0.01));
  const tone = metal(length, rate, 300);
  const noise = noiseOf(length, seed);
  const out = new Float32Array(length);
  for (let n = 0; n < length; n += 1)
    out[n] = (tone[n] * 0.6 + noise[n] * 0.5) * Math.exp(-n / rate / ring);
  filtered(filtered(out, "highpass", hz * 0.8, rate), "highpass", hz, rate);
  return normalised(out, 0.8);
}

function shaker(rate: number, seed: number): Float32Array {
  const length = Math.floor(rate * 0.11);
  const out = filtered(noiseOf(length, seed), "highpass", 5000, rate);
  for (let n = 0; n < length; n += 1) {
    const t = n / rate;
    out[n] *=
      Math.min(1, t / 0.012) * Math.exp(-Math.max(0, t - 0.012) / 0.025);
  }
  return normalised(out, 0.7);
}

function rim(rate: number, seed: number): Float32Array {
  const length = Math.floor(rate * 0.07);
  const noise = filtered(noiseOf(length, seed), "bandpass", 2500, rate, 1.5);
  const out = new Float32Array(length);
  for (let n = 0; n < length; n += 1) {
    const t = n / rate;
    out[n] =
      (Math.sin(2 * Math.PI * 1650 * t) * 0.8 +
        Math.sin(2 * Math.PI * 520 * t) * 0.6) *
        Math.exp(-t / 0.012) +
      noise[n] * Math.exp(-t / 0.004);
  }
  return normalised(out, 0.8);
}

/** A tom (at `TOM_HZ`) or a taiko: a skin that drops, with its knock. */
function skin(
  rate: number,
  from: number,
  to: number,
  decay: number,
  amount: number,
  seed: number
): Float32Array {
  const length = Math.floor(rate * decay * 1.4);
  const body = falling(length, rate, from, to, decay / 4);
  const hitNoise = filtered(noiseOf(length, seed), "lowpass", 1800, rate);
  const out = new Float32Array(length);
  for (let n = 0; n < length; n += 1) {
    const t = n / rate;
    out[n] =
      drive(body[n] * Math.exp(-t / (decay / 3)), amount) +
      hitNoise[n] * Math.exp(-t / 0.02) * 0.5;
  }
  return normalised(out);
}

function crash(rate: number, seed: number): Float32Array {
  const length = Math.floor(rate * 1.8);
  const tone = metal(length, rate, 410);
  const noise = noiseOf(length, seed);
  const out = new Float32Array(length);
  for (let n = 0; n < length; n += 1) {
    const t = n / rate;
    out[n] = (noise[n] * 0.7 + tone[n] * 0.3) * Math.exp(-t / 0.45);
  }
  filtered(filtered(out, "highpass", 3500, rate), "lowpass", 12000, rate);
  return normalised(out, 0.7);
}

/** A drum the size of a Walker's foot: the drop. */
function boom(rate: number, seed: number): Float32Array {
  const length = Math.floor(rate * 1.6);
  const body = falling(length, rate, 140, 36, 0.12);
  const rumble = filtered(noiseOf(length, seed), "lowpass", 380, rate);
  const out = new Float32Array(length);
  for (let n = 0; n < length; n += 1) {
    const t = n / rate;
    out[n] =
      drive(
        body[n] * Math.exp(-t / 0.45) +
          Math.sin(2 * Math.PI * 105 * t) * Math.exp(-t / 0.12) * 0.7,
        3
      ) +
      rumble[n] * Math.exp(-t / 0.35) * 2.5;
  }
  return normalised(out);
}

/** A heart, under it all: lub-dub, a little higher than a real one. */
function heart(rate: number): Float32Array {
  const length = Math.floor(rate * 0.42);
  const out = new Float32Array(length);
  for (let n = 0; n < length; n += 1) {
    const t = n / rate;
    const beat = (at: number, size: number) =>
      t < at
        ? 0
        : Math.sin(
            2 * Math.PI * (60 + 70 * Math.exp(-(t - at) / 0.03)) * (t - at)
          ) *
          Math.exp(-(t - at) / 0.06) *
          size;
    out[n] = drive(beat(0, 1) + beat(0.2, 0.7), 2.5);
  }
  return normalised(out);
}

/** Every drum in a faction's kit, at `rate` samples a second. */
export function renderKit(faction: FactionId, rate: number): Kit {
  const key = `${faction}:${rate}`;
  const known = rendered.get(key);
  if (known) return known;
  const kit = synthesize(faction, rate);
  rendered.set(key, kit);
  return kit;
}

/**
 * Kits already made, by faction and sample rate. A kit takes a fifth of a
 * second of main thread on a laptop (far more on an old iPad), and iOS
 * replaces the audio context after an interruption: a new context only
 * copies the samples into buffers, never draws them again.
 */
const rendered = new Map<string, Kit>();

function synthesize(faction: FactionId, rate: number): Kit {
  const shape = KITS[faction];
  const seed = faction.length * 7919 + faction.charCodeAt(0);
  return {
    kick: kick(rate, shape.kick, seed),
    snare: snare(rate, shape.snare, seed + 1),
    clap: clap(rate, seed + 2),
    hat: hat(rate, shape.hatHz, 0.028, seed + 3),
    open: hat(rate, shape.hatHz * 0.85, shape.openRing / 3, seed + 4),
    shaker: shaker(rate, seed + 5),
    rim: rim(rate, seed + 6),
    tom: skin(rate, TOM_HZ * 1.9, TOM_HZ, 0.3, shape.skin, seed + 7),
    taiko: skin(rate, 200, 100, 0.55, shape.skin, seed + 8),
    crash: crash(rate, seed + 9),
    boom: boom(rate, seed + 10),
    heart: heart(rate),
  };
}
