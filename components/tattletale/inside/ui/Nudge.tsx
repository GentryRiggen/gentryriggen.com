"use client";

import { useEffect, useRef } from "react";
import { FOCUS, GLOW } from "../../ui/style";

interface NudgeProps {
  onNudge: (x: number, y: number) => void;
}

const WAYS = [
  ["up", "Back a hair", 0, -1, "top-0 left-1/2 -translate-x-1/2", "rotate-90"],
  ["left", "Left a hair", -1, 0, "left-0 top-1/2 -translate-y-1/2", ""],
  [
    "right",
    "Right a hair",
    1,
    0,
    "right-0 top-1/2 -translate-y-1/2",
    "rotate-180",
  ],
  [
    "down",
    "Nearer a hair",
    0,
    1,
    "bottom-0 left-1/2 -translate-x-1/2",
    "-rotate-90",
  ],
] as const;

const WAIT_MS = 320;
const AGAIN_MS = 55;

/** Four small steps, each no more than a hair: held down, it goes on. */
export default function Nudge({ onNudge }: NudgeProps) {
  const timer = useRef(0);
  const stop = () => window.clearTimeout(timer.current);
  useEffect(() => stop, []);
  const go = (x: number, y: number) => {
    stop();
    onNudge(x, y);
    const again = () => {
      onNudge(x, y);
      timer.current = window.setTimeout(again, AGAIN_MS);
    };
    timer.current = window.setTimeout(again, WAIT_MS);
  };
  return (
    <div
      className="pointer-events-none relative size-40 max-sm:size-36 short:size-34"
      data-testid="nudge"
    >
      <span className="absolute top-1/2 left-1/2 size-1.5 -translate-1/2 rounded-full bg-[#ffcf7a] shadow-[0_0_8px_2px_rgba(255,190,90,.6)]" />
      {WAYS.map(([id, label, x, y, at, turn]) => (
        <button
          key={id}
          type="button"
          data-testid={`nudge-${id}`}
          aria-label={label}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            go(x, y);
          }}
          onPointerUp={stop}
          onPointerCancel={stop}
          onLostPointerCapture={stop}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            onNudge(x, y);
          }}
          className={`pointer-events-auto absolute ${at} grid size-14 cursor-pointer touch-none place-items-center text-[#fbf0d9] transition-[scale] duration-100 active:scale-85 motion-reduce:transition-none short:size-12 ${GLOW} ${FOCUS}`}
        >
          <svg
            viewBox="0 0 32 32"
            aria-hidden="true"
            className={`size-9 ${turn}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 8l-8 8 8 8" />
          </svg>
        </button>
      ))}
    </div>
  );
}
