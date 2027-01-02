// Draws what no free scan offers: Gran's rug (knot by knot), the willow
// wallpaper, and cloth book spines. Everything is seeded, so it comes out the
// same every time. Writes PNGs to WORK/tex.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const sharp = createRequire(import.meta.url)("sharp");
const WORK = process.env.ROOM_WORK;
if (!WORK) throw new Error("Set ROOM_WORK to a folder outside the repo");
const OUT = path.join(WORK, "tex");
fs.mkdirSync(OUT, { recursive: true });
const only = process.argv[2];

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j;
  const u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g);
  return mix(
    mix(hash(i, j), hash(i + 1, j), u),
    mix(hash(i, j + 1), hash(i + 1, j + 1), u),
    v
  );
}
const fbm = (x, y) =>
  noise(x, y) * 0.5 +
  noise(x * 2.1, y * 2.1) * 0.28 +
  noise(x * 4.3, y * 4.3) * 0.22;

/** A village rug: a stepped medallion on madder red, a navy border. */
async function rug() {
  const W = 360,
    H = 520; // knots
  const P = {
    madder: [118, 30, 24],
    deep: [88, 20, 19],
    navy: [24, 31, 52],
    ivory: [196, 176, 138],
    gold: [168, 118, 52],
    teal: [46, 84, 82],
    rose: [164, 84, 66],
    sky: [84, 112, 124],
    brown: [62, 38, 26],
  };
  const g = Array.from({ length: H }, () => new Array(W).fill("madder"));
  const cx = W / 2,
    cy = H / 2;
  const put = (x, y, c) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = c;
  };
  // Four-fold: drawn in one quarter and mirrored.
  const quad = (x, y, c) => {
    put(cx + x, cy + y, c);
    put(cx - 1 - x, cy + y, c);
    put(cx + x, cy - 1 - y, c);
    put(cx - 1 - x, cy - 1 - y, c);
  };
  const flower = (fx, fy, r, a, b, c, out = quad) => {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const d = Math.hypot(x, y),
          th = Math.atan2(y, x);
        const pet = r * (0.72 + 0.28 * Math.cos(th * 8));
        if (d < pet) {
          const col =
            d > pet - 1.3 ? "brown" : d > r * 0.55 ? a : d > r * 0.25 ? b : c;
          out(fx + x, fy + y, col);
        }
      }
  };
  const leaf = (fx, fy, len, wid, ang, a, b, out = quad) => {
    for (let t = 0; t <= 1; t += 0.5 / len)
      for (let s = -1; s <= 1; s += 0.6 / wid) {
        const w = wid * Math.sin(Math.PI * Math.pow(t, 0.8));
        const bend = Math.sin(t * 2.4) * len * 0.16;
        const lx = t * len,
          ly = s * w + bend;
        const x = fx + Math.cos(ang) * lx - Math.sin(ang) * ly,
          y = fy + Math.sin(ang) * lx + Math.cos(ang) * ly;
        out(x, y, Math.abs(s) > 0.72 ? "brown" : Math.abs(s) < 0.2 ? b : a);
      }
  };
  const B = 62; // border width
  const fw = W / 2 - B,
    fh = H / 2 - B;
  // Field: a lattice of small flowers and herati leaves.
  for (let j = 0; j * 34 < fh + 20; j++)
    for (let i = 0; i * 34 < fw + 20; i++) {
      const ox = i * 34 + (j % 2 ? 17 : 0),
        oy = j * 34;
      const sets = [
        ["rose", "ivory", "navy"],
        ["sky", "ivory", "madder"],
        ["gold", "navy", "ivory"],
      ];
      const s = sets[(i + j * 2) % 3];
      flower(ox, oy, 7, ...s);
      for (const q of [0.6, 2.5, 3.8, 5.6])
        leaf(
          ox + Math.cos(q) * 9,
          oy + Math.sin(q) * 9,
          10,
          2.6,
          q + 0.5,
          q < 3 ? "teal" : "navy",
          "gold"
        );
    }
  // Corner spandrels, stepped.
  for (let y = 0; y < fh; y++)
    for (let x = 0; x < fw; x++) {
      const sx = Math.floor(x / 5) * 5,
        sy = Math.floor(y / 5) * 5;
      const d = sx / fw + sy / fh + 0.05 * Math.sin((sx - sy) * 0.11);
      if (d > 1.42) quad(x, y, "navy");
      if (d > 1.42 && d < 1.462) quad(x, y, "ivory");
      if (d >= 1.462 && d < 1.49) quad(x, y, "gold");
    }
  for (const [x, y, r] of [
    [fw - 17, fh - 17, 11],
    [fw - 50, fh - 13, 7],
    [fw - 12, fh - 52, 7],
    [fw - 15, fh - 86, 6],
    [fw - 84, fh - 11, 5],
  ])
    flower(x, y, r, "rose", "ivory", "gold");
  // Medallion.
  for (let y = 0; y < fh; y++)
    for (let x = 0; x < fw; x++) {
      const sx = Math.floor(x / 4) * 4,
        sy = Math.floor(y / 4) * 4;
      const th = Math.atan2(sy / 1.45, sx);
      const d =
        Math.hypot(sx, sy / 1.45) * (1 + 0.085 * Math.cos(th * 8)) +
        (sx + sy) * 0.08;
      if (d < 104) quad(x, y, "ivory");
      if (d < 100) quad(x, y, "navy");
      if (d < 74) quad(x, y, "gold");
      if (d < 71) quad(x, y, "deep");
      if (d < 44) quad(x, y, "ivory");
      if (d < 41) quad(x, y, "teal");
      if (d < 20) quad(x, y, "gold");
      if (d < 17) quad(x, y, "madder");
    }
  for (let k = 0; k <= 6; k++) {
    const a = (k / 6) * (Math.PI / 2);
    flower(
      Math.cos(a) * 79,
      Math.sin(a) * 79 * 1.42,
      k % 2 ? 6 : 8,
      k % 2 ? "ivory" : "rose",
      k % 2 ? "madder" : "ivory",
      "gold"
    );
    flower(
      Math.cos(a) * 52,
      Math.sin(a) * 52 * 1.42,
      5,
      k % 2 ? "sky" : "gold",
      "ivory",
      "navy"
    );
    leaf(
      Math.cos(a + 0.13) * 76,
      Math.sin(a + 0.13) * 76 * 1.42,
      13,
      3,
      a + 1.9,
      "teal",
      "gold"
    );
    flower(
      Math.cos(a) * 29,
      Math.sin(a) * 29 * 1.42,
      4,
      "rose",
      "ivory",
      "navy"
    );
  }
  flower(0, 0, 13, "ivory", "rose", "navy");
  // Pendants.
  for (let y = 130; y < 168; y++)
    for (let x = 0; x < 20; x++) {
      const w =
        y < 142 ? (y - 130) * 1.3 : 16 - Math.pow((y - 142) / 26, 2) * 16;
      if (x < w) quad(x, y, x > w - 2.5 ? "ivory" : "navy");
    }
  flower(0, 148, 8, "rose", "ivory", "gold");
  // Borders, by distance to the edge.
  const nearest = (x, y) => Math.min(x, y, W - 1 - x, H - 1 - y);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const d = nearest(x, y);
      if (d >= B) continue;
      const along = d === x || d === W - 1 - x ? y : x;
      let c;
      if (d < 5) c = "brown";
      else if (d < 7) c = "gold";
      else if (d < 16) {
        const z = (along + (d - 7)) % 12;
        c = z < 5 ? "ivory" : z < 6 ? "brown" : "madder";
      } else if (d < 18) c = "brown";
      else if (d < 46) c = "navy";
      else if (d < 48) c = "ivory";
      else if (d < 57) {
        const z = Math.abs(((along + 4) % 16) - 8) + Math.abs(d - 52) * 1.4;
        c = z < 4 ? "madder" : z < 6 ? "ivory" : "teal";
      } else if (d < 59) c = "gold";
      else c = "brown";
      g[y][x] = c;
    }
  // The main border's vine and rosettes.
  const ring = (n, along, fixed, horizontal) => {
    for (let k = 0; k < n; k++) {
      const t = along[0] + ((k + 0.5) / n) * (along[1] - along[0]);
      const f = fixed;
      const at = horizontal ? [t, f] : [f, t];
      const o = (x, y, c) => put(x, y, c);
      const s = [
        ["rose", "ivory", "madder"],
        ["gold", "ivory", "teal"],
        ["ivory", "madder", "gold"],
      ][k % 3];
      flower(at[0], at[1], 11, ...s, o);
      const st = ((along[1] - along[0]) / n) * 0.5;
      const h = horizontal ? [t + st, f] : [f, t + st];
      if (k < n - 1) flower(h[0], h[1], 5, "sky", "ivory", "navy", o);
      for (const sgn of [-1, 1]) {
        const a = horizontal ? 0 : Math.PI / 2;
        leaf(
          at[0] + Math.cos(a) * 11 * sgn,
          at[1] + Math.sin(a) * 11 * sgn,
          12,
          3,
          a + (sgn > 0 ? 0.55 : Math.PI + 0.55),
          "teal",
          "gold",
          o
        );
        leaf(
          at[0] + Math.cos(a) * 11 * sgn,
          at[1] + Math.sin(a) * 11 * sgn,
          11,
          2.6,
          a + (sgn > 0 ? -0.6 : Math.PI - 0.6),
          "madder",
          "rose",
          o
        );
      }
    }
  };
  ring(9, [40, W - 40], 32, true);
  ring(9, [40, W - 40], H - 33, true);
  ring(13, [44, H - 44], 32, false);
  ring(13, [44, H - 44], W - 33, false);
  for (const [x, y] of [
    [32, 32],
    [W - 33, 32],
    [32, H - 33],
    [W - 33, H - 33],
  ])
    flower(x, y, 12, "gold", "madder", "ivory", put);

  // Knots to pixels: wool varies row by row and knot by knot, and feet wear it.
  const S = 4;
  const tw = W * S,
    th = H * S;
  const buf = Buffer.alloc(tw * th * 3);
  for (let y = 0; y < th; y++)
    for (let x = 0; x < tw; x++) {
      const wob = noise(x * 0.05, y * 0.05) * 1.6 - 0.8;
      const kx = clamp(Math.floor((x + wob) / S), 0, W - 1),
        ky = clamp(Math.floor((y + wob) / S), 0, H - 1);
      const c = P[g[ky][kx]];
      const row = 0.9 + 0.2 * noise(3, ky * 0.13) + 0.05 * (hash(ky, 9) - 0.5);
      const knot = 0.86 + 0.28 * hash(kx, ky);
      const fx = (x % S) / S - 0.4,
        fy = (y % S) / S - 0.4;
      const bump = 1.06 - 0.34 * (fx * fx + fy * fy) * 2;
      const wear = clamp(
        fbm(x * 0.006 + 4, y * 0.006) * 2.2 - 1.05 + 0.1 * hash(kx, ky + 7)
      );
      const m = row * knot * bump;
      const grey = (c[0] + c[1] + c[2]) / 3;
      for (let k = 0; k < 3; k++) {
        let v = c[k] * m;
        v = mix(v, mix(grey, [128, 104, 78][k], 0.55) * bump, wear * 0.42);
        buf[(y * tw + x) * 3 + k] = clamp(v, 0, 255);
      }
    }
  await sharp(buf, { raw: { width: tw, height: th, channels: 3 } })
    .resize(1024, 1480)
    .png()
    .toFile(path.join(OUT, "rug_color.png"));
}

