// Hand-made marks on a canvas: brush, spray, splat, chalk and stencil.
// Everything here is fluorescent paint on flat black.
export const dice = (seed) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
const TAU = Math.PI * 2;

/** A dry brush pulled from a to b: bristles that run out of paint. */
export function brush(x, rnd, a, b, w, { dry = 0.5, alpha = 1 } = {}) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const len = Math.hypot(dx, dy);
  x.save();
  x.translate(a[0], a[1]);
  x.rotate(Math.atan2(dy, dx));
  const n = Math.ceil(w / 1.6);
  const bow = (rnd() - 0.5) * len * 0.05;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1 || 1);
    const y = (t - 0.5) * w;
    const edge = 1 - Math.abs(t - 0.5) * 2;
    let p = -rnd() * w * 0.18 * (1.4 - edge);
    const end = len + (rnd() - 0.6) * w * 0.5;
    while (p < end) {
      const far = p / len;
      const run = len * (0.06 + rnd() * 0.5 * (1.15 - far * dry));
      const isGap = rnd() < dry * (0.12 + far * 0.62) * (1.25 - edge * 0.5);
      if (!isGap) {
        x.globalAlpha = alpha * (0.55 + rnd() * 0.45);
        x.lineWidth = 1.2 + rnd() * 2;
        x.beginPath();
        x.moveTo(p, y + bow * Math.sin((p / len) * Math.PI));
        const q = Math.min(end, p + run);
        x.lineTo(q, y + bow * Math.sin((q / len) * Math.PI));
        x.stroke();
      }
      p += run * (isGap ? 0.4 : 1);
    }
  }
  x.restore();
}

/** Paint dust from a can: dense in the middle, specks outside. */
export function spray(x, rnd, at, r, { n = r * 26, size = 1.5 } = {}) {
  for (let i = 0; i < n; i++) {
    const g = (rnd() + rnd() + rnd() - 1.5) / 1.5;
    const a = rnd() * TAU;
    const d = Math.abs(g) * r * 1.5;
    x.globalAlpha = 0.25 + rnd() * 0.75;
    const s = size * (0.4 + rnd() * rnd() * 2.2);
    x.beginPath();
    x.arc(at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d, s, 0, TAU);
    x.fill();
  }
  x.globalAlpha = 1;
}

/** A can pulled along points, with the odd drip. */
export function tag(x, rnd, pts, r, { drips = 0.3, length = 120 } = {}) {
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(1, Math.ceil(d / (r * 0.35)));
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      spray(x, rnd, p, r, { n: r * 3.2, size: r * 0.055 });
      if (rnd() < drips * 0.12)
        drip(x, rnd, p, length * (0.4 + rnd()), r * 0.13);
    }
  }
}

export function drip(x, rnd, at, len, w) {
  x.globalAlpha = 0.9;
  x.lineWidth = w;
  x.lineCap = "round";
  x.beginPath();
  x.moveTo(at[0], at[1]);
  x.lineTo(at[0] + (rnd() - 0.5) * w, at[1] + len);
  x.stroke();
  x.beginPath();
  x.arc(at[0], at[1] + len, w * 0.95, 0, TAU);
  x.fill();
  x.globalAlpha = 1;
}

/**
 * Paint thrown from a bucket: a heavy, lobed blob, arms that thin out the
 * way it was going (`dir`), the drops they flung, and runs down from it.
 */
