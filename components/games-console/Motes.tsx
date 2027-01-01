"use client";

import { useEffect, useRef } from "react";
import type { MoteSpec } from "@/lib/games-console/catalog";

interface MotesProps {
  spec: MoteSpec;
  isMoving: boolean;
}

interface Mote {
  x: number;
  y: number;
  r: number;
  color: string;
  depth: number;
  phase: number;
  vx: number;
  vy: number;
}

/** How far the pointer pushes them, px. */
const REACH = 130;

/**
 * What is in the air of each game: rain, bubbles, pollen, sparks. They drift
 * in front of the picture and make way for the pointer.
 */
export default function Motes({ spec, isMoving }: MotesProps) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx || !isMoving) return;
    let frame = 0;
    let last = 0;
    let width = 0;
    let height = 0;
    let motes: Mote[] = [];
    const pointer = { x: -1e4, y: -1e4 };

    const resize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      width = el.clientWidth;
      height = el.clientHeight;
      el.width = Math.round(width * scale);
      el.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      const share = Math.min(1, (width * height) / (1440 * 900));
      const [min, max] = spec.size;
      motes = Array.from(
        { length: Math.round(spec.count * Math.max(0.35, share)) },
        (_, i) => {
          const depth = 0.35 + Math.random() * 0.65;
          return {
            x: Math.random() * width,
            y: Math.random() * height,
            r: min + (max - min) * depth * Math.random(),
            color: spec.colors[i % spec.colors.length],
            depth,
            phase: Math.random() * Math.PI * 2,
            vx: 0,
            vy: 0,
          };
        }
      );
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      ctx.clearRect(0, 0, width, height);
      const [dx, dy] = spec.drift;
      const length = Math.hypot(dx, dy) || 1;
      for (const m of motes) {
        const ax = m.x - pointer.x;
        const ay = m.y - pointer.y;
        const near = Math.hypot(ax, ay);
        if (near < REACH && near > 0) {
          const push = (1 - near / REACH) * 900 * dt;
          m.vx += (ax / near) * push;
          m.vy += (ay / near) * push;
        }
        m.vx *= 1 - Math.min(1, 2.4 * dt);
        m.vy *= 1 - Math.min(1, 2.4 * dt);
        const sway = Math.cos(now / 1400 + m.phase) * spec.sway;
        m.x += (dx * m.depth + sway + m.vx) * dt;
        m.y += (dy * m.depth + m.vy) * dt;
        const edge = 40;
        if (m.x < -edge) m.x = width + edge;
        if (m.x > width + edge) m.x = -edge;
        if (m.y < -edge) m.y = height + edge;
        if (m.y > height + edge) m.y = -edge;

        ctx.globalAlpha =
          m.depth * (0.45 + 0.25 * Math.sin(now / 900 + m.phase));
        ctx.beginPath();
        if (spec.shape === "dot") {
          ctx.fillStyle = m.color;
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = m.color;
          ctx.lineWidth = 1.2;
          if (spec.shape === "ring") ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          else {
            ctx.moveTo(m.x - (dx / length) * m.r, m.y - (dy / length) * m.r);
            ctx.lineTo(m.x + (dx / length) * m.r, m.y + (dy / length) * m.r);
          }
          ctx.stroke();
        }
      }
      frame = requestAnimationFrame(draw);
    };

    const start = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (document.visibilityState === "visible")
        frame = requestAnimationFrame(draw);
    };
    const move = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    };
    resize();
    start();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("visibilitychange", start);
    return () => {
      cancelAnimationFrame(frame);
      ctx.clearRect(0, 0, width, height);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", start);
    };
  }, [spec, isMoving]);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
    />
  );
}
