/**
 * A Walker's end (0.37.0), drawn from one clock: the hatch blows, the pilot
 * rides the seat out on its rockets, the Walker comes apart behind them and
 * the chute opens. Everything is a function of the time, so any moment can
 * be drawn on its own.
 */

/** When things happen, in seconds. */
export const FALL = {
  hatch: 0.4,
  launch: 0.5,
  blow: 1.05,
  chute: 1.5,
  end: 2.9,
} as const;

export interface FallArt {
  lit: CanvasImageSource;
  dark: CanvasImageSource;
  /** Two frames in a row: in the seat, under the chute. */
  pilot: CanvasImageSource;
}

/** The pictures' sizes. */
const STAGE = { w: 1040, h: 1120 };
const FRAME = { w: 400, h: 560 };
/** Where the hatch is on the Walker, as a share of its picture. */
const HATCH = { x: 0.49, y: 0.375 };

const clamp = (n: number) => Math.min(1, Math.max(0, n));
/** 0 to 1 between two moments. */
const span = (t: number, from: number, to: number) =>
  clamp((t - from) / (to - from));
const easeOut = (n: number) => 1 - (1 - n) ** 3;
const easeIn = (n: number) => n * n;
const mix = (a: number, b: number, n: number) => a + (b - a) * n;

/** The same wreck every time: no two frames may disagree. */
function rng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

interface Shard {
  /** Corners, and the middle, as shares of the Walker's picture. */
  points: readonly (readonly [number, number])[];
  cx: number;
  cy: number;
  vx: number;
  vy: number;
  spin: number;
}

const COLS = 5;
const ROWS = 6;

/** The Walker's picture cut along crooked lines, each piece with its throw. */
function cutShards(): Shard[] {
  const roll = rng(77);
  const corner = Array.from({ length: ROWS + 1 }, (_, r) =>
    Array.from({ length: COLS + 1 }, (_, c): readonly [number, number] => [
      0.1 + ((c + (roll() - 0.5) * 0.7) / COLS) * 0.8,
      0.06 + ((r + (roll() - 0.5) * 0.7) / ROWS) * 0.9,
    ])
  );
  const shards: Shard[] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const points = [
        corner[r][c],
        corner[r][c + 1],
        corner[r + 1][c + 1],
        corner[r + 1][c],
      ];
      const cx = points.reduce((n, p) => n + p[0], 0) / 4;
      const cy = points.reduce((n, p) => n + p[1], 0) / 4;
      // Out from the hatch, the legs far less than the rest.
      const dx = cx - HATCH.x;
      const dy = cy - HATCH.y;
      const far = Math.hypot(dx, dy) + 0.08;
      const push = (0.34 / (far + 0.22)) * (cy > 0.62 ? 0.35 : 1);
      shards.push({
        points,
        cx,
        cy,
        vx: (dx / far) * push * (0.8 + roll() * 0.6),
        vy: (dy / far) * push * 0.8 - 0.22 * roll(),
        spin: (roll() - 0.5) * (cy > 0.62 ? 0.8 : 3),
      });
    }
  return shards;
}
const SHARDS = cutShards();