export function throwPaint(
  x,
  rnd,
  at,
  r,
  { dir = 0, reach = 1, drips = 1 } = {}
) {
  x.globalAlpha = 1;
  const lobes = [2, 3, 5, 7].map((k) => [k, rnd() * TAU, (0.3 + rnd()) / k]);
  const edge = (a) => {
    let d = 0.78;
    for (const [k, o, g] of lobes) d += Math.sin(a * k + o) * g * 0.3;
    return r * d * (1 + 0.22 * Math.cos(a - dir));
  };
  x.beginPath();
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * TAU;
    const d = edge(a) * (0.97 + rnd() * 0.06);
    x.lineTo(at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d);
  }
  x.fill();
  const dot = (px, py, s, a, long = 1) => {
    x.save();
    x.translate(px, py);
    x.rotate(a);
    x.beginPath();
    x.ellipse(0, 0, s * long, s, 0, 0, TAU);
    x.fill();
    x.restore();
  };
  // Arms, mostly forward: wide at the blob, a bead at the end.
  const arms = 13 + Math.floor(rnd() * 5);
  for (let i = 0; i < arms; i++) {
    const a = dir + (rnd() + rnd() - 1) * (i < arms * 0.7 ? 1.1 : 3.1);
    const on = Math.max(0.15, 0.5 + 0.5 * Math.cos(a - dir));
    const from = edge(a) * 0.8;
    const to = r * (1.05 + rnd() * rnd() * 2.1 * on * reach);
    const w = r * (0.05 + rnd() * 0.1);
    const [cx, cy] = [Math.cos(a), Math.sin(a)];
    const p = (d, o) => [at[0] + cx * d - cy * o, at[1] + cy * d + cx * o];
    const bend = (rnd() - 0.5) * r * 0.16;
    const half = (from + to) / 2;
    x.beginPath();
    x.moveTo(...p(from, w * 1.5));
    x.quadraticCurveTo(...p(half, w * 0.3 + bend), ...p(to, w * 0.2 + bend));
    x.lineTo(...p(to, -w * 0.2 + bend));
    x.quadraticCurveTo(...p(half, -w * 0.3 + bend), ...p(from, -w * 1.5));
    x.fill();
    dot(...p(to, bend), w * (0.4 + rnd() * 0.5), a, 1.7);
    for (let d = to + r * 0.12, s = w * 0.45; rnd() < 0.72 && s > 0.8;) {
      dot(...p(d, bend + (rnd() - 0.5) * w), s, a, 1 + rnd() * 1.6);
      d += r * (0.1 + rnd() * 0.3);
      s *= 0.6 + rnd() * 0.3;
    }
  }
  // Fine drops over everything near it.
  for (let i = 0; i < 70; i++) {
    const a = rnd() < 0.65 ? dir + (rnd() + rnd() - 1) * 1.2 : rnd() * TAU;
    const d = r * (0.9 + rnd() * rnd() * 3.2 * reach);
    dot(
      at[0] + Math.cos(a) * d,
      at[1] + Math.sin(a) * d,
      r * (0.008 + rnd() * rnd() * rnd() * 0.07),
      a,
      1 + rnd() * rnd() * 2.4
    );
  }
  for (let i = 0; i < 5 * drips; i++) {
    const a = Math.PI * (0.18 + rnd() * 0.64);
    const d = edge(a) * 0.8;
    drip(
      x,
      rnd,
      [at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d],
      r * (0.35 + rnd() * rnd() * 1.7),
      r * (0.035 + rnd() * 0.045)
    );
  }
}

/** A stick of chalk on a rough wall: grains, not ink. */
export function chalk(x, rnd, a, b, w, { alpha = 0.8, passes = 2 } = {}) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const len = Math.hypot(dx, dy);
  const n = len * w * 0.34 * passes;
  const [ux, uy] = [dx / len, dy / len];
  const bow = (rnd() - 0.5) * Math.min(10, len * 0.02);
  for (let i = 0; i < n; i++) {
    const t = rnd();
    const g = (rnd() - 0.5) * (0.75 + rnd() * 0.5);
    const off = g * w + bow * Math.sin(t * Math.PI);
    x.globalAlpha = alpha * (0.2 + rnd() * 0.8);
    const s = 0.7 + rnd() * 1.3;
    x.fillRect(
      a[0] + dx * t - uy * off - s / 2,
      a[1] + dy * t + ux * off - s / 2,
      s * 1.5,
      s
    );
  }
  x.globalAlpha = 1;
}
export function chalkArc(x, rnd, at, r, from, to, w, o) {
  const n = Math.max(6, Math.ceil((Math.abs(to - from) * r) / 60));
  for (let i = 0; i < n; i++) {
    const p = (k) => {
      const a = from + ((to - from) * k) / n;
      return [at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r];
    };
    chalk(x, rnd, p(i), p(i + 1.03), w, o);
  }
}

/** Chalk rubbed with a palm: a soft smear pulled one way. */
export function smear(x, rnd, at, w, h, ang, alpha = 0.1) {
  x.save();
  x.translate(at[0], at[1]);
  x.rotate(ang);
  for (let i = 0; i < h * 1.2; i++) {
    const y = (rnd() + rnd() - 1) * h * 0.5;
    const l = w * (0.25 + rnd() * 0.75);
    const p = (rnd() - 0.5) * (w - l);
    const g = x.createLinearGradient(p - l / 2, 0, p + l / 2, 0);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.2 + rnd() * 0.3, x.fillStyle);
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.save();
    x.globalAlpha = alpha * rnd();
    x.fillStyle = g;
    x.fillRect(p - l / 2, y, l, 1 + rnd() * 3);
    x.restore();
  }
  x.restore();
}

