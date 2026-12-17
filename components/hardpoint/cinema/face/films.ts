import { seeded } from "../fx";
import type { FaceWay } from "./ways";

/**
 * The films themselves: `a` goes over to `b`, both already drawn to size,
 * in seconds. Plain 2D canvas, so any device can play them.
 */

export interface FaceSet {
  g: CanvasRenderingContext2D;
  w: number;
  h: number;
  /** What was on, and what is on when it is over. */
  a: HTMLCanvasElement;
  b: HTMLCanvasElement;
}

interface FaceFilm {
  /** Over, in seconds. */
  end: number;
  /** The last frame stays on: the glass doesn't mend. */
  isKept?: boolean;
  /** Coming on from black, it starts here. */
  fromBlack?: number;
  draw: (t: number) => void;
}

type Make = (set: FaceSet) => FaceFilm;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (t: number, from: number, to: number) => {
  const n = clamp((t - from) / (to - from));
  return n * n * (3 - 2 * n);
};
/** The same number every time for the same place. */
const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

const sheet = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const g = c.getContext("2d");
  if (!g) throw new Error("No canvas");
  return { c, g };
};

/** A picture through coloured glass. */
function tinted(of: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const { c, g } = sheet(of.width, of.height);
  g.drawImage(of, 0, 0);
  g.globalCompositeOperation = "multiply";
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

const black = ({ g, w, h }: FaceSet, alpha = 1) => {
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = alpha;
  g.fillStyle = "#000";
  g.fillRect(0, 0, w, h);
  g.globalAlpha = 1;
};
const white = ({ g, w, h }: FaceSet, alpha: number, color = "#fff") => {
  if (alpha <= 0) return;
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = clamp(alpha);
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  g.globalAlpha = 1;
};
const lines = ({ g, w, h }: FaceSet, alpha: number) => {
  if (alpha <= 0) return;
  g.globalAlpha = alpha;
  g.fillStyle = "#000";
  const gap = Math.max(3, h / 190);
  for (let y = 0; y < h; y += gap * 2) g.fillRect(0, y, w, gap);
  g.globalAlpha = 1;
};

/** Torn into strips, the colours pulled apart. */
const glitch: Make = (set) => {
  const { g, w, h, a, b } = set;
  const red = [tinted(a, "#ff2040"), tinted(b, "#ff2040")];
  const blue = [tinted(a, "#00dfff"), tinted(b, "#00dfff")];
  const ROWS = 22;
  return {
    end: 1.05,
    draw(t) {
      black(set);
      const beat = Math.floor(t * 22);
      const hard = t < 0.5 ? 0.4 + t : (1 - ease(t, 0.5, 1)) * 0.9;
      const isLate = t > 0.46;
      g.globalCompositeOperation = "lighter";
      for (let i = 0; i < ROWS; i++) {
        const roll = hash(beat * 31 + i);
        const isOther = hash(beat * 7 + i * 3) < 0.28 * hard;
        const n = isLate !== isOther ? 1 : 0;
        const off =
          roll > 0.62 ? (hash(beat + i * 17) - 0.5) * w * 0.5 * hard : 0;
        const split = w * 0.018 * hard * (1 + roll * 2);
        const y = (i / ROWS) * h;
        const tall = h / ROWS + 1;
        g.drawImage(red[n], 0, y, w, tall, off - split, y, w, tall);
        g.drawImage(blue[n], 0, y, w, tall, off + split, y, w, tall);
      }
      g.globalCompositeOperation = "source-over";
      if (hash(beat * 5) < 0.4 * hard) {
        g.fillStyle = "#fff";
        g.globalAlpha = 0.7;
        g.fillRect(0, hash(beat) * h, w, h * 0.012);
        g.globalAlpha = 1;
      }
      lines(set, 0.28 * hard);
      if (t > 0.85) {
        g.globalAlpha = ease(t, 0.85, 1.05);
        g.drawImage(b, 0, 0);
        g.globalAlpha = 1;
      }
    },
  };
};

/** An old set that has lost its hold: round it rolls, and somebody hits it. */
const roll: Make = (set) => {
  const { g, w, h, a, b } = set;
  const STOPS = 1.25;
  const ROUNDS = 4;
  return {
    end: 1.5,
    fromBlack: 0.5,
    draw(t) {
      black(set);
      const n = clamp(t / STOPS);
      const at = ROUNDS * (n < 1 ? n * n * (2.2 - 1.2 * n) : 1);
      const which = Math.floor(at);
      const gap = h * 0.07;
      const off = (at - which) * (h + gap);
      const lean = Math.sin(t * 34) * w * 0.02 * (1 - n);
      const strips = 18;
      for (const [k, y0] of [
        [which, off],
        [which + 1, off - h - gap],
      ] as const) {
        const from = k >= 2 ? b : a;
        for (let i = 0; i < strips; i++) {
          const y = (i / strips) * h;
          const bend = lean * Math.sin((y0 + y) / (h * 0.16)) * 2;
          const tall = h / strips + 1;
          g.drawImage(from, 0, y, w, tall, bend, y0 + y, w, tall);
        }
      }
      // It settles with a thump.
      const hit = t > STOPS ? Math.exp(-(t - STOPS) * 18) : 0;
      white(set, hit * 0.35);
      lines(set, 0.3 * (1 - ease(t, 1.1, 1.5)));
    },
  };
};

/** Switched off: a line, a dot, nothing. And on again, worse. */
const tube: Make = (set) => {
  const { g, w, h, a, b } = set;
  const flat = (of: HTMLCanvasElement, wide: number, tall: number) => {
    const [ww, hh] = [w * wide, Math.max(2, h * tall)];
    g.drawImage(of, (w - ww) / 2, h * 0.42 - hh * 0.42, ww, hh);
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = clamp(1 - tall * 1.2);
    g.fillStyle = "#fff";
    const glow = Math.max(2, hh * 0.9);
    g.fillRect((w - ww) / 2, h * 0.42 - glow / 2, ww, glow);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
  };
  return {
    end: 1.5,
    fromBlack: 0.6,
    draw(t) {
      black(set);
      if (t < 0.2) flat(a, 1, (1 - ease(t, 0, 0.2)) ** 2 + 0.003);
      else if (t < 0.4) flat(a, 1 - ease(t, 0.2, 0.38) * 0.985, 0.003);
      else if (t < 0.78) {
        const dot = g.createRadialGradient(
          w / 2,
          h * 0.42,
          0,
          w / 2,
          h * 0.42,
          w * 0.05
        );
        dot.addColorStop(0, "#fff");
        dot.addColorStop(1, "rgba(255,255,255,0)");
        g.globalAlpha = 1 - ease(t, 0.42, 0.72);
        g.fillStyle = dot;
        g.fillRect(0, 0, w, h);
        g.globalAlpha = 1;
      } else {
        flat(b, ease(t, 0.78, 0.86), 0.003 + 0.997 * ease(t, 0.86, 1));
        const dim =
          t < 1 ? 0 : hash(Math.floor(t * 26)) * (1 - ease(t, 1, 1.45));
        black(set, dim * 0.7);
        lines(set, 0.35 * (1 - ease(t, 1.1, 1.5)));
      }
    },
  };
};

interface Point {
  x: number;
  y: number;
}

/** Something hits the glass from their side. It stays broken. */
const crack: Make = (set) => {
  const { g, w, h, a, b } = set;
  const HIT = 0.14;
  const dice = seeded(1931);
  const mid = { x: w * 0.63, y: h * 0.3 };
  const SPOKES = 13;
  const far = Math.hypot(w, h);
  const rings = [0, far * 0.09, far * 0.21, far * 0.42, far * 1.2];
  const at: Point[][] = rings.map((r, i) =>
    Array.from({ length: SPOKES }, (_, k) => {
      const turn = ((k + (dice() - 0.5) * 0.55) / SPOKES) * Math.PI * 2;
      const out = i === 0 ? 0 : r * (0.78 + dice() * 0.44);
      return {
        x: mid.x + Math.cos(turn) * out,
        y: mid.y + Math.sin(turn) * out,
      };
    })
  );
  const shards = rings.slice(1).flatMap((_, i) =>
    Array.from({ length: SPOKES }, (_, k) => {
      const n = (k + 1) % SPOKES;
      const points = [at[i][k], at[i + 1][k], at[i + 1][n], at[i][n]];
      const cx = points.reduce((s, p) => s + p.x, 0) / 4;
      const cy = points.reduce((s, p) => s + p.y, 0) / 4;
      return {
        points,
        cx,
        cy,
        x: (dice() - 0.5) * w * 0.045,
        y: (dice() - 0.5) * w * 0.045,
        turn: (dice() - 0.5) * 0.07,
        light: dice(),
        // A few fall out.
        falls:
          (i < 2 || cy < h * 0.2) && dice() < 0.26 ? 0.2 + dice() * 0.45 : 0,
      };
    })
  );
  return {
    end: 1.25,
    isKept: true,
    draw(t) {
      black(set);
      if (t < HIT) return void g.drawImage(a, 0, 0);
      const since = t - HIT;
      const jolt = Math.exp(-since * 9) * w * 0.02;
      const [sx, sy] = [Math.sin(t * 90) * jolt, Math.cos(t * 77) * jolt];
      const open = 0.45 + 0.55 * ease(since, 0, 0.12);
      const from = since < 0.1 ? a : b;
      for (const k of shards) {
        const falling = k.falls && since > k.falls ? since - k.falls : 0;
        const drop = falling * falling * h * 2.6;
        if (drop > h * 1.3) continue;
        g.save();
        g.translate(sx + k.cx + k.x * open, sy + k.cy + k.y * open + drop);
        g.rotate(k.turn * open + falling * (k.light - 0.5) * 5);
        g.translate(-k.cx, -k.cy);
        g.beginPath();
        k.points.forEach((p, i) =>
          i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)
        );
        g.closePath();
        g.save();
        g.clip();
        g.drawImage(from, k.x * -1.6, k.y * -1.6);
        g.globalAlpha = k.light * 0.13;
        g.fillStyle = "#fff";
        g.fillRect(0, 0, w, h);
        g.restore();
        g.strokeStyle = `rgba(255,255,255,${0.28 + k.light * 0.5})`;
        g.lineWidth = Math.max(1, w * 0.0026);
        g.stroke();
        g.restore();
      }
      white(set, Math.exp(-since * 14) * 0.9);
    },
  };
};

