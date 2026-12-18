import type { SoundName } from "../../audio/sound";
import type { Core, Doom } from "./scenes";

/**
 * How a Walker goes, painted (0.72.0). Two paintings of the Walker, one
 * standing and one doomed, cut off their green screens and laid over the
 * ground; everything that moves is drawn here, on one plain 2D canvas over
 * them: the white laser of the killing blow, sparks and smoke from the
 * wound, the core going, the pieces and the embers. The rest is CSS
 * variables on the scene, set each frame:
 *
 *   --doom-drain  0..1  the land loses its colour
 *   --doom-zoom         the camera closes in on it
 *   --fall-swap   0..1  standing to doomed
 *   --fall-power  0..1  its own light, gone at the end
 *   --fall-x, --fall-y, --fall-tilt   how it moves, in % and degrees
 *   --shake-x, --shake-y              the screen shaking, in px
 */

interface FilmOptions {
  scene: HTMLElement;
  canvas: HTMLCanvasElement;
  /** The box the Walker's pictures fill: the wound is placed in it. */
  walker: HTMLElement;
  doom: Doom;
  core: Core;
  /** Its side's light. */
  neon: string;
  onSound: (name: SoundName) => void;
  onDone: () => void;
}

/** The blow lands at 0; the world holds still from HOLD_AT for HOLD. */
const HOLD_AT = 0.07;
const HOLD = 0.32;
/** Its core goes this long into the story; the wreck is held AFTER. */
const CORE_AT: Readonly<Record<Doom, number>> = {
  stagger: 2.7,
  kneel: 2.9,
  sag: 2.6,
};
const AFTER = 2.1;

/** Where the wound is in the Walker's box, standing and doomed. */
const WOUND: Readonly<Record<Doom | "stand", readonly [number, number]>> = {
  stand: [0.5, 0.34],
  stagger: [0.54, 0.36],
  kneel: [0.5, 0.42],
  sag: [0.5, 0.42],
};

/** Enough for an older iPad: a cap on pixels and on things in the air. */
const MAX_DPR = 1.5;
const MAX_BITS = 240;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
/** 0 before a, 1 after b, slow in and out between. */
const ease = (t: number, a: number, b: number) => {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** Up fast at `at`, then down with `decay`. */
const pulse = (t: number, at: number, decay: number) =>
  t < at ? 0 : Math.exp(-(t - at) * decay);

type Kind = "spark" | "smoke" | "ember" | "shard" | "dust" | "fire";

interface Bit {
  kind: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  spin: number;
  turn: number;
  color: string;
}

/** A soft round puff, drawn once and stamped for smoke and dust. */
function puff(color: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  if (!g) return c;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, color);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return c;
}

