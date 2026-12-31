import { noiseFrom } from "@/components/tides-out/audio/samples";

/**
 * Sums on sound: numbers in, numbers out. Everything heard in the game is
 * worked out with these once, a little at a time, and then only played back,
 * so a flood costs an old iPad four loops and a fader.
 */

export const RATE = 24000;
const TAU = 2 * Math.PI;

export type Luck = () => number;
/** 0 to 1, the same on every device and every time. */
export const luckOf = (seed: number): Luck => {
  const next = noiseFrom(seed * 2654435 + 97);
  // The first few of a small seed are all alike.
  for (let i = 0; i < 8; i += 1) next();
  return () => (next() + 1) / 2;
};

export const between = (luck: Luck, from: number, to: number): number =>
  from * (to / from) ** luck();

export interface Swept {
  low: number;
  band: number;
  high: number;
}

/** A filter whose pitch may move at every sample; it is cheap if it doesn't. */
export function swept(rate = RATE): (x: number, f: number, q: number) => Swept {
  let a = 0;
  let b = 0;
  let had = -1;
  let hadQ = -1;
  let [g, k, a1] = [0, 0, 0];
  const out: Swept = { low: 0, band: 0, high: 0 };
  return (x, f, q) => {
    if (f !== had || q !== hadQ) {
      had = f;
      hadQ = q;
      g = Math.tan((Math.PI * Math.min(f, rate * 0.45)) / rate);
      k = 1 / q;
      a1 = 1 / (1 + g * (g + k));
    }
    const v3 = x - b;
    const v1 = a1 * a + g * a1 * v3;
    const v2 = b + g * a1 * a + g * g * a1 * v3;
    a = 2 * v1 - a;
    b = 2 * v2 - b;
    out.low = v2;
    out.band = v1 * k;
    out.high = x - k * v1 - v2;
    return out;
  };
}

export const silence = (seconds: number): Float32Array =>
  new Float32Array(Math.ceil(seconds * RATE));

/** Adds a sound to `out` from `at`: `f` is given the seconds since then. */
export function add(
  out: Float32Array,
  at: number,
  seconds: number,
  f: (t: number) => number
) {
  const from = Math.max(0, Math.round(at * RATE));
  const to = Math.min(out.length, Math.round((at + seconds) * RATE));
  for (let n = from; n < to; n += 1) out[n] += f((n - from) / RATE);
}

/** A note that dies away, by turning a pointer: it costs no sines. */
export function ringing(
  out: Float32Array,
  at: number,
  f: number,
  level: number,
  tau: number
) {
  const c = Math.cos((TAU * f) / RATE);
  const s = Math.sin((TAU * f) / RATE);
  const fade = Math.exp(-1 / (tau * RATE));
  const from = Math.round(at * RATE);
  const to = Math.min(out.length, from + Math.round(tau * 6 * RATE));
  let x = level;
  let y = 0;
  for (let n = from; n < to; n += 1) {
    const next = (x * c - y * s) * fade;
    y = (x * s + y * c) * fade;
    x = next;
    out[n] += y * Math.min(1, (n - from) / 40);
  }
}

/** Up in `attack`, then away: `tau` is how long it takes to lose two thirds. */
export const hit = (t: number, tau: number, attack = 0.001): number =>
  Math.min(1, t / attack) * Math.exp(-t / tau);

/** Straight lines through [seconds, value] corners. */
export function line(
  corners: readonly (readonly [number, number])[]
): (t: number) => number {
  return (t) => {
    if (t <= corners[0][0]) return corners[0][1];
    for (let i = 1; i < corners.length; i += 1) {
      const [end, to] = corners[i];
      if (t > end) continue;
      const [start, from] = corners[i - 1];
      return from + ((to - from) * (t - start)) / (end - start);
    }
    return corners[corners.length - 1][1];
  };
}

/** How long a bubble of this pitch rings: big ones longer. */
const ringOf = (f: number) => {
  const radius = 3.26 / f;
  // Really big ones would hoot.
  return Math.min(0.045, 1 / (0.13 / radius + 0.0072 * radius ** -1.5));
};

/**
 * What water is made of: a bubble rings like a little bell, and its note goes
 * up as it nears the top. With a `side` it goes round the end of a loop.
 */
export function bubble(
  sides: readonly Float32Array[],
  at: number,
  f: number,
  level: number,
  rise = 0.1,
  pan = 0.5,
  isLoop = false
) {
  const tau = ringOf(f) * 1.5;
  const count = Math.floor(tau * 5 * RATE);
  const first = Math.round(at * RATE);
  const attack = Math.max(6, RATE / f / 3);
  const left = level * Math.sqrt(1 - pan);
  const right = level * Math.sqrt(pan);
  const [l, r = l] = sides;
  const isMono = r === l;
  let phase = 0;
  for (let n = 0; n < count; n += 1) {
    let to = first + n;
    if (to >= l.length) {
      if (!isLoop) return;
      to %= l.length;
    }
    const t = n / RATE;
    phase += (TAU * f * (1 + rise * Math.min(1.6, t / tau))) / RATE;
    const v = Math.sin(phase) * Math.min(1, n / attack) * Math.exp(-t / tau);
    if (isMono) l[to] += level * v;
    else {
      l[to] += left * v;
      r[to] += right * v;
    }
  }
}