/** Nothing but snow, and then them in it. */
const snow: Make = (set) => {
  const { g, w, h, a, b } = set;
  const dice = seeded(88);
  const tiles = Array.from({ length: 4 }, () => {
    const tile = sheet(160, 200);
    const dots = tile.g.createImageData(160, 200);
    for (let i = 0; i < dots.data.length; i += 4) {
      const v = dice() ** 1.7 * 255;
      dots.data[i] = dots.data[i + 1] = dots.data[i + 2] = v;
      dots.data[i + 3] = 255;
    }
    tile.g.putImageData(dots, 0, 0);
    return tile.c;
  });
  return {
    end: 1.5,
    draw(t) {
      const beat = Math.floor(t * 24);
      const thick = t < 0.45 ? ease(t, 0, 0.35) : 1 - ease(t, 0.6, 1.5);
      const from = t < 0.45 ? a : b;
      black(set);
      const rows = 30;
      for (let i = 0; i < rows; i++) {
        const y = (i / rows) * h;
        const off = (hash(beat * 3 + i) - 0.5) * w * 0.12 * thick;
        g.drawImage(from, 0, y, w, h / rows + 1, off, y, w, h / rows + 1);
      }
      g.imageSmoothingEnabled = false;
      g.globalAlpha = clamp(thick * 1.1) ** 0.7;
      g.drawImage(tiles[beat % 4], 0, 0, w, h);
      g.imageSmoothingEnabled = true;
      // The bar that always rolls through it.
      g.globalAlpha = 0.3 * thick;
      g.fillStyle = "#fff";
      g.fillRect(0, ((t * 1.3) % 1.2) * h - h * 0.1, w, h * 0.09);
      g.globalAlpha = 1;
    },
  };
};

