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

/**
 * Their own voice, bouncing along. The bars are the real microphone: talking
 * moves them and nothing else does. It moves even with less motion asked for,
 * as it is the answer to "can you hear me?".
 */
export default function Wave({ level }: { level: () => number | null }) {
  const box = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const bars = Array.from(box.current?.children ?? []) as HTMLElement[];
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
    <span
      ref={box}
      data-wave
      aria-hidden="true"
      className="flex h-16 min-w-0 flex-1 items-center gap-1 sm:h-20 sm:gap-1.5"
    >
      {Array.from({ length: BARS }, (_, i) => (
        <span
          key={i}
          className="h-full flex-1 rounded-full bg-dunno-ink transition-transform duration-75"
        />
      ))}
    </span>
  );
}