/** Slow things are worked out this often, and drawn straight in between. */
const SLOW = 200;

/** A slow wandering, -1 to 1 or so, that ends where it began. */
export function wander(seed: number, seconds: number, fastest: number) {
  const luck = luckOf(seed);
  const table = new Float32Array(Math.ceil(seconds * SLOW) + 2);
  for (let i = 0; i < 6; i += 1) {
    const turns = Math.max(
      1,
      Math.round(seconds * fastest * (0.15 + 0.85 * luck()))
    );
    const phase = TAU * luck();
    for (let n = 0; n < table.length; n += 1)
      table[n] += Math.sin((TAU * turns * n) / SLOW / seconds + phase) / 3;
  }
  return (t: number) => {
    const at = (t % seconds) * SLOW;
    const i = Math.floor(at);
    return table[i] + (table[i + 1] - table[i]) * (at - i);
  };
}

/** Work that can be put down now and then, so that no frame waits for it. */
export type Slowly<T> = Generator<void, T>;
export function atOnce<T>(work: Slowly<T>): T {
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
  }
}

/** A sound that never ends: what runs over is laid over its beginning. */
export function* looped(
  seconds: number,
  make: (t: number, n: number) => number
): Slowly<Float32Array> {
  const out = silence(seconds);
  const over = Math.round(0.4 * RATE);
  for (let n = 0; n < out.length + over; n += 1) {
    if (n % 4096 === 4095) yield;
    const v = make(n / RATE, n);
    if (n < over) out[n] = v * Math.sin((Math.PI / 2) * (n / over));
    else if (n < out.length) out[n] = v;
    else
      out[n - out.length] +=
        v * Math.cos((Math.PI / 2) * ((n - out.length) / over));
  }
  return out;
}

/** To one loudness (its mean, not its peak), for loops. */
export function levelled(
  sides: readonly Float32Array[],
  rms: number
): Float32Array[] {
  return sides.map((side) => {
    let sum = 0;
    for (const v of side) sum += v * v;
    const scale = rms / Math.sqrt(sum / side.length || 1);
    return side.map((v) => Math.tanh(v * scale * 1.2) / 1.2);
  });
}

/** To one peak, its end faded, for sounds that are played once. */
export function finished(
  out: Float32Array,
  peak = 0.9,
  tail = 0.05
): Float32Array {
  let top = 0;
  for (const v of out) top = Math.max(top, Math.abs(v));
  const scale = top > 0 ? peak / top : 0;
  const fade = tail * RATE;
  for (let n = 0; n < out.length; n += 1)
    out[n] *= scale * Math.min(1, (out.length - 1 - n) / fade);
  return out;
}

/** Struck stone, wood or iron: notes that don't belong together. */
export function struck(
  out: Float32Array,
  at: number,
  level: number,
  modes: readonly (readonly [f: number, level: number, tau: number])[]
) {
  for (const [f, much, tau] of modes)
    add(
      out,
      at,
      tau * 7,
      (t) => level * much * hit(t, tau, 0.0006) * Math.sin(TAU * f * t)
    );
}

/** A dull weight coming down: heard on a phone by what is over 200 Hz. */
export function thud(
  out: Float32Array,
  at: number,
  level: number,
  from: number,
  to: number,
  tau: number,
  push = 2
) {
  let phase = 0;
  add(out, at, tau * 7, (t) => {
    phase += (TAU * (to + (from - to) * Math.exp(-t / (tau * 0.35)))) / RATE;
    return level * Math.tanh(push * Math.sin(phase) * hit(t, tau, 0.002));
  });
}

/**
 * Noise through a band that moves, as loud as `env` says. The band is cut
 * twice: once leaves a hiss over it. A long one can be put down half way.
 */
export function* hushing(
  out: Float32Array,
  at: number,
  seconds: number,
  luck: Luck,
  env: (t: number) => number,
  pitch: (t: number) => number,
  q = 0.8,
  kind: keyof Swept = "band"
): Slowly<void> {
  const once = swept();
  const twice = swept();
  const from = Math.max(0, Math.round(at * RATE));
  const to = Math.min(out.length, Math.round((at + seconds) * RATE));
  let f = 0;
  for (let n = 0; n < to - from; n += 1) {
    if (n % 8192 === 8191) yield;
    const t = n / RATE;
    if (n % 24 === 0) f = Math.max(30, pitch(t));
    const v = once(luck() * 2 - 1, f, q)[kind];
    out[from + n] += 1.3 * env(t) * twice(v, f, q)[kind];
  }
}
export function hush(...all: Parameters<typeof hushing>): void {
  atOnce(hushing(...all));
}