interface Puff {
  kind: "fire" | "smoke" | "spark";
  at: number;
  ttl: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

/** Everything that burns, made once: shares of the Walker's height. */
function makePuffs(): Puff[] {
  const roll = rng(4242);
  const puffs: Puff[] = [];
  const burst = (
    at: number,
    x: number,
    y: number,
    size: number,
    counts: readonly [number, number, number]
  ) => {
    const kinds = ["fire", "smoke", "spark"] as const;
    kinds.forEach((kind, k) => {
      for (let i = 0; i < counts[k]; i++) {
        const a = roll() * Math.PI * 2;
        const speed = (0.15 + roll() * 0.85) * size;
        const isSpark = kind === "spark";
        puffs.push({
          kind,
          at: at + roll() * (isSpark ? 0.04 : 0.16),
          ttl: isSpark
            ? 0.4 + roll() * 0.8
            : kind === "fire"
              ? 0.5 + roll() * 0.9
              : 1.1 + roll() * 1.1,
          x: x + Math.cos(a) * 0.03 * size,
          y: y + Math.sin(a) * 0.03 * size,
          vx: Math.cos(a) * speed * (isSpark ? 1.5 : 0.55),
          vy:
            Math.sin(a) * speed * (isSpark ? 1.3 : 0.5) - (isSpark ? 0.3 : 0.1),
          r: isSpark ? 0.0016 + roll() * 0.002 : (0.06 + roll() * 0.1) * size,
        });
      }
    });
  };
  // Small ones first, all over it.
  burst(0.04, 0.7, 0.24, 0.45, [8, 4, 16]);
  burst(0.22, 0.36, 0.5, 0.4, [7, 4, 14]);
  burst(FALL.hatch, HATCH.x, HATCH.y, 0.5, [10, 5, 34]);
  burst(0.78, 0.6, 0.6, 0.5, [8, 4, 16]);
  burst(FALL.blow, HATCH.x, HATCH.y + 0.06, 1.15, [40, 9, 80]);
  burst(FALL.blow + 0.1, HATCH.x, HATCH.y + 0.1, 0.9, [30, 5, 30]);
  burst(FALL.blow + 0.18, 0.32, 0.3, 0.7, [12, 6, 24]);
  burst(FALL.blow + 0.32, 0.66, 0.62, 0.7, [12, 6, 24]);
  // What is left keeps burning.
  for (let i = 0; i < 60; i++)
    puffs.push({
      kind: i % 3 ? "fire" : "smoke",
      at: FALL.blow + 0.35 + roll() * 1.7,
      ttl: i % 3 ? 0.5 + roll() * 0.5 : 1.2 + roll(),
      x: 0.3 + roll() * 0.4,
      y: 0.84 + roll() * 0.08,
      vx: (roll() - 0.5) * 0.06,
      vy: -0.12 - roll() * 0.2,
      r: 0.04 + roll() * 0.06,
    });
  return puffs;
}
/** Smoke first, so it never hides the fire. */
const PUFFS = makePuffs().sort(
  (a, b) => Number(b.kind === "smoke") - Number(a.kind === "smoke")
);

/** A soft dot, made once: drawing it is far cheaper than a gradient. */
function dot(inner: string, outer: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  if (g) {
    const fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    fill.addColorStop(0, inner);
    fill.addColorStop(0.4, outer);
    fill.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = fill;
    g.fillRect(0, 0, 64, 64);
  }
  return c;
}

/**
 * The Walker without the glow round it, so a flying piece is armour and not
 * a pane of lit air: the dark picture, plus only the bright of the lit one.
 */
function wreckage(art: FallArt): CanvasImageSource {
  const c = document.createElement("canvas");
  c.width = STAGE.w / 2;
  c.height = STAGE.h / 2;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return art.dark;
  g.drawImage(art.lit, 0, 0, c.width, c.height);
  const lit = g.getImageData(0, 0, c.width, c.height);
  g.drawImage(art.dark, 0, 0, c.width, c.height);
  const dark = g.getImageData(0, 0, c.width, c.height);
  const a = lit.data;
  const b = dark.data;
  for (let i = 0; i < a.length; i += 4) {
    // Plate shows in both pictures; a halo only in the lit one.
    const plate = Math.min(1, Math.max(b[i], b[i + 1], b[i + 2]) / 19);
    const bright = Math.max(a[i], a[i + 1], a[i + 2]);
    const keep = Math.max(plate * plate, clamp((bright - 130) / 70));
    for (let k = 0; k < 3; k++)
      b[i + k] = Math.min(255, b[i + k] * 0.6 + a[i + k] * 1.15 * keep);
  }
  g.putImageData(dark, 0, 0);
  return c;
}

/** Ready to draw any moment at any size. */
export function createFall(art: FallArt, neon: string) {
  const wreck = wreckage(art);
  const hot = dot("rgba(255,244,205,1)", "rgba(255,140,30,.6)");
  const cool = dot("rgba(255,110,20,.8)", "rgba(190,30,10,.35)");
  const smoke = dot("rgba(70,64,70,.5)", "rgba(38,35,41,.34)");
  const white = dot("rgba(255,255,255,1)", "rgba(255,255,255,.35)");

  return (
    g: CanvasRenderingContext2D,
    width: number,
    height: number,
    t: number
  ): void => {
    const isWide = width > height;
    // The Walker stands at the bottom, over the edges of a tall screen.
    const tall = isWide ? height * 1.04 : Math.min(height * 0.8, width * 1.62);
    const wide = tall * (STAGE.w / STAGE.h);
    const left = width / 2 - wide * 0.5;
    const top = height * (isWide ? 1.06 : 0.985) - tall;

    // Close on the chest, then back, and up after the pilot.
    const back = easeOut(span(t, FALL.hatch, FALL.blow + 0.1));
    const zoom = mix(1.7, 1, back);
    const rise = tall * 0.1 * easeOut(span(t, FALL.launch, FALL.chute));
    const knock =
      Math.max(0, 1 - Math.abs(t - FALL.hatch - 0.08) * 6) * 0.6 +
      (t > FALL.blow ? Math.exp(-(t - FALL.blow) * 4) : 0) * 1.6 +
      0.18;
    const shakeX = Math.sin(t * 71) * knock * tall * 0.009;
    const shakeY = Math.sin(t * 93 + 1) * knock * tall * 0.008;
    const hatchX = left + HATCH.x * wide;
    const hatchY = top + HATCH.y * tall;

    g.setTransform(g.getTransform());
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.fillStyle = "#000";
    g.fillRect(0, 0, width, height);

    g.save();
    g.translate(width / 2 + shakeX, height * 0.45 + shakeY + rise);
    g.scale(zoom, zoom);
    g.translate(
      -mix(hatchX, width / 2, back),
      -mix(hatchY, height * 0.45, back)
    );

    // The pictures stand on black: only what is brighter shows.
    if (t < FALL.blow) {
      g.drawImage(art.dark, left, top, wide, tall);
      // Its lights fail, quicker and quicker.
      const isLit = Math.sin(t * t * 60) > -0.35 && t < FALL.blow - 0.16;
      if (isLit) g.drawImage(art.lit, left, top, wide, tall);
    } else {
      g.globalCompositeOperation = "lighten";
      const s = t - FALL.blow;
      const drag = (1 - Math.exp(-s * 2.2)) / 2.2;
      for (const shard of SHARDS) {
        const x = shard.vx * drag * 2.1;
        const y = shard.vy * drag * 2.1 + 0.3 * s * s;
        g.save();
        g.globalAlpha = clamp(1.5 - s * (shard.cy > 0.62 ? 0.55 : 0.85));
        g.translate(
          left + (shard.cx + x) * wide,
          top + Math.min(0.93, shard.cy + y) * tall
        );
        g.rotate(shard.spin * drag * 1.6);
        g.beginPath();
        shard.points.forEach(([px, py], i) =>
          g[i === 0 ? "moveTo" : "lineTo"](
            (px - shard.cx) * wide,
            (py - shard.cy) * tall
          )
        );
        g.closePath();
        g.clip();
        // Lit by its own fire, twice over while it is hot.
        const at = [-shard.cx * wide, -shard.cy * tall, wide, tall] as const;
        g.drawImage(wreck, ...at);
        if (s < 0.9) {
          g.globalCompositeOperation = "lighter";
          g.globalAlpha = 0.9 - s;
          g.drawImage(wreck, ...at);
        }
        g.restore();
      }
    }

    // Their light over it all (added, so the pictures' black never cuts it),
    // flaring as it goes and left hanging in the smoke.
    const flare =
      t < FALL.blow ? 0.2 : 0.42 + 0.4 * Math.exp(-(t - FALL.blow) * 1.6);
    const sky = g.createRadialGradient(
      hatchX,
      hatchY,
      0,
      hatchX,
      hatchY,
      tall * 0.75
    );
    sky.addColorStop(0, neon);
    sky.addColorStop(1, "rgba(0,0,0,0)");
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = flare;
    g.fillStyle = sky;
    g.fillRect(-width, -height, width * 3, height * 3);
    g.globalAlpha = 1;

    for (const p of PUFFS) {
      const age = t - p.at;
      if (age < 0 || age > p.ttl) continue;
      const n = age / p.ttl;
      const isSpark = p.kind === "spark";
      const slow = isSpark ? age : (1 - Math.exp(-age * 3)) / 3 + age * 0.25;
      const fall = isSpark ? 0.5 * age * age : 0;
      const x = left + p.x * wide + p.vx * slow * tall;
      const y = top + (p.y + p.vy * slow + fall) * tall;
      if (p.kind === "smoke") {
        const r = p.r * tall * (1 + n * 1.5);
        g.globalCompositeOperation = "source-over";
        g.globalAlpha = Math.sin(Math.PI * Math.sqrt(n)) * 0.9;
        g.drawImage(smoke, x - r, y - r, r * 2, r * 2);
      } else if (p.kind === "fire") {
        const r = p.r * tall * (0.55 + n * 0.75);
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = Math.min(1, n * 9) * (1 - n);
        g.drawImage(n < 0.35 ? hot : cool, x - r, y - r, r * 2, r * 2);
      } else {
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = 1 - n;
        g.strokeStyle = "#ffd98a";
        g.lineWidth = Math.max(1, p.r * tall);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - p.vx * tall * 0.035, y - (p.vy + age) * tall * 0.035);
        g.stroke();
      }
    }

    // The flash, and the ring going out from it.
    g.globalCompositeOperation = "lighter";
    for (const [at, size] of [
      [FALL.hatch, 0.34],
      [FALL.blow, 1.25],
    ] as const) {
      const s = t - at;
      if (s < 0 || s > 0.6) continue;
      const r = tall * size * (0.35 + easeOut(clamp(s / 0.3)) * 0.65);
      g.globalAlpha = clamp(1 - s / 0.42);
      g.drawImage(white, hatchX - r, hatchY - r, r * 2, r * 2);
      if (size > 1) {
        const ring = tall * easeOut(s / 0.6) * 0.9;
        g.globalAlpha = 1 - s / 0.6;
        g.strokeStyle = neon;
        g.lineWidth = tall * 0.012 * (1 - s / 0.6) + 1;
        g.beginPath();
        g.ellipse(hatchX, hatchY, ring, ring * 0.36, -0.14, 0, Math.PI * 2);
        g.stroke();
      }
    }
    g.restore();

    drawPilot(t, width, height, tall, isWide);
    // In from black, so it cuts hard but never blinks; out to black.
    const dim = Math.max(1 - t / 0.06, span(t, FALL.end - 0.22, FALL.end));
    if (dim > 0) {
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = clamp(dim);
      g.fillStyle = "#000";
      g.fillRect(0, 0, width, height);
    }

    function drawPilot(
      now: number,
      w: number,
      h: number,
      size: number,
      wideScreen: boolean
    ) {
      if (now < FALL.launch) return;
      const away = wideScreen ? Math.min(w * 0.24, size * 0.55) : w * 0.1;
      /** Where the seat is at a moment, and how big: it comes at you. */
      const seatAt = (m: number) => {
        const n = span(m, FALL.launch, FALL.chute + 0.04);
        const up = easeOut(n);
        return {
          x: w / 2 + away * easeIn(n) * 1.15,
          y: mix(hatchY, h * (wideScreen ? 0.34 : 0.3), up),
          tall: size * mix(0.1, wideScreen ? 0.46 : 0.4, up),
          turn: 0.12 + easeIn(n) * 0.25,
        };
      };
      if (now < FALL.chute) {
        // The trail it leaves, oldest first.
        g.globalCompositeOperation = "lighter";
        for (let i = 26; i >= 1; i--) {
          const m = now - i * 0.014;
          if (m < FALL.launch) continue;
          const p = seatAt(m);
          const r = p.tall * (0.13 + i * 0.009);
          const x = p.x - Math.sin(p.turn) * p.tall * 0.42;
          const y = p.y + Math.cos(p.turn) * p.tall * 0.42;
          g.globalAlpha = (1 - i / 27) * 0.85;
          g.drawImage(i < 9 ? hot : cool, x - r, y - r, r * 2, r * 2.3);
        }
        const p = seatAt(now);
        const flick = 1 + Math.sin(now * 160) * 0.16;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.turn);
        g.globalAlpha = 1;
        for (const s of [-0.11, 0.0]) {
          const r = p.tall * 0.09;
          g.drawImage(
            hot,
            s * p.tall - r,
            p.tall * 0.26,
            r * 2,
            p.tall * 0.42 * flick
          );
        }
        g.globalCompositeOperation = "source-over";
        g.drawImage(
          art.pilot,
          0,
          0,
          FRAME.w,
          FRAME.h,
          (-p.tall * FRAME.w) / FRAME.h / 2,
          -p.tall / 2,
          (p.tall * FRAME.w) / FRAME.h,
          p.tall
        );
        g.restore();
        return;
      }
      // The chute cracks open, then drifts and swings.
      const s = now - FALL.chute;
      const from = seatAt(FALL.chute);
      const open = span(s, 0, 0.26);
      const puff =
        open < 1 ? easeOut(open) * 1.12 : 1 + 0.12 * Math.exp(-(s - 0.26) * 9);
      const chuteTall = h * (wideScreen ? 0.74 : 0.52);
      const swing = Math.sin(s * 3.1) * 0.16 * Math.exp(-s * 0.35);
      // The empty seat tumbles away below.
      if (s < 0.9) {
        g.save();
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = 1 - s / 0.9;
        const r = from.tall * 0.4;
        g.drawImage(white, from.x - r, from.y - r, r * 2, r * 2);
        g.restore();
      }
      g.save();
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
      g.translate(
        from.x - away * 0.5 * easeOut(clamp(s / 1.4)),
        from.y - chuteTall * 0.44 + s * h * 0.055
      );
      g.rotate(swing);
      g.scale(mix(0.25, 1, puff), mix(0.7, 1, easeOut(open)));
      g.drawImage(
        art.pilot,
        FRAME.w,
        0,
        FRAME.w,
        FRAME.h,
        (-chuteTall * FRAME.w) / FRAME.h / 2,
        -chuteTall * 0.06,
        (chuteTall * FRAME.w) / FRAME.h,
        chuteTall
      );
      g.restore();
    }
  };
}
