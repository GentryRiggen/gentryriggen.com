"use client";

import { useEffect, useRef } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { CRACKS, type DamageLevel, WOUNDS } from "./walkerDamage";

interface WalkerFireProps {
  who: "foe" | "own";
  level: DamageLevel;
}

interface Ember {
  kind: "fire" | "smoke" | "spark";
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  ttl: number;
}

/** A second of fire is drawn about 30 times: it is only a backdrop. */
const FRAME_MS = 32;
const MAX_EMBERS = 110;

/** A soft dot, made once: drawing it is far cheaper than a gradient. */
function dot(inner: string, outer: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const g = c.getContext("2d");
  if (g) {
    const fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    fill.addColorStop(0, inner);
    fill.addColorStop(0.35, outer);
    fill.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = fill;
    g.fillRect(0, 0, 64, 64);
  }
  return c;
}

/**
 * A hurt Walker, burning (0.33.0): smoke and sparks, then fire and torn
 * plate glowing at the edges, all over its picture on the battlefield. It
 * runs only once there is damage, stands still with reduced motion, and
 * says nothing the hull bar doesn't.
 */
export default function WalkerFire({ who, level }: WalkerFireProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const isReduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g || level === 0) return;
    const hot = dot("rgba(255,236,170,.95)", "rgba(255,120,20,.5)");
    const cool = dot("rgba(255,110,20,.7)", "rgba(200,30,10,.32)");
    const smoke = dot("rgba(84,76,80,.42)", "rgba(44,40,46,.3)");
    const wounds = WOUNDS[who].filter((w) => w.from <= level);
    const cracks = CRACKS[who].filter((c) => c.from <= level);
    let embers: Ember[] = [];
    let width = 0;
    let height = 0;
    /** The picture is a square that covers the box, held to its top. */
    let side = 0;
    let left = 0;

    const fit = () => {
      const box = canvas.getBoundingClientRect();
      width = Math.round(box.width);
      height = Math.round(box.height);
      canvas.width = width;
      canvas.height = height;
      side = Math.max(width, height);
      left = (width - side) / 2;
    };

    const step = (dt: number) => {
      const unit = side / 500;
      for (const w of wounds) {
        const heat = (level - w.from + 1) * w.size;
        const x = left + w.x * side;
        const y = w.y * side;
        const isBurning = level >= 2;
        if (embers.length < MAX_EMBERS) {
          if (isBurning && Math.random() < dt * 34 * Math.min(1.4, heat))
            embers.push({
              kind: "fire",
              x: x + (Math.random() - 0.5) * 26 * unit * Math.min(2, heat),
              y: y + Math.random() * 6 * unit,
              vx: (Math.random() - 0.5) * 16 * unit,
              vy: -(46 + Math.random() * 64) * unit,
              r: (14 + Math.random() * 14) * unit * (0.8 + heat * 0.25),
              age: 0,
              ttl: 0.5 + Math.random() * 0.5,
            });
          if (Math.random() < dt * (isBurning ? 4 : 7))
            embers.push({
              kind: "smoke",
              x: x + (Math.random() - 0.5) * 16 * unit,
              y: y - 12 * unit,
              vx: (6 + Math.random() * 14) * unit,
              vy: -(26 + Math.random() * 22) * unit,
              r: (18 + Math.random() * 18) * unit,
              age: 0,
              ttl: 1.6 + Math.random() * 1.2,
            });
          // A burst of sparks now and then.
          if (Math.random() < dt * 0.7)
            for (let i = 0; i < 7; i++)
              embers.push({
                kind: "spark",
                x,
                y,
                vx: (Math.random() - 0.5) * 190 * unit,
                vy: -(40 + Math.random() * 130) * unit,
                r: (0.9 + Math.random()) * unit,
                age: 0,
                ttl: 0.35 + Math.random() * 0.45,
              });
        }
      }
      for (const e of embers) {
        e.age += dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.kind === "spark") e.vy += 320 * unit * dt;
      }
      embers = embers.filter((e) => e.age < e.ttl);
    };

    const draw = (time: number) => {
      const unit = side / 500;
      g.clearRect(0, 0, width, height);
      g.globalCompositeOperation = "source-over";
      for (const e of embers) {
        if (e.kind !== "smoke") continue;
        const t = e.age / e.ttl;
        const r = e.r * (1 + t * 1.6);
        g.globalAlpha = Math.sin(Math.PI * t);
        g.drawImage(smoke, e.x - r, e.y - r, r * 2, r * 2);
      }
      g.globalCompositeOperation = "lighter";
      g.lineCap = "round";
      g.lineJoin = "round";
      cracks.forEach((c, i) => {
        const beat = 0.7 + 0.3 * Math.sin(time / 240 + i * 2);
        for (const [w, color, a] of [
          [9, "#ff3c08", 0.22],
          [3.4, "#ff7a1a", 0.6],
          [1.3, "#ffe9a8", 1],
        ] as const) {
          g.globalAlpha = a * beat;
          g.strokeStyle = color;
          g.lineWidth = w * unit;
          g.beginPath();
          c.path.forEach(([x, y], n) =>
            g[n === 0 ? "moveTo" : "lineTo"](left + x * side, y * side)
          );
          g.stroke();
        }
      });
      for (const e of embers) {
        const t = e.age / e.ttl;
        if (e.kind === "fire") {
          const r = e.r * (1 - t * 0.65);
          g.globalAlpha = Math.min(1, t * 8) * (1 - t);
          g.drawImage(
            t < 0.4 ? hot : cool,
            e.x - r,
            e.y - r * 1.5,
            r * 2,
            r * 3
          );
        } else if (e.kind === "spark") {
          g.globalAlpha = 1 - t;
          g.strokeStyle = "#ffd98a";
          g.lineWidth = e.r;
          g.beginPath();
          g.moveTo(e.x, e.y);
          g.lineTo(e.x - e.vx * 0.04, e.y - e.vy * 0.04);
          g.stroke();
        }
      }
    };

    fit();
    // Already alight, not just catching.
    for (let i = 0; i < 30; i++) step(0.04);
    draw(0);
    window.addEventListener("resize", fit);
    if (isReduced) return () => window.removeEventListener("resize", fit);

    let last = performance.now();
    let frame = requestAnimationFrame(function loop(now) {
      frame = requestAnimationFrame(loop);
      if (now - last < FRAME_MS) return;
      step(Math.min(0.08, (now - last) / 1000));
      last = now;
      draw(now);
    });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", fit);
    };
  }, [who, level, isReduced]);

  if (level === 0) return null;
  return (
    <canvas
      ref={ref}
      data-testid={`hp-fire-${who}`}
      data-level={level}
      // safe-area-ok: fire over a picture, nothing touchable
      className="absolute inset-0 h-full w-full"
    />
  );
}
