"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { HEARD_LEVEL } from "@/lib/quiz/client/level";

/** What it has heard since it began to listen. */
export type Heard =
  /** This browser can't tell. */
  "unknown" | "nothing_yet" | "quiet" | "voice";

const BARS = 16;
const STEP_MS = 55;
/** This many steps of talking are a voice, and not a knock on the table. */
const VOICE_STEPS = 3;
/** Nothing for this long, and they are told. */
const QUIET_MS = 3_000;
const LOWEST = 0.08;

/** Follows the microphone for as long as it is listening. */
export function useHeard(
  level: () => number | null,
  isListening: boolean
): Heard {
  const [heard, setHeard] = useState<Heard>("unknown");
  useEffect(() => {
    if (!isListening) return;
    let voice = 0;
    let quietMs = 0;
    const timer = setInterval(() => {
      const now = level();
      // It can't tell, so it never says that it hears nothing.
      if (now === null) return;
      setHeard((was) => (was === "unknown" ? "nothing_yet" : was));
      if (now >= HEARD_LEVEL) voice += 1;
      else quietMs += STEP_MS;
      if (voice >= VOICE_STEPS) {
        clearInterval(timer);
        setHeard("voice");
      } else if (quietMs >= QUIET_MS) {
        setHeard("quiet");
      }
    }, STEP_MS);
    return () => {
      clearInterval(timer);
      setHeard("unknown");
    };
  }, [level, isListening]);
  return heard;
}

/** One piece of the scribble: up, and down again, about its middle. */
const PIECE = 16;
const HALF = 40;
const pieceAt = (i: number) => {
  const x = 6 + i * PIECE;
  return `M${x} ${HALF} C${x + 2} ${HALF - 46} ${x + 6} ${HALF - 46} ${x + 8} ${HALF} C${x + 10} ${HALF + 46} ${x + 14} ${HALF + 46} ${x + PIECE} ${HALF}`;
};

/**
 * Their own voice, scribbled by his pen. It is the real microphone: talking
 * moves it and nothing else does. It moves even with less motion asked for, as
 * it is the answer to "can you hear me?".
 */
export default function Wave({
  level,
  className = "",
}: {
  level: () => number | null;
  className?: string;
}) {
  const box = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const bars = Array.from(box.current?.children ?? []) as SVGElement[];
    const past = bars.map(() => LOWEST);
    const draw = () =>
      bars.forEach((bar, i) => {
        bar.style.transform = `scaleY(${past[i].toFixed(3)})`;
      });
    draw();
    const timer = setInterval(() => {
      past.push(Math.max(LOWEST, level() ?? LOWEST));
      past.shift();
      draw();
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [level]);
  return (
    <svg
      ref={box}
      data-wave
      viewBox={`0 0 ${BARS * PIECE + 12} ${HALF * 2}`}
      aria-hidden="true"
      className={`overflow-visible ${className}`}
    >
      {Array.from({ length: BARS }, (_, i) => (
        <path
          key={i}
          d={pieceAt(i)}
          vectorEffect="non-scaling-stroke"
          className="origin-[0_40px] fill-none stroke-dunno-ink transition-transform duration-75"
          strokeWidth="7"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}