/** A seeded roll, so a doom plays the same each time. */
function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function playDoomFilm({
  scene,
  canvas,
  walker,
  doom,
  core,
  neon,
  onSound,
  onDone,
}: FilmOptions): () => void {
  const g = canvas.getContext("2d");
  const at = CORE_AT[doom];
  /** Real time of a story moment, after the freeze. */
  const real = (s: number) => (s <= HOLD_AT ? s : s + HOLD);
  const story = (t: number) =>
    t < HOLD_AT ? t : t < HOLD_AT + HOLD ? HOLD_AT : t - HOLD;
  const BLOW = real(at);
  const END = BLOW + AFTER;
  const roll = seeded(doom.length * 97 + core.length * 13);
  const smoke = puff("rgba(150,150,158,0.2)");
  const dust = puff("rgba(170,150,120,0.5)");
  const bits: Bit[] = [];
  let w = 0;
  let h = 0;
  let box = { x: 0, y: 0, w: 0, h: 0 };

  /** The Walker's box moves as the camera closes in. */
  const measure = () => {
    const c = canvas.getBoundingClientRect();
    const r = walker.getBoundingClientRect();
    box = { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height };
  };
  const size = () => {
    const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    g?.setTransform(dpr, 0, 0, dpr, 0, 0);
    measure();
  };
  size();
  window.addEventListener("resize", size);

  /** The wound, on screen, as it moves from standing to doomed. */
  const wound = (swap: number, dx: number, dy: number) => {
    const [ax, ay] = WOUND.stand;
    const [bx, by] = WOUND[doom];
    return {
      x: box.x + box.w * (ax + (bx - ax) * swap + dx / 100),
      y: box.y + box.h * (ay + (by - ay) * swap + dy / 100),
    };
  };

  const add = (
    kind: Kind,
    x: number,
    y: number,
    o: Partial<Omit<Bit, "kind" | "x" | "y">> = {}
  ) => {
    if (bits.length >= MAX_BITS) bits.shift();
    bits.push({
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      age: 0,
      life: 1,
      size: 4,
      spin: 0,
      turn: 0,
      color: "#fff",
      ...o,
    });
  };
  const s = () => box.h / 600;
  const sparks = (x: number, y: number, n: number, speed: number) => {
    for (let i = 0; i < n; i++) {
      const a = roll() * Math.PI * 2;
      const v = (0.3 + roll()) * speed * s();
      add("spark", x, y, {
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 120 * s(),
        life: 0.35 + roll() * 0.5,
        size: 1 + roll() * 1.6,
        color: roll() < 0.5 ? "#fff6dc" : neon,
      });
    }
  };
  const smokeAt = (x: number, y: number, n: number, big = 1) => {
    for (let i = 0; i < n; i++)
      add("smoke", x + (roll() - 0.5) * 20 * s(), y, {
        vx: (14 + roll() * 22) * s(),
        vy: (-28 - roll() * 30) * s(),
        life: 2 + roll() * 1.6,
        size: (26 + roll() * 30) * s() * big,
      });
  };
  const burst = (x: number, y: number, big: number) => {
    sparks(x, y, Math.round(60 * big), 520);
    for (let i = 0; i < 26 * big; i++) {
      const a = roll() * Math.PI * 2;
      const v = (180 + roll() * 420) * s();
      add("shard", x, y, {
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 200 * s(),
        life: 1.4 + roll(),
        size: (5 + roll() * 12) * s(),
        spin: roll() * 6,
        turn: (roll() - 0.5) * 14,
        color: roll() < 0.6 ? "#e9e4da" : "#2a2d33",
      });
    }
    for (let i = 0; i < 18 * big; i++) {
      const a = roll() * Math.PI * 2;
      const v = (60 + roll() * 200) * s();
      add("fire", x, y, {
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 40 * s(),
        life: 0.5 + roll() * 0.5,
        size: (18 + roll() * 26) * s(),
        color: roll() < 0.5 ? "#ffb347" : neon,
      });
    }
    smokeAt(x, y, Math.round(3 * big), 0.9);
  };
  const dustAt = (y: number) => {
    for (let i = 0; i < 26; i++)
      add("dust", box.x + box.w * (0.2 + roll() * 0.6), y, {
        vx: (roll() - 0.5) * 220 * s(),
        vy: (-20 - roll() * 50) * s(),
        life: 1.6 + roll(),
        size: (30 + roll() * 40) * s(),
      });
  };

  let shake = 0;
  const cues: [number, () => void][] = [
    [0.01, () => onSound("walkerHit")],
    [
      HOLD_AT + HOLD + 0.02,
      () => {
        const p = wound(0, 0, 0);
        sparks(p.x, p.y, 34, 360);
        smokeAt(p.x, p.y, 5);
        shake = Math.max(shake, 0.7);
      },
    ],
    [real(doom === "kneel" ? 1.4 : 0.7), () => onSound("stomp")],
    [real(1.2), () => onSound("blip")],
    [
      BLOW - (core === "pillar" ? 0.55 : core === "implode" ? 0.5 : 0.35),
      () => onSound(core === "implode" ? "dropout" : "charge"),
    ],
    [
      BLOW,
      () => {
        onSound("boom");
        const p = wound(1, 0, 0);
        burst(p.x, p.y, core === "implode" ? 1.3 : 1);
        shake = 2.4;
      },
    ],
    [BLOW + 0.14, () => onSound("wreck")],
  ];
  if (doom === "kneel")
    cues.push([
      real(1.4),
      () => {
        dustAt(box.y + box.h * 0.94);
        shake = Math.max(shake, 1.2);
      },
    ]);
  cues.sort((a, b) => a[0] - b[0]);
  let cue = 0;

  const set = (name: string, value: number, digits = 3) =>
    scene.style.setProperty(name, value.toFixed(digits));

  /** How the Walker moves, in % of its box and degrees. */
  const motion = (st: number) => {
    const hit = ease(st, 0, 0.14) * (1 - ease(st, 0.2, 0.9));
    let x = -2.2 * hit;
    let y = 0;
    let tilt = -2 * hit;
    if (doom === "stagger") {
      x += 3 * ease(st, 0.4, 1.3) - 1.6 * ease(st, 1.3, 2.1);
      tilt += 2.4 * ease(st, 0.5, 1.4) + 1.2 * ease(st, 1.6, at);
    } else if (doom === "kneel") {
      y += 3 * ease(st, 1.0, 1.4);
      tilt += 0.8 * ease(st, 1.4, at);
    } else {
      y += 1.6 * ease(st, 0.4, at);
      tilt -= 1.4 * ease(st, 0.6, at);
    }
    // The hulk settles once its core is gone.
    const settle = ease(st, at, at + 1.2);
    y += 1.2 * settle;
    tilt += (doom === "sag" ? -1 : 1) * settle;
    return { x, y, tilt };
  };

  let start = -1;
  let last = 0;
  let frame = 0;
  let isOver = false;
  const tick = (now: number) => {
    if (isOver) return;
    if (start < 0) start = now;
    const t = (now - start) / 1000;
    const dt = Math.min(0.05, t - last);
    last = t;
    const st = story(t);
    const isFrozen = t > HOLD_AT && t < HOLD_AT + HOLD;
    while (cue < cues.length && cues[cue][0] <= t) cues[cue++][1]();

    // The Walker: thrown back, then doomed; its light fails, then gone.
    const swap = ease(st, 0.25, 0.75);
    const m = motion(st);
    const failing =
      st > 1 && st < at && Math.sin(st * st * 40) < -0.4 ? 0.35 : 1;
    const power =
      t < BLOW
        ? failing * (1 + 0.4 * ease(st, at - 0.6, at))
        : 1.2 - 1.2 * ease(t, BLOW, BLOW + 0.6);
    set("--fall-swap", swap);
    set("--fall-power", power);
    set("--fall-x", m.x, 2);
    set("--fall-y", m.y, 2);
    set("--fall-tilt", m.tilt, 2);
    set("--doom-drain", ease(st, 0.5, at - 0.2));
    set(
      "--doom-zoom",
      1 + 0.07 * ease(st, 0.3, at) - 0.03 * ease(t, BLOW, END),
      4
    );
    shake = Math.max(0, shake - dt * 4.5);
    const k = shake * shake * 6;
    set("--shake-x", isFrozen ? 0 : Math.sin(t * 71) * k, 1);
    set("--shake-y", isFrozen ? 0 : Math.cos(t * 53) * k, 1);

    measure();
    const p = wound(swap, m.x, m.y);
    if (!isFrozen && t < BLOW && st > 0.3 && roll() < 0.35) {
      sparks(p.x + (roll() - 0.5) * 30 * s(), p.y, 3, 260);
      if (roll() < 0.3) smokeAt(p.x, p.y, 1);
    }
    if (t > BLOW + 0.4 && roll() < 0.3) {
      const x = box.x + box.w * (0.3 + roll() * 0.4);
      const y = box.y + box.h * (0.4 + roll() * 0.5);
      add("ember", x, y, {
        vx: (30 + roll() * 40) * s(),
        vy: (-40 - roll() * 60) * s(),
        life: 1.4 + roll(),
        size: 1.4 + roll() * 1.8,
        color: roll() < 0.6 ? "#ffb347" : neon,
      });
      if (roll() < 0.25) smokeAt(x, y, 1, 1.2);
    }

    if (g) {
      g.clearRect(0, 0, w, h);
      if (!isFrozen) step(dt);
      draw(t, p);
    }
    if (t >= END) {
      isOver = true;
      onDone();
      return;
    }
    frame = requestAnimationFrame(tick);
  };

  const step = (dt: number) => {
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.age += dt;
      if (b.age >= b.life) {
        bits.splice(i, 1);
        continue;
      }
      const fall = b.kind === "shard" ? 900 : b.kind === "spark" ? 600 : 0;
      b.vy += fall * s() * dt;
      if (b.kind === "smoke" || b.kind === "dust") {
        b.vx *= 1 - dt * 0.4;
        b.vy *= 1 - dt * 0.5;
        b.size += dt * 22 * s();
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.spin += b.turn * dt;
    }
  };

  const draw = (t: number, p: { x: number; y: number }) => {
    if (!g) return;
    // Smoke and dust, then the pieces, under the light.
    g.globalCompositeOperation = "source-over";
    for (const b of bits) {
      const k = 1 - b.age / b.life;
      if (b.kind === "smoke" || b.kind === "dust") {
        g.globalAlpha = Math.min(1, k * 1.4) * Math.min(1, b.age * 4);
        const d = b.size * 2;
        g.drawImage(
          b.kind === "smoke" ? smoke : dust,
          b.x - b.size,
          b.y - b.size,
          d,
          d
        );
      } else if (b.kind === "shard") {
        g.globalAlpha = Math.min(1, k * 2);
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.spin);
        g.fillStyle = b.color;
        g.beginPath();
        g.moveTo(-b.size, -b.size * 0.4);
        g.lineTo(b.size * 0.8, -b.size * 0.6);
        g.lineTo(b.size, b.size * 0.5);
        g.lineTo(-b.size * 0.6, b.size * 0.4);
        g.closePath();
        g.fill();
        g.restore();
      }
    }
    g.globalCompositeOperation = "lighter";
    for (const b of bits) {
      const k = 1 - b.age / b.life;
      if (b.kind === "spark") {
        g.globalAlpha = k;
        g.strokeStyle = b.color;
        g.lineWidth = b.size;
        g.beginPath();
        g.moveTo(b.x, b.y);
        g.lineTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03);
        g.stroke();
      } else if (b.kind === "ember") {
        g.globalAlpha = k * (0.6 + 0.4 * Math.sin(b.age * 18));
        g.fillStyle = b.color;
        g.fillRect(b.x, b.y, b.size, b.size);
      } else if (b.kind === "fire") {
        g.globalAlpha = k * 0.7;
        glow(b.x, b.y, b.size * (1.4 - k * 0.4), b.color);
      }
    }

    // The killing blow: a white laser from high on the left, held through
    // the freeze, its hit flaring on the chest.
    const laserOff = HOLD_AT + HOLD + 0.18;
    const lit = t < laserOff ? 1 - ease(t, laserOff - 0.18, laserOff) : 0;
    if (lit > 0.01) {
      const from = { x: -w * 0.1, y: -h * 0.05 };
      const thin = Math.min(1, t / 0.04);
      for (const [width, color, alpha] of [
        [26 * s(), "#dfe9ff", 0.3],
        [9 * s(), "#ffffff", 0.7],
        [3 * s(), "#ffffff", 1],
      ] as const) {
        g.globalAlpha = alpha * lit;
        g.strokeStyle = color;
        g.lineWidth = width * thin;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(from.x, from.y);
        g.lineTo(p.x, p.y);
        g.stroke();
      }
      g.globalAlpha = lit;
      glow(p.x, p.y, 90 * s(), "#ffffff");
      glow(p.x, p.y, 160 * s(), "#dfe9ff");
    }

    // The core: gathering light, a beam to the sky, or light pulled in.
    if (core === "flash") {
      const n = ease(t, BLOW - 0.35, BLOW) * (t < BLOW ? 1 : 0);
      if (n > 0) {
        g.globalAlpha = n;
        glow(p.x, p.y, (40 + 140 * n) * s(), neon);
        glow(p.x, p.y, (20 + 60 * n) * s(), "#ffffff");
      }
    } else if (core === "pillar") {
      const n = ease(t, BLOW - 0.55, BLOW - 0.05);
      const gone = 1 - ease(t, BLOW + 0.05, BLOW + 0.9);
      const a = n * gone;
      if (a > 0.01) {
        const half = (10 + 70 * n + 50 * (1 - gone)) * s();
        const grad = g.createLinearGradient(p.x - half, 0, p.x + half, 0);
        grad.addColorStop(0, "rgba(0,0,0,0)");
        grad.addColorStop(0.35, t < BLOW ? neon : "#ffffff");
        grad.addColorStop(0.5, "#ffffff");
        grad.addColorStop(0.65, t < BLOW ? neon : "#ffffff");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        g.globalAlpha = 0.9 * a;
        g.fillStyle = grad;
        // Narrowing to the core, where its glow hides the base.
        g.beginPath();
        g.moveTo(p.x - half, 0);
        g.lineTo(p.x + half, 0);
        g.lineTo(p.x + half * 0.12, p.y);
        g.lineTo(p.x - half * 0.12, p.y);
        g.closePath();
        g.fill();
        glow(p.x, p.y, (60 + 120 * n) * s(), neon);
      }
    } else {
      const gather = ease(t, BLOW - 0.5, BLOW) * (t < BLOW ? 1 : 0);
      if (gather > 0) {
        const r = (1 - gather) * Math.max(w, h) * 0.6 + 20 * s();
        g.globalAlpha = gather;
        g.strokeStyle = neon;
        g.lineWidth = (4 + 10 * gather) * s();
        g.beginPath();
        g.arc(p.x, p.y, r, 0, Math.PI * 2);
        g.stroke();
        glow(p.x, p.y, (30 + 30 * gather) * s(), "#ffffff");
      }
    }

    // Where the core was: white-hot, cooling to its light, then out.
    const hot = pulse(t, BLOW, 1.3);
    if (hot > 0.02) {
      g.globalAlpha = hot;
      glow(p.x, p.y, 110 * s() * (0.6 + hot), neon);
      glow(p.x, p.y, 46 * s() * (0.5 + hot), "#ffffff");
    }

    // It goes: the shockwave, and the white.
    const ring = t - BLOW;
    if (ring > 0 && ring < 0.9) {
      // A soft ring of air along the ground, not a drawn line.
      const k = ease(ring, 0, 0.9);
      const rx = k * w * 0.9;
      for (const [width, alpha] of [
        [30, 0.12],
        [6, 0.35],
      ] as const) {
        g.globalAlpha = alpha * (1 - k);
        g.strokeStyle = "#ffffff";
        g.lineWidth = width * s() * (1 - k * 0.6);
        g.beginPath();
        g.ellipse(p.x, p.y, rx, rx * 0.4, 0, 0, Math.PI * 2);
        g.stroke();
      }
    }
    const white = pulse(t, BLOW, core === "implode" ? 3.2 : 2.6);
    if (white > 0.01) {
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = Math.min(1, white * (core === "implode" ? 1 : 0.9));
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, w, h);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
  };

  const glow = (x: number, y: number, r: number, color: string) => {
    if (!g || r <= 0) return;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };

  frame = requestAnimationFrame(tick);
  return () => {
    isOver = true;
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", size);
  };
}
