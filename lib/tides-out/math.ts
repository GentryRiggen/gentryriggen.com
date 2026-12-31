export const TURN = Math.PI * 2;

export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const clamp = (x: number, a: number, b: number) =>
  x < a ? a : x > b ? b : x;
export const smooth = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
/** The short way round from `a` to `b` (radians). */
export const turnTo = (a: number, b: number) => {
  const d = (b - a) % TURN;
  if (d > Math.PI) return d - TURN;
  return d < -Math.PI ? d + TURN : d;
};
/** How much of a gap is closed in `dt` at `rate` a second. */
export const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** A small repeatable stream of numbers from one (0 to 1). */
export type Dice = () => number;
export function dice(seed: number): Dice {
  let s = (Math.floor(Math.abs(seed) * 2147483646) % 2147483646) + 1;
  for (let i = 0; i < 3; i += 1) s = (s * 48271) % 2147483647;
  return () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
}
export function shuffled<T>(list: readonly T[], roll: Dice): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(roll() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// A map is laid point by point, so the same few corners are asked for again
// and again: the last ones worked out are kept (a sine is slow).
const KEPT = 1 << 14;
const keptKey = new Float64Array(KEPT).fill(NaN);
const kept = new Float64Array(KEPT);
/** A number from 0 to 1 for each pair of whole numbers. */
const hash = (x: number, z: number) => {
  const key = x * 1048576 + z;
  const at = (x * 181 + z * 7919) & (KEPT - 1);
  if (keptKey[at] === key) return kept[at];
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  keptKey[at] = key;
  return (kept[at] = s - Math.floor(s));
};
export function noise(x: number, z: number): number {
  const i = Math.floor(x);
  const j = Math.floor(z);
  const u = smooth(0, 1, x - i);
  const v = smooth(0, 1, z - j);
  return lerp(
    lerp(hash(i, j), hash(i + 1, j), u),
    lerp(hash(i, j + 1), hash(i + 1, j + 1), u),
    v
  );
}
export const fbm = (x: number, z: number) =>
  0.52 * noise(x, z) +
  0.28 * noise(x * 2.1 + 5, z * 2.1) +
  0.14 * noise(x * 4.3, z * 4.3 + 9) +
  0.06 * noise(x * 8.9 + 2, z * 8.9);
/** 0 to 1, sharp along the top. */
export const ridge = (x: number, z: number) =>
  1 - Math.abs(2 * fbm(x, z) - 1) * 1.6;
