import { voiced } from "./audio";
import { RATE, type Kokoro } from "./kokoro";
import type { Held } from "../tides-out-sounds";

// A hiss of any length, out of the voice's own: many little bits of the "sh"
// at the end of "hush", from here and there, laid over one another.

const WORDS: Record<Held[0], string> = { ʃ: "hˈʌʃ.", f: "ˈɔf." };
const GRAIN = Math.round(RATE * 0.04);
/** Against the loudest of the word it came from, about as in speech. */
const LOUD = 0.09;

/** Always the same, so the same line is always the same recording. */
function dice(seed: number) {
  let a = seed;
  return () => {
    a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff;
    return a / 0x7fffffff;
  };
}

/** Without what is under 1.5 kHz: the hum of a vowel, not the hiss. */
function thin(samples: Float32Array): Float32Array {
  const keep = Math.exp((-2 * Math.PI * 1500) / RATE);
  let x = samples;
  for (let pass = 0; pass < 3; pass += 1) {
    let [last, y] = [0, 0];
    x = x.map((now) => {
      y = keep * (y + now - last);
      last = now;
      return y;
    });
  }
  return x;
}

/**
 * The longest stretch of it that is only hiss: it goes up and down so many
 * more times than a voice does. (The model's own times are a little off.)
 */
export function hissOf(samples: Float32Array): Float32Array {
  const step = Math.round(RATE * 0.01);
  let best: [number, number] = [0, 0];
  let from = 0;
  for (let at = 0; at + step <= samples.length; at += step) {
    let [turns, power] = [0, 0];
    for (let i = at + 1; i < at + step; i += 1) {
      if (samples[i] > 0 !== samples[i - 1] > 0) turns += 1;
      power += samples[i] ** 2;
    }
    const isHiss = turns / step > 0.2 && Math.sqrt(power / step) > 0.004;
    if (!isHiss) from = at + step;
    else if (at + step - from > best[1] - best[0]) best = [from, at + step];
  }
  return samples.subarray(...best);
}

async function hiss([sound, seconds]: Held, say: Kokoro["say"]) {
  const own = thin(hissOf((await say(WORDS[sound], 0.8)).samples));
  if (own.length < GRAIN * 1.5) throw new Error(`Too little of ${sound}`);
  const out = new Float32Array(Math.round(seconds * RATE));
  const roll = dice(7);
  for (let to = -GRAIN / 2; to < out.length; to += GRAIN / 4) {
    const start = Math.floor(roll() * (own.length - GRAIN));
    for (let i = 0; i < GRAIN; i += 1) {
      if (to + i < 0 || to + i >= out.length) continue;
      out[to + i] += own[start + i] * Math.sin((Math.PI * i) / GRAIN) ** 2;
    }
  }
  const power = Math.sqrt(out.reduce((sum, x) => sum + x * x, 0) / out.length);
  return out.map((x) => (x / power) * LOUD);
}

/** The hisses one into the other: up quickly, and away slowly. */
export async function held(
  sounds: readonly Held[],
  say: Kokoro["say"]
): Promise<Float32Array> {
  const each: Float32Array[] = [];
  for (const one of sounds) each.push(await hiss(one, say));
  const over = Math.round(RATE * 0.03);
  const total = each.reduce((n, x) => n + x.length - over, over);
  const out = new Float32Array(total);
  let at = 0;
  each.forEach((x, n) => {
    const isLast = n === each.length - 1;
    const up = n === 0 ? RATE * 0.05 : over;
    const down = isLast ? x.length * 0.4 : over;
    x.forEach((y, i) => {
      out[at + i] += y * Math.min(1, i / up, (x.length - i) / down);
    });
    at += x.length - over;
  });
  return out;
}

/** Said one after the other, with a breath between. */
export function joined(parts: readonly Float32Array[]): Float32Array {
  if (parts.length === 1) return parts[0];
  const gap = new Float32Array(Math.round(RATE * 0.16));
  const trimmed = parts.flatMap((part, i) => {
    const cut = part.slice(...voiced(part, RATE));
    return i ? [gap, cut] : [cut];
  });
  const out = new Float32Array(trimmed.reduce((n, x) => n + x.length, 0));
  let at = 0;
  for (const x of trimmed) {
    out.set(x, at);
    at += x.length;
  }
  return out;
}
