"use client";

import { useRef } from "react";
import { FOCUS, GLOW } from "../../ui/style";

interface DialProps {
  /** A hand is on it, or has let go. */
  onGrip: (isOn: boolean) => void;
  /** Turned by so much, in radians. */
  onTurn: (by: number) => void;
}

/** So far along it is one turn of the head. Slower than a finger on you. */
const RADIANS = 0.0085;
const STEP = 10;
const NUDGE = 0.035;

/**
 * Turns you, by a hair or all the way round: a strip with notches, like the
 * edge of a coin, that runs under your thumb.
 */
export default function Dial({ onGrip, onTurn }: DialProps) {
  const notches = useRef<SVGGElement>(null);
  const held = useRef<{ id: number; x: number } | null>(null);
  const run = useRef(0);

  const roll = (dx: number) => {
    run.current = (((run.current + dx) % STEP) + STEP) % STEP;
    notches.current?.setAttribute("transform", `translate(${run.current} 0)`);
  };
  const letGo = (e: React.PointerEvent) => {
    if (held.current?.id !== e.pointerId) return;
    held.current = null;
    onGrip(false);
  };
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Turn"
      aria-valuenow={0}
      aria-valuetext="Turn left or right"
      data-testid="dial"
      onPointerDown={(e) => {
        if (held.current) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        held.current = { id: e.pointerId, x: e.clientX };
        onGrip(true);
      }}
      onPointerMove={(e) => {
        const h = held.current;
        if (h?.id !== e.pointerId) return;
        const dx = e.clientX - h.x;
        h.x = e.clientX;
        if (!dx) return;
        roll(dx);
        onTurn(dx * RADIANS);
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onKeyDown={(e) => {
        const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!way) return;
        e.preventDefault();
        e.stopPropagation();
        roll(way * 4);
        onTurn(way * NUDGE);
      }}
      className={`pointer-events-auto relative h-16 w-56 cursor-ew-resize touch-none text-[#fbf0d9] max-lg:w-44 max-sm:w-40 ${GLOW} ${FOCUS}`}
    >
      <svg
        viewBox="0 0 220 64"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="size-full"
      >
        <defs>
          <linearGradient id="dial-fade">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset=".3" stopColor="#fff" stopOpacity=".85" />
            <stop offset=".7" stopColor="#fff" stopOpacity=".85" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id="dial-mask">
            <rect width="220" height="64" fill="url(#dial-fade)" />
          </mask>
        </defs>
        <g mask="url(#dial-mask)">
          <g ref={notches}>
            {Array.from({ length: 25 }, (_, i) => (
              <path
                key={i}
                d={`M${(i - 1) * STEP} 41v14`}
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            ))}
          </g>
          <path d="M0 59H220" stroke="#ffcf7a" strokeWidth="1.5" opacity=".8" />
        </g>
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M90 29a21 9 0 1 1 40 0M84 23l6 7 7-5M136 23l-6 7-7-5" />
        </g>
      </svg>
    </div>
  );
}
