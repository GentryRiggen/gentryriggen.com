/** The same lumps every time, for land, bark and leaves. */
export function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function noise(x: number, y: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = x - i;
  const v = y - j;
  const a = u * u * (3 - 2 * u);
  const b = v * v * (3 - 2 * v);
  const lerp = (p: number, q: number, t: number) => p + (q - p) * t;
  return lerp(
    lerp(hash(i, j), hash(i + 1, j), a),
    lerp(hash(i, j + 1), hash(i + 1, j + 1), a),
    b
  );
}

export const smooth = (v: number) => {
  const u = Math.min(1, Math.max(0, v));
  return u * u * (3 - 2 * u);
};
