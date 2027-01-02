// The museum's own surfaces, made from scans in WORK/dl/t: a checked marble
// floor, walls of big pale blocks, and the night behind the glass roof.
//   ROOM_WORK=... node art.mjs
import path from "node:path";
import { createRequire } from "node:module";

const sharp = createRequire(import.meta.url)("sharp");
const WORK = process.env.ROOM_WORK;
if (!WORK) throw new Error("Set ROOM_WORK to a folder outside the repo");
const OUT = path.join(WORK, "tex");

let seed = 7;
const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const mix = (a, b, t) => a + (b - a) * t;
const soft = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const raw = async (file, size) =>
  sharp(path.join(WORK, "dl/t", file))
    .resize(size, size)
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer();
const save = (data, w, h, name) =>
  sharp(Buffer.from(data.buffer), { raw: { width: w, height: h, channels: 3 } })
    .png()
    .toFile(path.join(OUT, name));

/** Steps in a wrapped height picture, as a bump. */
function bumps(tall, n, deep) {
  const out = new Uint8Array(n * n * 3);
  const at = (x, y) => tall[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * deep;
      const dy = (at(x, y + 1) - at(x, y - 1)) * deep;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * n + x) * 3;
      out[i] = 127.5 - (dx / l) * 127.5;
      out[i + 1] = 127.5 + (dy / l) * 127.5;
      out[i + 2] = 127.5 + 127.5 / l;
    }
  return out;
}

/** Soft noise, so many cells across, that wraps. */
const field = (cells) => {
  const g = Array.from({ length: cells * cells }, dice);
  return (u, v) => {
    const [x, y] = [u * cells, v * cells];
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [a, b] = [soft(0, 1, x - i), soft(0, 1, y - j)];
    const at = (p, q) =>
      g[
        (((q % cells) + cells) % cells) * cells +
          (((p % cells) + cells) % cells)
      ];
    return mix(
      mix(at(i, j), at(i + 1, j), a),
      mix(at(i, j + 1), at(i + 1, j + 1), a),
      b
    );
  };
};

/** Marble a metre and a half wide: cloudy, with veins that wander. */
function marble(n) {
  const [a, b, c, d, e] = [3, 5, 9, 17, 40].map(field);
  const out = new Float32Array(n * n * 2);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const [u, v] = [x / n, y / n];
      const [wu, wv] = [
        u + (b(u, v) - 0.5) * 0.22 + (d(u, v) - 0.5) * 0.05,
        v + (b(v, u) - 0.5) * 0.22 + (d(v, u) - 0.5) * 0.05,
      ];
      const line = (f, wide) =>
        Math.max(0, 1 - Math.abs(f(wu, wv) - 0.5) / wide);
      const where = soft(0.35, 0.75, a(u, v));
      out[(y * n + x) * 2] = Math.min(
        1,
        line(a, 0.022) ** 2 * (0.4 + where) + line(c, 0.03) ** 2 * where * 0.6
      );
      out[(y * n + x) * 2 + 1] =
        a(wu, wv) * 0.5 + b(wu, wv) * 0.3 + e(u, v) * 0.2;
    }
  return out;
}

async function floor() {
  const N = 2048;
  const TILES = 4;
  const S = N / TILES;
  const big = marble(1024);
  const color = new Uint8Array(N * N * 3);
  const orm = new Uint8Array(N * N * 3);
  for (let j = 0; j < TILES; j++)
    for (let i = 0; i < TILES; i++) {
      const isDark = (i + j) % 2 === 1;
      const [ox, oy] = [Math.floor(dice() * 1024), Math.floor(dice() * 1024)];
      const turn = Math.floor(dice() * 4);
      const tone = 0.93 + dice() * 0.12;
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          const [u, v] =
            turn === 0
              ? [x, y]
              : turn === 1
                ? [y, S - x]
                : turn === 2
                  ? [S - x, S - y]
                  : [S - y, x];
          const q = (((v + oy) & 1023) * 1024 + ((u + ox) & 1023)) * 2;
          const [vein, cloud] = [big[q], big[q + 1]];
          const edge = Math.min(x, y, S - 1 - x, S - 1 - y);
          const line = 1 - soft(1, 3.5, edge);
          const k = ((j * S + y) * N + i * S + x) * 3;
          // Old, worn and never bright: warm grey, and a dark green. Whatever
          // stands on it has to be seen.
          const pale = [112, 106, 95].map(
            (c) => c * tone * (0.78 + cloud * 0.34) * (1 - vein * 0.2)
          );
          const deep = [45, 58, 50].map(
            (c, n) => c * tone * (0.7 + cloud * 0.5) + vein * [20, 24, 20][n]
          );
          for (let c = 0; c < 3; c++)
            color[k + c] = Math.min(
              255,
              mix(isDark ? deep[c] : pale[c], 46 - c * 4, line)
            );
          orm[k] = 255;
          orm[k + 1] = mix((isDark ? 40 : 52) + cloud * 44, 190, line);
        }
    }
  await save(color, N, N, "floor_color.png");
  await save(orm, N, N, "floor_orm.png");
}

