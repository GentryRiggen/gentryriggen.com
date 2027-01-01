import {
  DataArrayTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
} from "three";

/**
 * What the materials look like close by: a height for each (fibres, grain,
 * stitches, weave, paper), turned into slopes. Red and green are the slope,
 * blue the height.
 */

const N = 256;

/** A small repeatable generator: the same house every time. */
export function dice(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s & 0xfffffff) / 0x10000000;
  };
}

type Height = Float32Array;

const wrap = (v: number): number => ((v % N) + N) % N;

/** Noise that repeats at the edges. */
function cloud(seed: number, size: number): Height {
  const roll = dice(seed);
  const n = Math.round(N / size);
  const grid = Float32Array.from({ length: n * n }, roll);
  const out = new Float32Array(N * N);
  const s = (t: number) => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y += 1)
    for (let x = 0; x < N; x += 1) {
      const [u, v] = [(x / N) * n, (y / N) * n];
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const [a, b] = [s(u - i), s(v - j)];
      const g = (p: number, r: number) =>
        grid[((j + r) % n) * n + ((i + p) % n)];
      out[y * N + x] =
        (g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) +
        (g(0, 1) * (1 - a) + g(1, 1) * a) * b;
    }
  return out;
}

/** Hairs lying every way, one over another. */
function feltHeight(): Height {
  const h = new Float32Array(N * N);
  const roll = dice(11);
  for (let i = 0; i < 5200; i += 1) {
    let [x, y] = [roll() * N, roll() * N];
    let a = roll() * Math.PI * 2;
    const bend = (roll() - 0.5) * 0.16;
    const top = 0.25 + (i / 5200) * 0.6 + roll() * 0.15;
    const long = 14 + roll() * 26;
    for (let s = 0; s < long; s += 0.7) {
      x += Math.cos(a) * 0.7;
      y += Math.sin(a) * 0.7;
      a += bend;
      const o = Math.floor(wrap(y)) * N + Math.floor(wrap(x));
      h[o] = Math.max(h[o], top);
    }
  }
  return h;
}

function woodHeight(): Height {
  const h = new Float32Array(N * N);
  const big = cloud(5, 64);
  const small = cloud(6, 8);
  for (let y = 0; y < N; y += 1)
    for (let x = 0; x < N; x += 1) {
      const o = y * N + x;
      // Grain runs along x: long soft lines, and fine pores.
      const line = Math.sin(((y + big[o] * 26) / N) * Math.PI * 2 * 15);
      const pore = small[y * N + Math.floor(wrap(x * 0.12))];
      h[o] = 0.55 + line * 0.2 + (pore - 0.5) * 0.45;
    }
  return h;
}

/** Stocking stitch: rows of little vees. */
function knitHeight(): Height {
  const h = new Float32Array(N * N);
  const rows = 16;
  const size = N / rows;
  for (let y = 0; y < N; y += 1)
    for (let x = 0; x < N; x += 1) {
      const u = (x % size) / size - 0.5;
      const lean = Math.abs(u) * 1.15;
      const v = ((y / size + lean) % 1) - 0.5;
      const side = Math.abs(Math.abs(u) - 0.25) * 4;
      h[y * N + x] =
        Math.max(0, 1 - side * side * 0.9) *
          Math.max(0, 1 - Math.pow(Math.abs(v) * 2, 3)) *
          0.9 +
        0.08;
    }
  const hair = feltHeight();
  return h.map((v, i) => v * 0.86 + hair[i] * 0.14);
}

function weaveHeight(): Height {
  const h = new Float32Array(N * N);
  const n = 32;
  const size = N / n;
  for (let y = 0; y < N; y += 1)
    for (let x = 0; x < N; x += 1) {
      const isOver = (Math.floor(x / size) + Math.floor(y / size)) % 2 === 0;
      const u = ((x % size) / size - 0.5) * 2;
      const v = ((y % size) / size - 0.5) * 2;
      h[y * N + x] = isOver
        ? (1 - v * v) * (0.7 + 0.3 * (1 - u * u))
        : (1 - u * u) * (0.7 + 0.3 * (1 - v * v));
    }
  return h;
}

function paperHeight(): Height {
  const a = cloud(21, 2);
  const b = cloud(22, 8);
  const c = cloud(23, 32);
  return a.map(
    (v, i) => 0.5 + (v - 0.5) * 0.35 + (b[i] - 0.5) * 0.25 + (c[i] - 0.5) * 0.3
  );
}

function smoothHeight(): Height {
  const a = cloud(31, 16);
  const b = cloud(32, 64);
  return a.map((v, i) => 0.5 + (v - 0.5) * 0.12 + (b[i] - 0.5) * 0.3);
}

export function detailTexture(): DataArrayTexture {
  const layers: [Height, number][] = [
    [feltHeight(), 1.5],
    [woodHeight(), 1],
    [knitHeight(), 2.6],
    [weaveHeight(), 1.6],
    [paperHeight(), 1.1],
    [smoothHeight(), 0.5],
  ];
  const data = new Uint8Array(N * N * 4 * layers.length);
  layers.forEach(([h, slope], l) => {
    for (let y = 0; y < N; y += 1)
      for (let x = 0; x < N; x += 1) {
        const at = (i: number, j: number) => h[wrap(y + j) * N + wrap(x + i)];
        const o = (l * N * N + y * N + x) * 4;
        data[o] = Math.max(
          0,
          Math.min(255, 128 - (at(1, 0) - at(-1, 0)) * slope * 90)
        );
        data[o + 1] = Math.max(
          0,
          Math.min(255, 128 - (at(0, 1) - at(0, -1)) * slope * 90)
        );
        data[o + 2] = Math.max(0, Math.min(255, at(0, 0) * 255));
        data[o + 3] = 255;
      }
  });
  const t = new DataArrayTexture(data, N, N, layers.length);
  t.format = RGBAFormat;
  t.type = UnsignedByteType;
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
