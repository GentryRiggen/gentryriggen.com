/** One small seeded generator: the same seed, the same round. */
export interface Rng {
  s: number;
}

export function next(r: Rng): number {
  r.s = (r.s + 0x6d2b79f5) | 0;
  let t = Math.imul(r.s ^ (r.s >>> 15), 1 | r.s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const between = (r: Rng, a: number, b: number): number =>
  a + (b - a) * next(r);

export const pick = <T>(r: Rng, of: readonly T[]): T =>
  of[Math.min(of.length - 1, Math.floor(next(r) * of.length))];

export function shuffled<T>(r: Rng, of: readonly T[]): T[] {
  const out = [...of];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next(r) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