/** Their power goes. What comes on is the red one. */
const lights: Make = (set) => {
  const { g, a, b } = set;
  const alarm = tinted(b, "#ff2414");
  const on = (t: number) =>
    t < 0.08 || (t > 0.16 && t < 0.2) || (t > 0.29 && t < 0.38);
  return {
    end: 2,
    draw(t) {
      black(set);
      if (t < 0.5) {
        if (on(t)) g.drawImage(a, 0, 0);
        return;
      }
      const beat = 0.5 + 0.5 * Math.cos((t - 0.72) * Math.PI * 3.6);
      g.globalAlpha = ease(t, 0.5, 0.62) * (0.3 + 0.7 * beat);
      g.drawImage(alarm, 0, 0);
      g.globalAlpha = ease(t, 1.45, 2);
      g.drawImage(b, 0, 0);
      g.globalAlpha = 1;
    },
  };
};

/** The film has caught in the projector. */
const burn: Make = (set) => {
  const { g, w, h, a, b } = set;
  const [cols, rows] = [96, 120];
  const mask = sheet(cols, rows);
  const fire = sheet(cols, rows);
  const hole = mask.g.createImageData(cols, rows);
  const edge = fire.g.createImageData(cols, rows);
  const film = sheet(w, h);
  const noise = (x: number, y: number) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [x - i, y - j].map((f) => f * f * (3 - 2 * f));
    const at = (p: number, q: number) => hash(p * 12.9 + q * 78.2 + 3);
    return (
      (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
      (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
    );
  };
  const starts = [
    { x: 0.62, y: 0.34, t: 0 },
    { x: 0.2, y: 0.62, t: 0.22 },
    { x: 0.35, y: 0.05, t: 0.36 },
  ];
  const rough = new Float32Array(cols * rows);
  const near = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      rough[i] = noise(x / 11, y / 11) * 0.22 + noise(x / 4, y / 4) * 0.08;
      // Further from a later start counts as further.
      near[i] = Math.min(
        ...starts.map(
          (s) => Math.hypot((x / cols - s.x) * 0.8, y / rows - s.y) + s.t
        )
      );
    }
  return {
    end: 1.7,
    draw(t) {
      const out = ease(t, -0.35, 1.6) * 1.55 - 0.1;
      for (let i = 0; i < rough.length; i++) {
        const left = near[i] + rough[i] - out;
        const n = i * 4;
        hole.data[n + 3] = left > 0 ? 255 : 0;
        // Charred just ahead of it, and white-hot where it is.
        const hot = clamp(1 - Math.abs(left) / 0.035);
        const char = left > 0 ? clamp(1 - left / 0.13) : 0;
        edge.data[n] = 255 * Math.min(1, hot * 1.6);
        edge.data[n + 1] = 235 * hot ** 1.4;
        edge.data[n + 2] = 130 * hot ** 4;
        edge.data[n + 3] = 255 * Math.max(hot, char * 0.85);
      }
      mask.g.putImageData(hole, 0, 0);
      fire.g.putImageData(edge, 0, 0);
      film.g.globalCompositeOperation = "copy";
      const shiver = Math.sin(t * 60) * h * 0.003 * (1 - ease(t, 1, 1.5));
      film.g.drawImage(a, 0, shiver);
      film.g.globalCompositeOperation = "destination-in";
      film.g.drawImage(mask.c, 0, 0, w, h);
      g.globalCompositeOperation = "copy";
      g.drawImage(b, 0, 0);
      g.globalCompositeOperation = "source-over";
      black(set, 0.75 * (1 - ease(t, 0.7, 1.6)));
      g.drawImage(film.c, 0, 0);
      g.drawImage(fire.c, 0, 0, w, h);
    },
  };
};

