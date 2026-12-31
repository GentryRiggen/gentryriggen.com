"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import type { Gate } from "@/lib/floodgate/types";
import { DISPLAY, FOCUS, Plate } from "./kit";

const STOPS = [
  { gate: 0, name: "Shut" },
  { gate: 1, name: "River" },
  { gate: 2, name: "Flood" },
] as const;

/** How much comes through: a bar, a wave, a wall of them. */
const WAVES = [
  "M6 12h36",
  "M4 12c6-7 12-7 18 0s12 7 22 0",
  "M4 5c6-6 12-6 18 0s12 6 22 0M4 13c6-6 12-6 18 0s12 6 22 0M4 21c6-6 12-6 18 0s12 6 22 0",
] as const;

interface LeverProps {
  gate: Gate;
  onGate: (gate: Gate) => void;
  /** Never pulled on this device: an arrow says which way. */
  hasArrow: boolean;
}

/**
 * The game's one big lever. The handle goes with the finger, the gate goes
 * to the nearest stop at once, and letting go drops the handle into it.
 */
export default function Lever({ gate, onGate, hasArrow }: LeverProps) {
  const track = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLSpanElement>(null);
  const isHeld = useRef(false);

  /** `at`: 0 is shut, 2 a flood, and all there is between. */
  const place = (at: number) =>
    handle.current?.style.setProperty(
      "transform",
      `translateY(${(at / 3) * (track.current?.clientHeight ?? 0)}px)`
    );
  useEffect(() => {
    const put = () => {
      if (!isHeld.current) place(gate);
    };
    put();
    window.addEventListener("resize", put);
    return () => window.removeEventListener("resize", put);
  }, [gate]);

  const follow = (e: PointerEvent) => {
    const box = track.current!.getBoundingClientRect();
    const at = ((e.clientY - box.top) / box.height) * 3 - 0.5;
    place(Math.min(2, Math.max(0, at)));
    const near = Math.min(2, Math.max(0, Math.round(at))) as Gate;
    if (near !== gate) onGate(near);
  };
  const letGo = () => {
    if (!isHeld.current) return;
    isHeld.current = false;
    handle.current?.classList.add("transition-transform");
    place(gate);
  };

  return (
    <div className="relative">
      {hasArrow && (
        <div
          data-testid="lever-arrow"
          className="pointer-events-none absolute top-8 right-full mr-2 flex flex-col items-center"
        >
          <Plate tone="white" className="px-3 pt-1.5 pb-1">
            <span className={`${DISPLAY} text-3xl leading-none`}>Pull</span>
          </Plate>
          <svg
            viewBox="0 0 48 60"
            className="-mt-0.5 h-20 w-14 drop-shadow-[0_3px_5px_rgba(4,12,28,.5)]"
            aria-hidden="true"
          >
            <path
              d="M17 2h14v28h13L24 57 4 30h13z"
              fill="#f8f4e7"
              stroke="#12397f"
              strokeWidth="3.500"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}
      <Plate className="w-[7.25rem] p-2 sm:w-[8.9rem] sm:p-2.5 short:w-[7.25rem] short:p-2">
        <div
          ref={track}
          role="group"
          aria-label="The gate"
          data-testid="lever"
          data-gate={gate}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            isHeld.current = true;
            handle.current?.classList.remove("transition-transform");
            e.currentTarget.setPointerCapture(e.pointerId);
            follow(e);
          }}
          onPointerMove={(e) => {
            if (isHeld.current) follow(e);
          }}
          onPointerUp={letGo}
          onPointerCancel={letGo}
          className="pointer-events-auto relative touch-none cursor-grab active:cursor-grabbing"
        >
          {/* The slot, and the brass that shows how far it is pulled. */}
          <span
            aria-hidden="true"
            className="absolute inset-y-4 left-[1.2rem] w-3.5 rounded-full bg-[#071a3d] shadow-[inset_0_2px_5px_rgba(0,0,0,.8),0_0_0_2px_rgba(248,244,231,.55)] sm:left-[1.65rem] short:!left-[1.2rem]"
          />
          {STOPS.map((stop) => (
            <button
              key={stop.gate}
              type="button"
              aria-pressed={gate === stop.gate}
              data-testid={`gate-${stop.gate}`}
              onClick={() => {
                if (gate !== stop.gate) onGate(stop.gate);
              }}
              className={`flex h-[4.25rem] w-full touch-none flex-col items-center justify-center gap-1 rounded-md pl-14 sm:h-[5.75rem] sm:pl-[4.4rem] short:h-16 short:pl-14 ${FOCUS} ${gate === stop.gate ? "" : "opacity-65"}`}
            >
              <svg
                viewBox="0 0 48 26"
                className="h-4.5 w-8 sm:h-6 sm:w-11 short:h-4.5 short:w-8"
                aria-hidden="true"
              >
                <path
                  d={WAVES[stop.gate]}
                  fill="none"
                  stroke={
                    stop.gate === 2
                      ? "#ffd36b"
                      : stop.gate
                        ? "#9fd6f5"
                        : "currentColor"
                  }
                  strokeWidth={stop.gate ? 4 : 7}
                  strokeLinecap="round"
                />
              </svg>
              <span
                className={`${DISPLAY} text-lg leading-none sm:text-[1.7rem] short:text-lg ${stop.gate === 2 ? "text-[#ffd36b]" : ""}`}
              >
                {stop.name}
              </span>
            </button>
          ))}
          <span
            ref={handle}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 grid h-1/3 w-[3.3rem] place-items-center duration-150 ease-out motion-reduce:transition-none sm:w-[4.2rem] short:w-[3.3rem]"
          >
            <svg viewBox="0 0 56 44" className="w-full overflow-visible">
              <defs>
                <linearGradient id="fg-brass" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#fff0b8" />
                  <stop offset=".32" stopColor="#efb94a" />
                  <stop offset=".7" stopColor="#b87a1c" />
                  <stop offset="1" stopColor="#7d4e0e" />
                </linearGradient>
              </defs>
              <rect
                x="2"
                y="9"
                width="52"
                height="28"
                rx="14"
                fill="#040c1c"
                opacity=".45"
              />
              <rect
                x="1"
                y="5"
                width="54"
                height="28"
                rx="14"
                fill="url(#fg-brass)"
                stroke="#5a3809"
                strokeWidth="1.500"
              />
              <path
                d="M13 9v20M20 9v20M36 9v20M43 9v20"
                stroke="#6d430c"
                strokeWidth="1.800"
                opacity=".55"
              />
              <path
                d="M11 10.500h34"
                stroke="#fffbe6"
                strokeWidth="2.600"
                strokeLinecap="round"
                opacity=".85"
              />
              <circle cx="28" cy="19" r="4.500" fill="#7d4e0e" />
              <circle cx="27.300" cy="18" r="2.800" fill="#ffe6a1" />
            </svg>
          </span>
        </div>
      </Plate>
    </div>
  );
}
