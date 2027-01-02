// Gran breathes, and her recordings have a room in them, so what is quiet is
// told by how loud she is, not by silence.

const STEP_S = 0.01;
/** The quiet left before her first sound and after her last. */
const LEAD_S = 0.03;
const TAIL_S = 0.08;
/** No longer wait than this in the middle of a line. */
export const LONGEST_PAUSE_S = 0.5;
/** Cut this soon before a number, so that its first sound is whole. */
const EARLY_S = 0.04;

function levels(samples: Float32Array, rate: number): number[] {
  const step = Math.round(rate * STEP_S);
  return Array.from({ length: Math.floor(samples.length / step) }, (_, i) => {
    let sum = 0;
    for (const each of samples.subarray(i * step, (i + 1) * step))
      sum += each * each;
    return Math.sqrt(sum / step);
  });
}

/** Where it is under `part` of her loudest, between sounds: from, to. */
function pauses(all: readonly number[], part: number): [number, number][] {
  const quiet = Math.max(...all) * part;
  const found: [number, number][] = [];
  let last = all.findIndex((level) => level > quiet);
  for (let i = last + 1; i < all.length; i += 1) {
    if (all[i] <= quiet) continue;
    if (i - last > 1) found.push([last + 1, i]);
    last = i;
  }
  return found;
}

function joined(parts: readonly Float32Array[], rate: number): Float32Array {
  const fade = rate * 0.006;
  const out = new Float32Array(parts.reduce((n, { length }) => n + length, 0));
  let at = 0;
  for (const part of parts) {
    part.forEach((each, i) => {
      out[at + i] = each * Math.min(1, i / fade, (part.length - 1 - i) / fade);
    });
    at += part.length;
  }
  return out;
}

/** Her line without the empty ends, and with no long wait in it. */
export function trimmed(samples: Float32Array, rate: number): Float32Array {
  const all = levels(samples, rate);
  const quiet = Math.max(...all) * 0.012;
  const at = (seconds: number) => Math.round(seconds * rate);
  const from = all.findIndex((level) => level > quiet) * STEP_S - LEAD_S;
  // Stricter at the end: a room left running there is only a wait.
  const to = (all.findLastIndex((level) => level > quiet * 2) + 1) * STEP_S;
  const parts: Float32Array[] = [];
  let start = Math.max(0, from);
  for (const [a, b] of pauses(all, 0.025)) {
    const extra = (b - a) * STEP_S - LONGEST_PAUSE_S;
    if (extra <= 0) continue;
    const middle = ((a + b) / 2) * STEP_S;
    parts.push(samples.slice(at(start), at(middle - extra / 2)));
    start = middle + extra / 2;
  }
  parts.push(samples.slice(at(start), at(to + TAIL_S)));
  return joined(parts, rate);
}

/**
 * One reading of a list, cut into its `count` parts at the longest pauses.
 * Null if there aren't enough clear ones.
 */
export function pieces(
  samples: Float32Array,
  rate: number,
  count: number
): Float32Array[] | null {
  const cuts = pauses(levels(samples, rate), 0.05)
    .sort(([a, b], [c, d]) => d - c - (b - a))
    .slice(0, count - 1)
    .sort(([a], [c]) => a - c);
  if (cuts.length < count - 1 || cuts.some(([a, b]) => b - a < 8)) return null;
  const edges = cuts.map(([a, b]) =>
    Math.round(Math.max(a * STEP_S, b * STEP_S - EARLY_S) * rate)
  );
  return [0, ...edges].map((from, i) =>
    joined([samples.slice(from, edges[i] ?? samples.length)], rate)
  );
}
