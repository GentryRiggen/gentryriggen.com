import {
  biquad,
  type DrumName,
  hz,
  renderDrum,
  renderVoice,
} from "@/components/tides-out/audio/samples";
import { finished, hit, hush, luckOf, RATE, silence, thud } from "./dsp";

/**
 * The band: a felt piano, plucked strings, a marimba, a thumb piano, bowed
 * strings, a horn and a big soft drum. Worked out as samples, one for every
 * third semitone. The guitar, the bass and the small drums are Tide's Out's.
 */
export const VOICES = [
  "piano",
  "harp",
  "guitar",
  "marimba",
  "kalimba",
  "pizz",
  "bass",
  "horn",
  "whistle",
  "strings",
  "pad",
] as const;
export type Voice = (typeof VOICES)[number];

export const DRUM_IDS = [
  "kick",
  "tom",
  "brush",
  "shaker",
  "rim",
  "tamb",
  "snare",
  "crash",
  "big",
  "swell",
] as const;
export type Drum = (typeof DRUM_IDS)[number];
export const isDrum = (voice: Voice | Drum): voice is Drum =>
  (DRUM_IDS as readonly string[]).includes(voice);

/** These hold for as long as they are asked to. */
export const HELD: ReadonlySet<Voice> = new Set([
  "horn",
  "whistle",
  "strings",
  "pad",
]);

const TAU = 2 * Math.PI;

interface Partial_ {
  ratio: number;
  level: number;
  /** Seconds to lose two thirds; 0 holds. */
  tau: number;
}

/** Partials added up by turning a pointer, which costs no sines. */
function sum(
  out: Float32Array,
  freq: number,
  parts: readonly Partial_[],
  attack: number
) {
  for (const { ratio, level, tau } of parts) {
    const f = freq * ratio;
    if (f > RATE * 0.42) continue;
    const c = Math.cos((TAU * f) / RATE);
    const s = Math.sin((TAU * f) / RATE);
    const fade = tau ? Math.exp(-1 / (tau * RATE)) : 1;
    let x = level;
    let y = 0;
    for (let n = 0; n < out.length; n += 1) {
      const nx = (x * c - y * s) * fade;
      y = (x * s + y * c) * fade;
      x = nx;
      out[n] += n < attack * RATE ? y * (n / (attack * RATE)) : y;
    }
  }
}

const ring = (ratio: number, level: number, tau: number): Partial_ => ({
  ratio,
  level,
  tau,
});

/** Hammers with felt under them: hardly any top, and you hear the keys. */
function piano(midi: number): Float32Array {
  const out = silence(2.6);
  const f = hz(midi);
  const long = 1.5 * (262 / f) ** 0.55;
  const parts: Partial_[] = [];
  for (let n = 1; n <= 9; n += 1) {
    const ratio = n * Math.sqrt(1 + 0.00035 * n * n);
    const level = n ** -1.15 * Math.exp(-(f * n) / 1900);
    // Two strings a hair apart, one of which rings on.
    parts.push(
      ring(ratio, level, (long * 0.35) / n ** 0.6),
      ring(ratio * 1.0009, level * 0.45, (long * 1.5) / n ** 0.7)
    );
  }
  sum(out, f, parts, 0.004);
  const luck = luckOf(midi);
  hush(
    out,
    0,
    0.08,
    luck,
    (t) => 0.5 * hit(t, 0.012),
    () => 340,
    0.9
  );
  hush(
    out,
    0.004,
    0.05,
    luck,
    (t) => 0.09 * hit(t, 0.008),
    () => 1800,
    0.9
  );
  return finished(out, 0.8, 0.6);
}

function harp(midi: number): Float32Array {
  const out = silence(2);
  const f = hz(midi);
  const long = 0.9 * (330 / f) ** 0.5;
  const parts: Partial_[] = [];
  for (let n = 1; n <= 8; n += 1)
    parts.push(
      ring(
        n * (1 + 0.0002 * n * n),
        // Plucked a third of the way along.
        (Math.abs(Math.sin(n * 1.02)) / n ** 1.35) * Math.exp(-(f * n) / 4200),
        long / n ** 0.75
      )
    );
  sum(out, f, parts, 0.0022);
  hush(
    out,
    0,
    0.03,
    luckOf(midi),
    (t) => 0.12 * hit(t, 0.004),
    () => 1500
  );
  return finished(out, 0.8, 0.5);
}

function bars(midi: number, isThumb: boolean): Float32Array {
  const f = hz(midi);
  const out = silence(isThumb ? 1.5 : 1.1);
  const long = (isThumb ? 0.55 : 0.3) * (330 / f) ** 0.45;
  sum(
    out,
    f,
    isThumb
      ? [
          ring(1, 1, long),
          ring(2.01, 0.1, long * 0.5),
          ring(5.4, 0.16, 0.05),
          ring(6.27, 0.08, 0.03),
        ]
      : [
          ring(1, 1, long),
          ring(3.93, 0.26, long * 0.22),
          ring(9.6, 0.1, 0.012),
        ],
    0.0016
  );
  const knock = isThumb ? 1300 : 620;
  hush(
    out,
    0,
    0.05,
    luckOf(midi + 300),
    (t) => (isThumb ? 0.25 : 0.4) * hit(t, 0.006),
    () => knock,
    1.1
  );
  return finished(out, 0.8, 0.3);
}

/** A finger on a cello or a viola: short, round, a little woody. */
function pizz(midi: number): Float32Array {
  const out = silence(0.8);
  const f = hz(midi);
  const long = 0.2 * (330 / f) ** 0.3;
  const parts: Partial_[] = [];
  for (let n = 1; n <= 7; n += 1)
    parts.push(
      ring(n, (0.9 / n ** 1.2) * Math.exp(-(f * n) / 2600), long / n ** 0.5)
    );
  sum(out, f, parts, 0.003);
  hush(
    out,
    0,
    0.05,
    luckOf(midi + 900),
    (t) => 0.4 * hit(t, 0.008),
    () => 420
  );
  return finished(out, 0.8, 0.2);
}