/** A hand pressed on the wall, then dragged down. */
export function hand(x, rnd, at, s, ang = 0, drag = 0) {
  x.save();
  x.translate(at[0], at[1]);
  x.rotate(ang);
  const pad = (px, py, rx, ry, a) => {
    const n = rx * ry * 0.9;
    x.save();
    x.translate(px, py);
    x.rotate(a);
    for (let i = 0; i < n; i++) {
      const t = rnd() * TAU;
      const d = Math.sqrt(rnd());
      x.globalAlpha = (0.2 + rnd() * 0.8) * (1 - d * 0.35);
      const k = 0.8 + rnd() * 1.5;
      x.fillRect(Math.cos(t) * d * rx, Math.sin(t) * d * ry, k, k);
    }
    x.restore();
  };
  pad(0, 0, s * 0.42, s * 0.46, 0);
  [-0.36, -0.12, 0.12, 0.35].forEach((f, i) => {
    const l = [0.78, 0.95, 0.9, 0.7][i] * s;
    pad(f * s * 1.02, -s * 0.5 - l * 0.42, s * 0.1, l * 0.42, f * 0.45);
  });
  pad(s * 0.56, -s * 0.05, s * 0.11, s * 0.34, 0.85);
  x.restore();
  if (drag) smear(x, rnd, [at[0], at[1] + drag * 0.55], drag, s, TAU / 4, 0.28);
}

/** The factions' emblems, 16 x 16. */
export const EMBLEM = {
  brass: [
    "M2.5 2.2h2.4v1.9h2V2.2h2.2v1.9h2V2.2h2.4v5.9c0 3.3-2.4 5.2-5.5 6.4-3.1-1.2-5.5-3.1-5.5-6.4z",
    "M5 10.1 8 7.5l3 2.6",
  ],
  rattlers: ["M9.7 1.4 3.3 9.2h4.1L6.3 14.6l6.4-7.8H8.6z"],
  quiet: [
    "M1.4 8C3.4 5 5.6 3.6 8 3.6S12.6 5 14.6 8c-2 3-4.2 4.4-6.6 4.4S3.4 11 1.4 8z",
    "M5 8h6",
  ],
  overwatch: [
    "M8 1.4 14 3.7v4.7c0 3.3-2.6 5.2-6 6.3-3.4-1.1-6-3-6-6.3V3.7z",
    "M8 9.6v2",
    "M6.3 8.1a2.4 2.4 0 0 1 3.4 0",
    "M4.7 6.2a4.7 4.7 0 0 1 6.6 0",
  ],
};

/** Eats grain out of what is drawn, as a rough wall does. */
export function wearOff(x, rnd, w, h, amount) {
  x.save();
  x.globalCompositeOperation = "destination-out";
  x.fillStyle = "#000";
  for (let i = 0; i < w * h * 0.0011 * amount * 10; i++) {
    x.globalAlpha = rnd() * 0.9;
    const s = 0.8 + rnd() * rnd() * 4;
    x.fillRect(rnd() * w, rnd() * h, s * (1 + rnd()), s);
  }
  x.restore();
}

/** An emblem cut in card and sprayed through, worn by the wall. */
export function stencil(
  faction,
  col,
  size,
  { weight = 1.5, wear = 1, seed = 3, isFilled = false } = {}
) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const x = c.getContext("2d");
  const rnd = dice(seed);
  x.save();
  x.scale(size / 16, size / 16);
  x.strokeStyle = x.fillStyle = col;
  x.lineWidth = weight;
  x.lineJoin = "miter";
  EMBLEM[faction].forEach((d, i) => {
    const p = new Path2D(d);
    if (isFilled && i === 0 && faction === "rattlers") x.fill(p);
    x.stroke(p);
  });
  x.restore();
  // The bridges that hold a stencil together.
  x.globalCompositeOperation = "destination-out";
  x.fillRect(size * 0.487, 0, size * 0.026, size * 0.36);
  x.fillRect(size * 0.487, size * 0.74, size * 0.026, size * 0.26);
  x.globalCompositeOperation = "source-over";
  wearOff(x, rnd, size, size, wear);
  return c;
}
