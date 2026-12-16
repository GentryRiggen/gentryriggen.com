import type { FactionId } from "@/lib/hardpoint/battle/types";
import { MOVE_AT } from "./wakePoses";

/**
 * What a waking Walker shakes loose (0.51.0): sparks as the hatch shuts,
 * steam from its shoulders as it fills, dust under its feet when its move
 * lands. Drawn over the 3D from one clock, like `fallScene`, in chalk.
 */

/** Where things are on the Walker's picture, as shares of it. */
const HATCH = { x: 0.49, y: 0.39 };
const VENTS = [
  { x: 0.36, y: 0.31, dx: -1 },
  { x: 0.62, y: 0.31, dx: 1 },
  { x: 0.43, y: 0.53, dx: -0.7 },
  { x: 0.56, y: 0.53, dx: 0.7 },
] as const;
const GROUND = 0.815;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const easeOut = (n: number) => 1 - (1 - n) ** 3;

/** The same every time: no two frames may disagree. */
function rng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

interface Puff {
  at: number;
  life: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  from: number;
  to: number;
  alpha: number;
  turn: number;
}

function puffs(faction: FactionId): Puff[] {
  const rnd = rng(41);
  const out: Puff[] = [];
  VENTS.forEach((v, n) => {
    for (let i = 0; i < 7; i++)
      out.push({
        at: 0.35 + (n % 2) * 0.08 + i * 0.07,
        life: 0.7 + rnd() * 0.5,
        x: v.x,
        y: v.y,
        dx: v.dx * (0.1 + rnd() * 0.12),
        dy: -0.03 - rnd() * 0.1,
        from: 0.02,
        to: 0.09 + rnd() * 0.08,
        alpha: 0.42,
        turn: rnd() * 6,
      });
  });
  // The Quiet move without a sound, and raise no dust.
  if (faction !== "quiet")
    for (let i = 0; i < 34; i++) {
      const side = i % 2 ? 1 : -1;
      const far = rnd();
      out.push({
        at: MOVE_AT + rnd() * 0.06,
        life: 0.7 + rnd() * 0.7,
        x: 0.5 + side * (0.04 + rnd() * 0.12),
        y: GROUND + rnd() * 0.035,
        dx: side * (0.04 + far * 0.26),
        dy: -0.01 - (1 - far) * 0.06,
        from: 0.015,
        to: 0.035 + rnd() * 0.06,
        alpha: 0.6,
        turn: rnd() * 6,
      });
    }
  return out;
}

/** One cloud of chalk dust, in a faction's light. */
function chalk(colour: string): HTMLCanvasElement {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const x = c.getContext("2d");
  if (!x) return c;
  const rnd = rng(7);
  const soft = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  soft.addColorStop(0, "rgba(255,255,255,.2)");
  soft.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = soft;
  x.fillRect(0, 0, size, size);
  x.fillStyle = "#fff";
  for (let i = 0; i < 1100; i++) {
    const a = rnd() * 6.283;
    const r = rnd() ** 0.8 * 60;
    x.globalAlpha = (1 - r / 62) * 0.75;
    x.fillRect(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 1.6, 1.6);
  }
  x.globalAlpha = 1;
  x.globalCompositeOperation = "source-atop";
  x.fillStyle = colour;
  x.fillRect(0, 0, size, size);
  return c;
}

export type WakeFx = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number
) => void;

/** `neon` is the paint, `deep` the colour it glows. */
export function makeWakeFx(
  faction: FactionId,
  neon: string,
  deep: string
): WakeFx {
  const all = puffs(faction);
  const cloud = chalk(deep);
  const rnd = rng(19);
  const sparks = Array.from({ length: 22 }, () => ({
    a: rnd() * 6.283,
    v: 0.12 + rnd() * 0.26,
    life: 0.3 + rnd() * 0.35,
  }));
  return (ctx, w, h, t) => {
    if (t < 0 || t > MOVE_AT + 1.6) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const p of all) {
      const u = (t - p.at) / p.life;
      if (u <= 0 || u >= 1) continue;
      const go = easeOut(u);
      const size = (p.from + (p.to - p.from) * go) * h * 2;
      ctx.globalAlpha = p.alpha * (1 - u) * clamp(u * 12);
      ctx.save();
      ctx.translate((p.x + p.dx * go) * w, (p.y + p.dy * go) * h);
      ctx.rotate(p.turn + u * 0.5);
      ctx.drawImage(cloud, -size / 2, -size / 2, size, size);
      ctx.restore();
    }
    ctx.lineCap = "round";
    ctx.strokeStyle = neon;
    for (const s of sparks) {
      const u = t / s.life;
      if (u >= 1) continue;
      const at = (v: number): [number, number] => {
        const far = s.v * easeOut(v);
        return [
          (HATCH.x + Math.cos(s.a) * far) * w,
          (HATCH.y + Math.sin(s.a) * far * 0.8 + v * v * 0.12) * h,
        ];
      };
      ctx.globalAlpha = 1 - u;
      ctx.lineWidth = Math.max(1, h * 0.004 * (1 - u * 0.6));
      ctx.beginPath();
      ctx.moveTo(...at(Math.max(0, u - 0.16)));
      ctx.lineTo(...at(u));
      ctx.stroke();
    }
    ctx.restore();
  };
}
