"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { HEARD_LEVEL } from "@/lib/quiz/client/level";
import { BARS } from "@/lib/quiz/client/wait";

/** What it has heard since it began to listen. */
export type Heard =
  /** This browser can't tell. */
  "unknown" | "nothing_yet" | "quiet" | "voice";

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
const PIECE = 25;
const HALF = 40;
const pieceAt = (i: number) => {
  const x = 6 + i * PIECE;
  const [a, b, c] = [1, 3, 4].map((part) => (part * PIECE) / 8);
  const up = `C${x + a} ${HALF - 46} ${x + b} ${HALF - 46} ${x + c} ${HALF}`;
  const down = `C${x + c + a} ${HALF + 46} ${x + c + b} ${HALF + 46} ${x + PIECE} ${HALF}`;
  return `M${x} ${HALF} ${up} ${down}`;
};

const VIEW = `0 0 ${BARS * PIECE + 12} ${HALF * 2}`;
const PEN = {
  vectorEffect: "non-scaling-stroke",
  strokeLinecap: "round",
} as const;

/** Thinner where the waves are smaller. */
const NIB = "[stroke-width:3] sm:[stroke-width:5]";

/** What they said, as it went up and down, running into him on its left. */
export function StillWave({ voice }: { voice: readonly number[] | null }) {
  return (
    <span aria-hidden="true" className="block w-full overflow-hidden py-2">
      <svg
        data-voice
        viewBox={VIEW}
        preserveAspectRatio="none"
        className="dunno-soak block h-20 w-full overflow-visible sm:h-32"
      >
        {Array.from({ length: BARS }, (_, i) => (
          <path
            key={i}
            {...PEN}
            d={pieceAt(i)}
            transform={`translate(0 ${HALF}) scale(1 ${voice?.[i] ?? 0.4}) translate(0 ${-HALF})`}
            className="fill-none stroke-dunno-line [stroke-width:4]"
          />
        ))}
      </svg>
    </span>
  );
}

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
      viewBox={VIEW}
      aria-hidden="true"
      className={`overflow-visible ${className}`}
    >
      {Array.from({ length: BARS }, (_, i) => (
        <path
          key={i}
          {...PEN}
          d={pieceAt(i)}
          className={`${NIB} origin-[0_40px] fill-none stroke-dunno-soft transition-transform duration-75`}
        />
      ))}
    </svg>
  );
}