async function blocks() {
  const N = 1024;
  const ROWS = 6;
  const scan = await raw("beige_wall_001/diff.jpg", N).catch(() => null);
  const grain = marble(N);
  const bump = await raw("white_sandstone_blocks_02/rough.jpg", N);
  const color = new Uint8Array(N * N * 3);
  const tall = new Float32Array(N * N);
  const tones = Array.from({ length: ROWS * 3 }, () => [
    0.86 + dice() * 0.22,
    dice(),
  ]);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const row = Math.floor((y / N) * ROWS);
      const fy = (y / N) * ROWS - row;
      const ux = (x / N) * 3 + (row % 2) * 0.5;
      const col = Math.floor(ux) % 3;
      const fx = ux - Math.floor(ux);
      const edge = Math.min(Math.min(fx, 1 - fx) * 2, Math.min(fy, 1 - fy));
      const joint = 1 - soft(0.006, 0.026, edge);
      const [tone, warm] = tones[row * 3 + col];
      const i = y * N + x;
      const g = grain[i * 2 + 1];
      const p = bump[i * 3] / 255;
      const s = scan ? scan[i * 3] / 255 : 0.8;
      const l =
        tone * (0.72 + g * 0.2 + p * 0.12 + s * 0.06) * (1 - joint * 0.34);
      const base = [160, 142 + warm * 4, 114 + warm * 12];
      for (let c = 0; c < 3; c++) color[i * 3 + c] = Math.min(255, base[c] * l);
      tall[i] = (1 - joint) * 1 + p * 0.25 + g * 0.12;
    }
  await save(color, N, N, "blocks_color.png");
  await save(bumps(tall, N, 1.6), N, N, "blocks_normal.png");
}

async function sky() {
  const [W, H] = [1024, 512];
  const out = new Uint8Array(W * H * 3);
  const sizes = [3, 6, 12, 24, 48].map(field);
  const MOON = [0.33, 0.36];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const [u, v] = [x / W, y / H];
      const cloud = sizes.reduce((s, f, i) => s + f(u, v) / 2 ** (i + 1), 0);
      const c = soft(0.4, 0.62, cloud);
      const d = Math.hypot((u - MOON[0]) * 2, v - MOON[1]);
      const disc = 1 - soft(0.052, 0.058, d);
      const halo = Math.exp(-d * 5.5);
      const seas = 0.86 + 0.14 * sizes[3](u * 2 + 0.3, v * 2);
      const night = [13 + 20 * v, 30 + 22 * v, 66 + 30 * v];
      const lit = [64, 92, 138];
      const star = dice() > 0.9991 && c < 0.25 ? 90 + dice() * 130 : 0;
      const k = (y * W + x) * 3;
      for (let n = 0; n < 3; n++) {
        let p = mix(night[n], lit[n] * (0.35 + halo * 2), c * 0.75);
        p += halo * [70, 92, 120][n] + star;
        out[k + n] = Math.min(255, mix(p, [255, 250, 236][n] * seas, disc));
      }
    }
  await save(out, W, H, "sky_color.png");
}

await floor();
await blocks();
await sky();
{
  // Grey marble for plinths, by itself.
  const n = 1024;
  const m = marble(n);
  const out = new Uint8Array(n * n * 3);
  for (let i = 0; i < n * n; i++)
    for (let c = 0; c < 3; c++)
      out[i * 3 + c] =
        [136, 131, 122][c] *
        (0.84 + m[i * 2 + 1] * 0.22) *
        (1 - m[i * 2] * 0.28);
  await save(out, n, n, "marble_color.png");
}