const HELD_S = 3.4;

const ROUND = 1024;
/** One turn of a string: its overtones, softer the higher they are. */
function turnOf(
  f: number,
  top: number,
  shifts: readonly number[]
): Float32Array {
  const out = new Float32Array(ROUND + 1);
  shifts.forEach((shift, n) => {
    const i = n + 1;
    if (f * i > RATE * 0.42) return;
    const level = Math.exp(-(f * i) / top) / i;
    for (let at = 0; at <= ROUND; at += 1)
      out[at] += level * Math.sin((TAU * i * at) / ROUND + shift);
  });
  return out;
}

/** Many bows at once, or one horn. */
function bowed(midi: number, kind: "strings" | "pad" | "horn"): Float32Array {
  const f = hz(midi);
  const out = silence(HELD_S);
  const luck = luckOf(midi * 3 + kind.length);
  const players = kind === "horn" ? [0] : [-7, -2.5, 3, 7.5];
  const top = { strings: 2100, pad: 780, horn: 1000 }[kind];
  const speak = { strings: 0.035, pad: 0.35, horn: 0.05 }[kind];
  for (const cents of players) {
    const rate = 4.6 + 1.2 * luck();
    const from = TAU * luck();
    const shifts = Array.from({ length: 14 }, () => TAU * luck());
    const dark = turnOf(f, top * 0.45, shifts);
    const open = turnOf(f, top, shifts);
    const step = (f * 2 ** (cents / 1200) * ROUND) / RATE;
    let at = 0;
    for (let n = 0; n < out.length; n += 1) {
      const t = n / RATE;
      const shake =
        0.003 * Math.min(1, t * 2) * Math.sin(TAU * rate * t + from);
      at += step * (1 + shake);
      if (at >= ROUND) at -= ROUND;
      const i = Math.floor(at);
      const x = at - i;
      const low = dark[i] + (dark[i + 1] - dark[i]) * x;
      const high = open[i] + (open[i + 1] - open[i]) * x;
      // It opens as it is blown, or as the bow bites.
      const much = 1 - Math.exp(-t / 0.1);
      out[n] += (low + (high - low) * much) * (1 - Math.exp(-t / speak));
    }
  }
  return finished(out, 0.75, 0.3);
}

/** A wooden whistle: nearly a pure note, and breath. */
function whistle(midi: number): Float32Array {
  const f = hz(midi);
  const out = silence(HELD_S);
  const luck = luckOf(midi + 77);
  const breath = biquad("band", Math.min(f * 2, 5000), 1.6, RATE);
  let phase = 0;
  for (let n = 0; n < out.length; n += 1) {
    const t = n / RATE;
    const late = Math.min(1, Math.max(0, (t - 0.15) / 0.4));
    phase += (TAU * f * (1 + 0.005 * late * Math.sin(TAU * 5.1 * t))) / RATE;
    const speak = 1 - Math.exp(-t / 0.03);
    out[n] =
      speak *
      (Math.sin(phase) +
        0.16 * Math.sin(2 * phase) +
        0.1 * Math.sin(3 * phase) +
        (0.16 + 0.5 * Math.exp(-t / 0.03)) * breath(luck() * 2 - 1));
  }
  return finished(out, 0.7, 0.3);
}

export function renderTone(
  voice: Voice,
  midi: number
): { data: Float32Array; rate: number } {
  const mine = (data: Float32Array) => ({ data, rate: RATE });
  switch (voice) {
    case "guitar":
      return { data: renderVoice("slack", midi), rate: 24000 };
    case "bass":
      return { data: renderVoice("bass", midi), rate: 24000 };
    case "piano":
      return mine(piano(midi));
    case "harp":
      return mine(harp(midi));
    case "marimba":
    case "kalimba":
      return mine(bars(midi, voice === "kalimba"));
    case "pizz":
      return mine(pizz(midi));
    case "whistle":
      return mine(whistle(midi));
    default:
      return mine(bowed(midi, voice));
  }
}

const BORROWED: Partial<Record<Drum, DrumName>> = {
  kick: "kick",
  tom: "tom",
  brush: "brush",
  shaker: "shaker",
  rim: "rim",
  tamb: "tamb",
  snare: "snare",
  crash: "crash",
};

export function renderHit(drum: Drum): { data: Float32Array; rate: number } {
  const borrowed = BORROWED[drum];
  if (borrowed) return { data: renderDrum(borrowed), rate: 44100 };
  const luck = luckOf(drum.length * 41);
  if (drum === "big") {
    // A drum as wide as a table, hit with something soft.
    const out = silence(1.3);
    thud(out, 0, 0.8, 170, 84, 0.17, 1.8);
    thud(out, 0, 0.75, 330, 214, 0.1, 1.6);
    hush(
      out,
      0,
      0.2,
      luck,
      (t) => 0.9 * hit(t, 0.02, 0.003),
      () => 420
    );
    return { data: finished(out, 0.9, 0.3), rate: RATE };
  }
  // A cymbal stroked up into the flood.
  const out = silence(1.7);
  hush(
    out,
    0,
    1.7,
    luck,
    (t) => (t / 1.5) ** 3 * (t > 1.5 ? Math.exp(-(t - 1.5) / 0.05) : 1),
    (t) => 2600 + 1300 * t,
    0.6
  );
  return { data: finished(out, 0.8, 0.05), rate: RATE };
}
