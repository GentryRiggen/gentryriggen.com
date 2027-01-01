import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
} from "three";

/** The three small pictures every shader reads its detail from. */

const N = 256;

/** The same numbers every time, so a picture can be compared with the last. */
function dice(seed: number): () => number {
  let s = Math.floor(seed * 2 ** 31) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function textureOf(data: Uint8Array<ArrayBuffer>): DataTexture {
  const t = new DataTexture(data, N, N, RGBAFormat, UnsignedByteType);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** How near a place is to the line between two cells: 1 on it. */
function cellsOf(roll: () => number, cells: number, wide: number) {
  const pts = Float64Array.from({ length: cells * cells * 2 }, () => roll());
  return (x: number, y: number) => {
    const u = (x / N) * cells;
    const v = (y / N) * cells;
    let d1 = 9;
    let d2 = 9;
    for (let q = -1; q <= 1; q += 1)
      for (let p = -1; p <= 1; p += 1) {
        const i = Math.floor(u) + p;
        const j = Math.floor(v) + q;
        const at = ((j + cells) % cells) * cells + ((i + cells) % cells);
        const px = i + pts[at * 2] - u;
        const py = j + pts[at * 2 + 1] - v;
        const d = Math.sqrt(px * px + py * py);
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) d2 = d;
      }
    return Math.max(0, 1 - (d2 - d1) * wide);
  };
}

/** Red and green: clouds. Blue: grain. Alpha: cracks between stones. */
export function noiseTexture(): DataTexture {
  const roll = dice(0.618);
  const layer = (cells: number) => {
    const g = Float32Array.from({ length: cells * cells }, () => roll());
    return (x: number, y: number) => {
      const u = (x / N) * cells;
      const v = (y / N) * cells;
      const i = Math.floor(u);
      const j = Math.floor(v);
      const fu = u - i;
      const fv = v - j;
      const a = fu * fu * (3 - 2 * fu);
      const b = fv * fv * (3 - 2 * fv);
      const at = (p: number, q: number) => g[(q % cells) * cells + (p % cells)];
      const top = at(i, j) + (at(i + 1, j) - at(i, j)) * a;
      const low = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * a;
      return top + (low - top) * b;
    };
  };
  const clouds = () => {
    const l = [4, 8, 16, 32, 64].map(layer);
    return (x: number, y: number) =>
      l.reduce((sum, f, i) => sum + f(x, y) * 0.5 ** (i + 1), 0) / 0.96875;
  };
  const a = clouds();
  const b = clouds();
  const g1 = layer(128);
  const g2 = layer(64);
  const crack = cellsOf(roll, 9, 3.2);
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y += 1)
    for (let x = 0; x < N; x += 1) {
      const i = (y * N + x) * 4;
      data[i] = a(x, y) * 255;
      data[i + 1] = b(x, y) * 255;
      data[i + 2] = (g1(x, y) * 0.6 + g2(x, y) * 0.4) * 255;
      data[i + 3] = crack(x, y) * 255;
    }
  return textureOf(data);
}

/**
 * Ripples that fit edge to edge. Red and green: which way they lean. Blue:
 * how high. Alpha: the lace of foam.
 */
export function rippleTexture(): DataTexture {
  const roll = dice(0.271);
  const waves = Array.from({ length: 46 }, (_, i) => {
    const k = 3 + 21 * (i / 45) ** 1.5;
    const way = roll() * Math.PI * 2;
    return {
      kx: Math.round(Math.cos(way) * k),
      kz: Math.round(Math.sin(way) * k),
      at: roll() * Math.PI * 2,
      big: 1 / (2 + k ** 1.15),
    };
  });
  const high = new Float32Array(N * N);
  let most = 0;
  // A wave goes round a whole number of times, so N heights are all it has.
  const turn = new Float64Array(N);
  for (const w of waves) {
    for (let n = 0; n < N; n += 1) {
      const s = Math.sin((n / N) * Math.PI * 2 + w.at);
      // Sharp on top, round below, as water is.
      turn[n] = w.big * (1 - 2 * Math.abs(s) ** 0.8);
    }
    for (let y = 0; y < N; y += 1)
      for (let x = 0; x < N; x += 1)
        high[y * N + x] += turn[(x * w.kx + y * w.kz) & (N - 1)];
  }
  for (const h of high) most = Math.max(most, Math.abs(h));
  const lace = cellsOf(roll, 13, 2.4);
  const froth = cellsOf(roll, 34, 1.9);
  const data = new Uint8Array(N * N * 4);
  const at = (x: number, y: number) =>
    high[((y + N) % N) * N + ((x + N) % N)] / most;
  const byte = (v: number) => Math.max(0, Math.min(255, v));
  for (let y = 0; y < N; y += 1)
    for (let x = 0; x < N; x += 1) {
      const i = (y * N + x) * 4;
      data[i] = byte(127.5 + (at(x - 1, y) - at(x + 1, y)) * 700);
      data[i + 1] = byte(127.5 + (at(x, y - 1) - at(x, y + 1)) * 700);
      data[i + 2] = byte(127.5 + at(x, y) * 127);
      data[i + 3] = byte((lace(x, y) * 0.62 + froth(x, y) * 0.38) * 255);
    }
  return textureOf(data);
}

/**
 * River stones of every size, none touching in rows. Red: how high the dome
 * is. Green: its shade. Blue: its hue. Alpha: whether there is one.
 */
export function pebbleTexture(): DataTexture {
  const roll = dice(0.433);
  const data = new Uint8Array(N * N * 4);
  for (let n = 0; n < 1500; n += 1) {
    // Big ones first; the small ones fill the gaps.
    const r = 2.2 + 9 * (1 - n / 1500) ** 3 * (0.6 + 0.4 * roll());
    const [cx, cy, turn] = [roll() * N, roll() * N, roll() * Math.PI];
    const flat = 0.62 + 0.3 * roll();
    const [shade, hue] = [roll() * 255, roll() * 255];
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const at = (x: number, y: number) =>
      (((Math.floor(cy) + y + N) % N) * N + ((Math.floor(cx) + x + N) % N)) * 4;
    const R = Math.ceil(r);
    const inIt = (x: number, y: number) =>
      Math.hypot(x * c + y * s, (y * c - x * s) / flat) / r;
    let isFree = true;
    for (let y = -R; y <= R && isFree; y += 1)
      for (let x = -R; x <= R; x += 1)
        if (inIt(x, y) < 0.92 && data[at(x, y) + 3] > 60) {
          isFree = false;
          break;
        }
    if (!isFree) continue;
    for (let y = -R; y <= R; y += 1)
      for (let x = -R; x <= R; x += 1) {
        const d = inIt(x, y);
        if (d >= 1.05) continue;
        const i = at(x, y);
        data[i] = Math.sqrt(Math.max(0, 1 - d * d)) * 255;
        data[i + 1] = shade;
        data[i + 2] = hue;
        data[i + 3] = Math.max(data[i + 3], Math.min(1, (1.05 - d) * 5) * 255);
      }
  }
  return textureOf(data);
}
