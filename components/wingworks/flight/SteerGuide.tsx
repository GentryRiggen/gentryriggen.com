"use client";

import { useEffect, useRef } from "react";
import { FULL_PX, type Steering } from "./useSteering";

interface SteerGuideProps {
  steering: Steering;
  paused: boolean;
}

/**
 * A quiet ring where the steering finger went down and a dot that follows
 * it (held to the ring's edge, where steering is full), so a child can see
 * how far they are pushing. Nothing shows with no finger down.
 */
export default function SteerGuide({ steering, paused }: SteerGuideProps) {
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (paused) return;
    const ringEl = ring.current;
    const dotEl = dot.current;
    let frame = 0;
    const tick = () => {
      frame = 0;
      const t = steering.touch();
      const r = ring.current;
      const d = dot.current;
      if (!t) {
        // Nothing down: hide, and stop looping until the next press.
        if (r) r.style.opacity = "0";
        if (d) d.style.opacity = "0";
        return;
      }
      if (r && d) {
        let dx = t.x - t.x0;
        let dy = t.y - t.y0;
        const k = Math.max(Math.abs(dx), Math.abs(dy)) / FULL_PX;
        if (k > 1) {
          dx /= k;
          dy /= k;
        }
        r.style.opacity = "1";
        d.style.opacity = "1";
        r.style.transform = `translate3d(${t.x0 - FULL_PX}px, ${t.y0 - FULL_PX}px, 0)`;
        d.style.transform = `translate3d(${t.x0 + dx - 14}px, ${t.y0 + dy - 14}px, 0)`;
      }
      frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    window.addEventListener("pointerdown", wake, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", wake);
      if (frame) cancelAnimationFrame(frame);
      if (ringEl) ringEl.style.opacity = "0";
      if (dotEl) dotEl.style.opacity = "0";
    };
  }, [steering, paused]);
  return (
    // safe-area-ok: a picture that follows the finger, nothing to touch.
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      <div
        ref={ring}
        className="absolute top-0 left-0 size-40 rounded-[28px] border-2 border-white/70 bg-white/10 opacity-0 shadow-[0_4px_18px_rgba(20,40,70,0.12)] transition-opacity duration-150"
      />
      <div
        ref={dot}
        className="absolute top-0 left-0 size-7 rounded-full bg-white/90 opacity-0 shadow-[0_3px_10px_rgba(20,40,70,0.25)] ring-2 ring-[#2f7fd8]/60 transition-opacity duration-150"
      />
    </div>
  );
}