/** Willow boughs on deep green, after the old hand-blocked papers. */
async function wallpaper() {
  const S = 1024;
  const r = rng(7);
  const greens = ["#7d8a5c", "#8b9868", "#6a7a58", "#98a070", "#748468"];
  const parts = [];
  const wrap = (s) => {
    for (const dx of [-S, 0, S])
      for (const dy of [-S, 0, S])
        parts.push(`<g transform="translate(${dx} ${dy})">${s}</g>`);
  };
  const leaf = (x, y, a, l, w, c) => {
    const b = l * 0.12;
    const d = `M0 0 C ${l * 0.25} ${-w}, ${l * 0.7} ${-w * 0.9 + b}, ${l} ${b} C ${l * 0.66} ${w * 0.75 + b}, ${l * 0.22} ${w}, 0 0 Z`;
    const veins = [0.2, 0.34, 0.48, 0.62, 0.76]
      .map(
        (t) =>
          `<path d="M${t * l} ${t * b} l ${l * 0.11} ${-w * 0.5} M${t * l} ${t * b} l ${l * 0.11} ${w * 0.46}" stroke="#2a3328" stroke-width="1" opacity=".45"/>`
      )
      .join("");
    return `<g transform="translate(${x} ${y}) rotate(${(a * 180) / Math.PI})"><path d="${d}" fill="${c}" stroke="#20281f" stroke-width="2"/><path d="M0 0 Q ${l * 0.5} ${-b * 0.4} ${l * 0.97} ${b}" stroke="#a9aa78" stroke-width="2" fill="none" opacity=".75"/>${veins}</g>`;
  };
  // Three boughs, each climbing one full tile so the top meets the bottom.
  const boughs = [
    [140, 70, 0.0],
    [490, 62, 2.1],
    [835, 74, 4.0],
  ];
  for (const layer of [0, 1])
    for (const [bx, amp, ph] of boughs) {
      const x0 = bx + (layer ? 0 : 170);
      const fx = (t) =>
        x0 +
        Math.sin(t * Math.PI * 2 + ph + layer * 1.7) * amp +
        Math.sin(t * Math.PI * 4 + ph) * 18;
      const pts = [];
      for (let i = 0; i <= 80; i++) pts.push([fx(i / 80), S - (i / 80) * S]);
      let s = `<path d="M${pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join(" L")}" fill="none" stroke="${layer ? "#77704a" : "#3b4636"}" stroke-width="${layer ? 7 : 5}"/>`;
      const n = 19;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const x = fx(t),
          y = S - t * S;
        const up = Math.atan2(-S / 80, fx(t + 1 / 80) - fx(t));
        const side = i % 2 ? 1 : -1;
        const a = up + side * (0.62 + r() * 0.35);
        const l = 118 + r() * 46;
        s += leaf(
          x,
          y,
          a,
          l,
          15 + r() * 6,
          layer ? greens[Math.floor(r() * greens.length)] : "#4a5a4c"
        );
        if (layer && i % 5 === 2) {
          // A sprig of small blossom.
          for (let k = 0; k < 3; k++) {
            const q = up - side * (0.5 + k * 0.42),
              d = 44 + k * 13;
            const px = x + Math.cos(q) * d,
              py = y + Math.sin(q) * d;
            s += `<path d="M${x} ${y} L${px} ${py}" stroke="#77704a" stroke-width="3"/>`;
            let f = "";
            for (let m = 0; m < 5; m++) {
              const z = (m / 5) * Math.PI * 2 + k;
              f += `<ellipse cx="${Math.cos(z) * 9}" cy="${Math.sin(z) * 9}" rx="9" ry="6.4" transform="rotate(${(z * 180) / Math.PI} ${Math.cos(z) * 9} ${Math.sin(z) * 9})" fill="${k === 1 ? "#cdb592" : "#b98f70"}" stroke="#4b2f26" stroke-width="1.3"/>`;
            }
            s += `<g transform="translate(${px} ${py})">${f}<circle r="4" fill="#d8b25c"/></g>`;
          }
        }
      }
      wrap(s);
    }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><rect width="100%" height="100%" fill="#33423a"/>${parts.join("")}</svg>`;
  const raw = await sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer();
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 3;
      // Block printing: ink a little uneven, paper a little aged.
      const n =
        0.9 +
        0.14 *
          Math.sin((x / S) * 6.283 * 2) *
          Math.sin((y / S) * 6.283 * 3) *
          0.3 +
        0.2 * (hash(x, y) - 0.5) * 0.5;
      for (let k = 0; k < 3; k++)
        raw[i + k] = clamp(raw[i + k] * n * [1, 0.98, 0.9][k], 0, 255);
    }
  await sharp(raw, { raw: { width: S, height: S, channels: 3 } })
    .png()
    .toFile(path.join(OUT, "wallpaper_color.png"));
}

/** Fifteen cloth bindings side by side, then a strip of page edges. */
async function books() {
  const S = 1024,
    N = 16,
    w = S / N;
  const r = rng(21);
  const cloth = [
    "#5a1f1a",
    "#22382f",
    "#1d2940",
    "#6b4a22",
    "#3d2416",
    "#7a2f22",
    "#2d3f3c",
    "#8a6b3a",
    "#472033",
    "#34411f",
    "#9a7f55",
    "#251b19",
    "#14343b",
    "#6e1f2a",
    "#4b3a26",
    "#2b2f4a",
  ];
  let s = "";
  for (let i = 0; i < N; i++) {
    const x = i * w;
    const gold = i % 4 === 3 ? "#d9c9a0" : "#c49a4a";
    s += `<rect x="${x}" width="${w}" height="${S}" fill="${cloth[i]}"/>`;
    const style = i % 5;
    const band = (y, h, c = gold, o = 0.9) =>
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" opacity="${o}"/>`;
    if (style === 0)
      for (const y of [60, 74, 330, 344, 900, 914]) s += band(y, 5);
    if (style === 1)
      for (let k = 0; k < 5; k++)
        s +=
          band(90 + k * 190, 20, "#000", 0.3) +
          band(86 + k * 190, 4) +
          band(112 + k * 190, 4);
    if (style === 2)
      s +=
        band(180, 190, "#1a1210", 0.85) +
        band(176, 5) +
        band(370, 5) +
        band(940, 8);
    if (style === 3) s += band(40, 10) + band(960, 10);
    if (style === 4)
      s += band(150, 4) + band(300, 4) + band(700, 4) + band(850, 4);
    // Lettering too small to read: strokes across the spine, as it stands.
    const ty = style === 2 ? 200 : 180 + r() * 60,
      len = 120 + r() * 60;
    for (let col = 0; col < 2; col++)
      for (let y = 0; y < len; y += 11)
        if (r() > 0.18)
          s += `<rect x="${x + 16 + col * 18}" y="${ty + y}" width="${9 + r() * 3}" height="${5 + r() * 4}" fill="${gold}" opacity=".85"/>`;
    if (i % 3 === 0)
      s += `<path d="M${x + w / 2} ${560} l 12 22 l -12 22 l -12 -22 Z" fill="none" stroke="${gold}" stroke-width="3"/>`;
  }
  s += `<rect x="${15 * w}" width="${w}" height="${S}" fill="#b9a47c"/>`;
  for (let k = 0; k < w; k += 2)
    s += `<rect x="${15 * w + k}" width="1" height="${S}" fill="#6f5b3c" opacity="${0.2 + r() * 0.6}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}">${s}</svg>`;
  const raw = await sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer();
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 3;
      if (x >= 15 * w) continue;
      const e = Math.min(y, S - y) / S;
      const weave = 0.9 + 0.1 * ((x + y) % 3 === 0 ? 0 : 1);
      const rub =
        clamp(0.35 - e * 9 + fbm(x * 0.05, y * 0.01) * 0.3) * 0.7 +
        clamp(fbm(x * 0.03, y * 0.012 + 9) * 2 - 1.15) * 0.5;
      for (let k = 0; k < 3; k++)
        raw[i + k] = clamp(
          mix(
            raw[i + k] * weave * (0.88 + 0.24 * hash(x, y)),
            [150, 124, 92][k],
            rub * 0.5
          ),
          0,
          255
        );
    }
  await sharp(raw, { raw: { width: S, height: S, channels: 3 } })
    .png()
    .toFile(path.join(OUT, "books_color.png"));
}