/** The cockpit goes up, and they come out of the smoke. */
const blast: Make = (set) => {
  const { g, w, h, a, b } = set;
  const HIT = 0.12;
  const dice = seeded(404);
  const puffs = Array.from({ length: 64 }, (_, i) => ({
    x: dice(),
    y: dice(),
    r: 0.16 + dice() ** 2 * 0.42,
    at: HIT + dice() * 0.22,
    ttl: 0.5 + dice() * 0.95,
    rise: 0.1 + dice() * 0.3,
    isFire: i % 2 === 0,
  })).sort((p, q) => Number(p.isFire) - Number(q.isFire));
  const bits = Array.from({ length: 46 }, () => ({
    x: dice() * w,
    v: -0.1 - dice() * 0.45,
    sway: dice() * 6,
    at: HIT + dice() * 0.5,
    y: (0.5 + dice() * 0.6) * h,
  }));
  return {
    end: 1.75,
    draw(t) {
      black(set);
      const since = Math.max(0, t - HIT);
      const jolt = t < HIT ? 0 : Math.exp(-since * 4) * w * 0.035;
      g.drawImage(
        t < HIT + 0.12 ? a : b,
        Math.sin(t * 83) * jolt,
        Math.cos(t * 71) * jolt
      );
      if (t < HIT) return;
      for (const k of puffs) {
        const n = (t - k.at) / k.ttl;
        if (n <= 0 || n >= 1) continue;
        const r = k.r * w * (0.5 + n * 1.2);
        const [x, y] = [k.x * w, (k.y - k.rise * n) * h];
        const puff = g.createRadialGradient(x, y, 0, x, y, r);
        const [inner, outer] = k.isFire
          ? n < 0.3
            ? ["255,176,64", "236,84,14"]
            : ["214,62,12", "84,14,10"]
          : ["34,28,40", "14,11,18"];
        puff.addColorStop(0, `rgba(${inner},1)`);
        puff.addColorStop(0.5, `rgba(${outer},.62)`);
        puff.addColorStop(1, `rgba(${outer},0)`);
        g.globalAlpha = Math.min(1, n * 10) * (1 - n) ** (k.isFire ? 1.4 : 0.8);
        g.fillStyle = puff;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      g.fillStyle = "#ffb13d";
      for (const k of bits) {
        const n = t - k.at;
        if (n < 0) continue;
        g.globalAlpha = clamp(1.15 - n) * (0.5 + 0.5 * Math.sin(t * 20 + k.x));
        const s = Math.max(2, w * 0.007);
        g.fillRect(
          k.x + Math.sin(n * 5 + k.sway) * w * 0.03,
          k.y + k.v * n * h,
          s,
          s
        );
      }
      g.globalAlpha = 1;
      white(set, Math.exp(-since * 11), "#fff1cf");
    },
  };
};

/** The picture comes off in lumps. */
const blocks: Make = (set) => {
  const { g, w, h, a, b } = set;
  const dice = seeded(5150);
  const [cols, rows] = [8, 10];
  const [bw, bh] = [w / cols, h / rows];
  const tiles = Array.from({ length: cols * rows }, (_, i) => {
    const x = i % cols;
    const y = Math.floor(i / cols);
    return {
      x: x * bw,
      y: y * bh,
      // From the bottom up, in no real order.
      at: 0.08 + (1 - y / rows) * 0.5 + dice() * 0.3,
      vx: (dice() - 0.5) * w * 0.5,
      spin: (dice() - 0.5) * 7,
    };
  });
  return {
    end: 1.55,
    draw(t) {
      black(set);
      g.globalAlpha = ease(t, 0.15, 1.2);
      g.drawImage(b, 0, 0);
      g.globalAlpha = 1;
      for (const k of tiles) {
        const n = Math.max(0, t - k.at);
        const y = k.y + n * n * h * 2.8;
        if (y > h) continue;
        // It shakes loose first.
        const loose =
          t > k.at - 0.12 && n === 0 ? Math.sin(t * 90) * w * 0.006 : 0;
        g.save();
        g.translate(k.x + bw / 2 + k.vx * n + loose, y + bh / 2);
        g.rotate(k.spin * n);
        g.drawImage(a, k.x, k.y, bw, bh, -bw / 2, -bh / 2, bw + 0.6, bh + 0.6);
        if (n > 0) {
          g.strokeStyle = "rgba(255,255,255,.35)";
          g.lineWidth = Math.max(1, w * 0.003);
          g.strokeRect(-bw / 2, -bh / 2, bw, bh);
        }
        g.restore();
      }
    },
  };
};

const FILMS: Readonly<Record<FaceWay, Make>> = {
  glitch,
  roll,
  tube,
  crack,
  snow,
  lights,
  burn,
  blast,
  blocks,
};

export const makeFace = (way: FaceWay, set: FaceSet): FaceFilm =>
  FILMS[way](set);
