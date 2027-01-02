import type { Mark, Why } from "./types";

/**
 * What Gran's photo says about you, from the dots of it. Three questions: how
 * much of you shows, how much that stands out from what is round it, and
 * whether you look as if you live there. Never a word that says a child did
 * badly: see NAMES.
 */

export const NAMES: Readonly<Record<Mark["name"], string>> = {
  1: "Hello there!",
  2: "Peekaboo!",
  3: "Hmm. Maybe...",
  4: "Sneaky!",
  5: "Where did you go?",
};

/** One look at you, small: the picture, and whose dot each one is. */
export interface Shot {
  w: number;
  h: number;
  /** As it is on the screen, four numbers a dot. */
  picture: Uint8Array;
  /** Which thing each dot is, in the first of four: 0 none, 255 you. */
  whose: Uint8Array;
  /** And you again with nothing in the way: how many dots you would be. */
  whole: number;
  /** Radians you are across, from there. Near is easier to see. */
  wide: number;
}

export const YOU = 255;

const linear = Float32Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
});
const root = (t: number) =>
  t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;

/** The dots as the eye has them: how light, how red, how yellow. */
export function labOf(dots: Uint8Array): Float32Array {
  const n = dots.length / 4;
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) {
    const r = linear[dots[i * 4]];
    const g = linear[dots[i * 4 + 1]];
    const b = linear[dots[i * 4 + 2]];
    const x = root((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505);
    const y = root(0.2126 * r + 0.7152 * g + 0.0722 * b);
    const z = root((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
    out[i * 3] = 116 * y - 16;
    out[i * 3 + 1] = 500 * (x - y);
    out[i * 3 + 2] = 200 * (y - z);
  }
  return out;
}

/** Colour counts for more than light and dark: lamps throw shadows. */
const LIGHT = 0.8;
const apart = (lab: Float32Array, i: number, j: number): number =>
  Math.hypot(
    (lab[i * 3] - lab[j * 3]) * LIGHT,
    lab[i * 3 + 1] - lab[j * 3 + 1],
    lab[i * 3 + 2] - lab[j * 3 + 2]
  );

/** How wide the ring of picture round it is, in dots. */
const RING = 9;
/** Of the ring, so many dots to compare with. */
const SAMPLES = 64;
/** And all over the picture, one so often. */
const ABOUT = 5;
/** So many of its own dots are asked. */
const ASKED = 110;

export interface Stands {
  /** How many dots of it there are. */
  n: number;
  /** How unlike what is round it, in Lab. */
  raw: number;
  /** Where its edge is hardest: dots, worst first. */
  edge: number[];
}

/** How much one thing in the picture stands out from what is round it. */
export function standsOut(
  shot: Shot,
  lab: Float32Array,
  id: number
): Stands | null {
  const { w, h, whose } = shot;
  let [x0, x1, y0, y1, n] = [w, -1, h, -1, 0];
  for (let i = 0; i < w * h; i += 1) {
    if (whose[i * 4] !== id) continue;
    const x = i % w;
    const y = (i / w) | 0;
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
    n += 1;
  }
  if (n < 24) return null;
  // The edge, and for each dot of it what is just over the other side.
  const inner: number[] = [];
  const hard: [number, number][] = [];
  const ring: number[] = [];
  const isIt = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && whose[(y * w + x) * 4] === id;
  for (let y = Math.max(0, y0 - RING); y <= Math.min(h - 1, y1 + RING); y += 1)
    for (
      let x = Math.max(0, x0 - RING);
      x <= Math.min(w - 1, x1 + RING);
      x += 1
    ) {
      const i = y * w + x;
      if (!isIt(x, y)) {
        ring.push(i);
        continue;
      }
      inner.push(i);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (isIt(x + dx, y + dy)) continue;
        // Two dots out and one in: past where the two run together.
        const ox = x + dx * 2;
        const oy = y + dy * 2;
        const ix = x - dx;
        const iy = y - dy;
        if (ox < 0 || oy < 0 || ox >= w || oy >= h || isIt(ox, oy)) continue;
        const from = isIt(ix, iy) ? iy * w + ix : i;
        hard.push([i, apart(lab, from, oy * w + ox)]);
      }
    }
  if (ring.length < 20 || hard.length < 8) return null;
  // Is there anything of that colour round about? A bright thing among bright
  // things is no surprise, nor is one of two the same.
  const close: number[] = [];
  const step = Math.max(1, Math.floor(ring.length / SAMPLES));
  for (let i = (step / 2) | 0; i < ring.length; i += step) close.push(ring[i]);
  // Somewhere in a room there is every colour: only what stands about in it
  // counts, for that is what you could be taken for.
  const about: number[] = [...close];
  for (let row = 0; row * ABOUT < h; row += 1)
    for (let x = (row % 2) * (ABOUT >> 1); x < w; x += ABOUT) {
      const i = row * ABOUT * w + x;
      if (whose[i * 4] !== id && whose[i * 4] !== 0) about.push(i);
    }
  const gapTo = (i: number, of: readonly number[], nth: number) => {
    // The nearest few of them: one dot alone may be chance.
    const best = new Array<number>(nth).fill(Infinity);
    for (const j of of) {
      const d = apart(lab, i, j);
      let k = nth - 1;
      if (d >= best[k]) continue;
      while (k > 0 && best[k - 1] > d) {
        best[k] = best[k - 1];
        k -= 1;
      }
      best[k] = d;
    }
    return best[nth - 1];
  };
  const every = Math.max(1, Math.floor(inner.length / ASKED));
  let near = 0;
  let far = 0;
  let asked = 0;
  for (let i = 0; i < inner.length; i += every) {
    near += gapTo(inner[i], close, 6);
    far += gapTo(inner[i], about, 4);
    asked += 1;
  }
  far /= asked;
  const surprise = (near / asked) * 0.45 + far * 0.55;
  const edge =
    hard.reduce((sum, [, d]) => sum + Math.min(d, 60), 0) / hard.length;
  // Beside another just like it, even a hard edge is nothing to look at.
  const alike = 0.42 + 0.58 * ramp(far, 3, 16);
  hard.sort((a, b) => b[1] - a[1]);
  return {
    n,
    raw: (surprise * 0.72 + edge * 0.28) * alike,
    edge: hard.map(([i]) => i),
  };
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ramp = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** In Lab: nobody would see it, and nobody could miss it. */
const QUIET = 5;
const LOUD = 24;
/** Hidden altogether is clever. In plain sight and missed is the best. */
const MOST_HIDDEN = 79;
const PLAIN_SIGHT = 0.3;
/** What each is worth of being noticed. */
const BY_LOOK = 0.5;
const BY_PLACE = 0.78;
/** How odd a thing is where it stands: in a photo, and to whoever seeks. */
export const oddOf = (loud: number, fit: number): number =>
  clamp(loud * BY_LOOK + (1 - fit) * BY_PLACE);
/** How good it is, in all: seen so much, so loud, and so much at home. */
export function totalOf(
  seen: number,
  loud: number,
  fit: number,
  isPlain: boolean
): number {
  const noticed = Math.pow(seen, 0.45) * (0.1 + 0.9 * oddOf(loud, fit));
  const total = clamp(1 - noticed) * 100;
  return Math.round(isPlain ? total : Math.min(total, MOST_HIDDEN));
}
/** The biggest few of what is round you are asked how loud they are. */
const MOST_OTHERS = 6;

export interface Read {
  mark: Mark;
  /** Which shot shows you best, and where your edge is hardest in it. */
  best: number;
  edge: number[];
}

/** All the shots together, and whether you look as if you live there. */
export function markOf(
  shots: readonly Shot[],
  fit: { all: number; why: Why }
): Read {
  let most = 0;
  let sum = 0;
  let out = 0;
  let weight = 0;
  let best = 0;
  let edge: number[] = [];
  let top = -1;
  shots.forEach((shot, k) => {
    const lab = labOf(shot.picture);
    const me = standsOut(shot, lab, YOU);
    const seen = me ? clamp(me.n / Math.max(1, shot.whole)) : 0;
    most = Math.max(most, seen);
    sum += seen;
    if (!me) return;
    // The same for what really lives there, for how loud this room is.
    const others: number[] = [];
    const counts = new Map<number, number>();
    for (let i = 0; i < shot.whose.length; i += 4) {
      const id = shot.whose[i];
      if (id !== 0 && id !== YOU) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    const big = [...counts].filter(([, n]) => n > 60);
    big.sort((a, b) => b[1] - a[1]);
    for (const [id] of big.slice(0, MOST_OTHERS)) {
      const o = standsOut(shot, lab, id);
      if (o) others.push(o.raw);
    }
    others.sort((a, b) => a - b);
    const usual = others.length ? others[(others.length / 2) | 0] : 20;
    // Half as it is, half beside them: no louder than they are is fine.
    const mine =
      ramp(me.raw, QUIET, LOUD) * 0.55 +
      ramp(me.raw / Math.max(8, usual), 0.45, 1.9) * 0.45;
    const w = seen * (0.5 + Math.min(1, shot.wide / 0.35));
    out += mine * w;
    weight += w;
    if (w * (0.4 + mine) > top) {
      top = w * (0.4 + mine);
      best = k;
      edge = me.edge;
    }
  });
  const seen = shots.length ? most * 0.6 + (sum / shots.length) * 0.4 : 0;
  const loud = weight ? out / weight : 0;
  // What is odd about what shows.
  const total = totalOf(seen, loud, fit.all, most >= PLAIN_SIGHT);
  const why: Why =
    total >= 88
      ? "none"
      : loud * BY_LOOK > (1 - fit.all) * BY_PLACE || fit.why === "none"
        ? loud > 0.25
          ? "color"
          : fit.why === "none"
            ? "showing"
            : fit.why
        : fit.why;
  return {
    mark: {
      seen,
      out: loud,
      belongs: fit.all,
      total,
      name: nameFor(total),
      why,
    },
    best,
    edge,
  };
}

/** From the fewest: see NAMES. */
const STEPS = [32, 50, 66, 82] as const;
export const nameFor = (total: number): Mark["name"] =>
  (1 + STEPS.filter((s) => total >= s).length) as Mark["name"];

/** Your colour, and the colour of what is round you: two dabs of paint. */
export function paintOf(shot: Shot): readonly [string, string] {
  const { w, h, picture, whose } = shot;
  let [x0, x1, y0, y1] = [w, -1, h, -1];
  for (let i = 0; i < w * h; i += 1) {
    if (whose[i * 4] !== YOU) continue;
    x0 = Math.min(x0, i % w);
    x1 = Math.max(x1, i % w);
    y0 = Math.min(y0, (i / w) | 0);
    y1 = Math.max(y1, (i / w) | 0);
  }
  const sums = [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  for (let y = Math.max(0, y0 - RING); y <= Math.min(h - 1, y1 + RING); y += 1)
    for (
      let x = Math.max(0, x0 - RING);
      x <= Math.min(w - 1, x1 + RING);
      x += 1
    ) {
      const i = (y * w + x) * 4;
      const s = sums[whose[i] === YOU ? 0 : 1];
      for (let k = 0; k < 3; k += 1) s[k] += linear[picture[i + k]];
      s[3] += 1;
    }
  const hex = ([r, g, b, n]: number[]) =>
    `#${[r, g, b]
      .map((c) =>
        Math.round(255 * Math.pow(c / Math.max(1, n), 1 / 2.2))
          .toString(16)
          .padStart(2, "0")
      )
      .join("")}`;
  return [hex(sums[0]), hex(sums[1])];
}