/** What is through the window: a moonlit garden, out of focus. */
async function garden() {
  const W = 512,
    H = 512;
  const r = rng(5);
  const moon = [188, 196];
  let t = "";
  const tree = (x, b, h, o) => {
    let p = "";
    const grow = (x0, y0, a, l, w) => {
      if (w < 0.8) return;
      const x1 = x0 + Math.cos(a) * l,
        y1 = y0 + Math.sin(a) * l;
      p += `<path d="M${x0} ${y0} L${x1} ${y1}" stroke-width="${w}"/>`;
      for (let k = 0; k < 3; k++)
        grow(x1, y1, a + (r() - 0.5) * 1.5, l * (0.62 + r() * 0.2), w * 0.62);
    };
    grow(x, b, -Math.PI / 2 + (r() - 0.5) * 0.2, h, h * 0.13);
    t += `<g stroke="#0a1220" stroke-linecap="round" opacity="${o}">${p}</g>`;
  };
  tree(90, 400, 90, 0.75);
  tree(330, 392, 74, 0.6);
  tree(452, 420, 118, 0.9);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="#16284f"/><stop offset=".6" stop-color="#3b5a8c"/><stop offset=".76" stop-color="#6f8fb8"/></linearGradient><radialGradient id="m"><stop offset="0" stop-color="#cfe0ff"/><stop offset=".12" stop-color="#9dbbee" stop-opacity=".7"/><stop offset="1" stop-color="#5b80c0" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><circle cx="${moon[0]}" cy="${moon[1]}" r="120" fill="url(#m)"/><circle cx="${moon[0]}" cy="${moon[1]}" r="10" fill="#fff"/><path d="M0 392 Q 130 360 260 388 T 512 376 V512 H0Z" fill="#4a6690"/><path d="M0 430 Q 180 396 330 424 T 512 416 V512 H0Z" fill="#7c98c2"/>${t}</svg>`;
  await sharp(Buffer.from(svg), { density: 144 })
    .resize(1024, 1024)
    .removeAlpha()
    .blur(1.5)
    .png()
    .toFile(path.join(OUT, "garden_color.png"));
}

/**
 * Gran's crocheted blanket, eight squares by seven, with a strip of plain wools
 * below it for the balls in her basket. Colour, and bumps from the same stitches.
 */
async function granny() {
  const S = 1024,
    C = 128;
  const r = rng(21);
  const wool = [
    "#b3322a",
    "#d98a2b",
    "#e0b95a",
    "#3f7f78",
    "#6c8f4e",
    "#b5607a",
    "#4b6a9a",
    "#8d4a72",
  ];
  const cream = "#d9c9a4",
    dark = "#2a2430";
  let c = "",
    h = "";
  // One stitch: a fat strand with its own light side.
  const strand = (x0, y0, x1, y1, w, col) => {
    c += `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="#000" stroke-opacity=".35" stroke-width="${w + 1.6}"/><path d="M${x0} ${y0}L${x1} ${y1}" stroke="${col}" stroke-width="${w}"/>`;
    h += `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="#777" stroke-width="${w + 1}"/><path d="M${x0} ${y0}L${x1} ${y1}" stroke="#fff" stroke-width="${w * 0.45}"/>`;
  };
  for (let gy = 0; gy < 7; gy++)
    for (let gx = 0; gx < 8; gx++) {
      const cx = gx * C + C / 2,
        cy = gy * C + C / 2;
      const a = Math.floor(r() * 8),
        b = (a + 1 + Math.floor(r() * 6)) % 8,
        d = (b + 1 + Math.floor(r() * 6)) % 8;
      const cols = [wool[a], wool[b], wool[d], cream, dark];
      for (let n = 0; n < 5; n++) {
        const r0 = 3 + n * 12,
          r1 = r0 + 12.5;
        const k = n + 1;
        for (let s = 0; s < 4; s++)
          for (let i = 0; i < k; i++)
            for (let t = -1; t <= 1; t++) {
              const u = (i + 0.5 + t * 0.27) / k - 0.5;
              const j = (r() - 0.5) * 1.6;
              const p = (q, v) => {
                const X = v * 2 * q,
                  Y = -q;
                const e = (s * Math.PI) / 2;
                return [
                  cx + X * Math.cos(e) - Y * Math.sin(e) + j * 0.5,
                  cy + X * Math.sin(e) + Y * Math.cos(e) + j * 0.5,
                ];
              };
              const [x0, y0] = p(r0, u * 0.86),
                [x1, y1] = p(r1, u);
              strand(x0, y0, x1, y1, n ? 3.6 : 4.4, cols[n]);
            }
      }
    }
  for (let i = 0; i < 8; i++)
    for (let k = -30; k < 34; k++) {
      const x = i * C + k * 7;
      const clip = `clip-path="url(#k${i})"`;
      const y = 7 * C;
      c += `<g ${clip}><path d="M${x} ${y}l70 ${C}" stroke="#000" stroke-opacity=".4" stroke-width="7"/><path d="M${x} ${y}l70 ${C}" stroke="${wool[i]}" stroke-width="5.4"/></g>`;
      h += `<g ${clip}><path d="M${x} ${y}l70 ${C}" stroke="#777" stroke-width="6"/><path d="M${x} ${y}l70 ${C}" stroke="#fff" stroke-width="2.4"/></g>`;
    }
  const defs = [...Array(8)]
    .map(
      (_, i) =>
        `<clipPath id="k${i}"><rect x="${i * C}" y="${7 * C}" width="${C}" height="${C}"/></clipPath>`
    )
    .join("");
  const svg = (s, bg) =>
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><defs>${defs}</defs><rect width="100%" height="100%" fill="${bg}"/><g fill="none" stroke-linecap="round">${s}</g></svg>`
    );
  const raw = await sharp(svg(c, "#1c1712")).removeAlpha().raw().toBuffer();
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++)
      for (let k = 0; k < 3; k++) {
        const i = (y * S + x) * 3 + k;
        raw[i] = clamp(
          raw[i] * (0.78 + 0.3 * hash(x, y) + 0.1 * fbm(x * 0.02, y * 0.02)),
          0,
          255
        );
      }
  await sharp(raw, { raw: { width: S, height: S, channels: 3 } })
    .png()
    .toFile(path.join(OUT, "granny_color.png"));
  const bump = await sharp(svg(h, "#000"))
    .removeAlpha()
    .greyscale()
    .blur(1.1)
    .raw()
    .toBuffer();
  const out = Buffer.alloc(S * S * 3);
  const at = (x, y) => bump[((y + S) % S) * S + ((x + S) % S)] / 255;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * 1.7,
        dy = (at(x, y + 1) - at(x, y - 1)) * 1.7;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * S + x) * 3;
      out[i] = (dx / l) * 127 + 128;
      out[i + 1] = (dy / l) * 127 + 128;
      out[i + 2] = (1 / l) * 127 + 128;
    }
  await sharp(out, { raw: { width: S, height: S, channels: 3 } })
    .png()
    .toFile(path.join(OUT, "granny_normal.png"));
}

const jobs = { rug, wallpaper, books, garden, granny };
for (const [k, f] of Object.entries(jobs)) if (!only || only === k) await f();
