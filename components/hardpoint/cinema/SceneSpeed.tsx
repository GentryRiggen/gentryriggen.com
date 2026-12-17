"use client";

import { TEXT_BUTTON } from "../menu/look";
import { nextSceneSpeed, useSceneSpeed } from "./speed";

interface SceneSpeedProps {
  /**
   * Only the corner is the button, top right: a scene with more to tap,
   * which passes the taps between them on itself (`tapForSpeed`).
   */
  isCorner?: boolean;
}

/**
 * Tap a scene to play it faster (0.62.0): the whole picture is the button,
 * with the speed in its top left corner, across from Skip. It lies over the
 * picture and under Skip.
 */
export default function SceneSpeed({ isCorner = false }: SceneSpeedProps) {
  const speed = useSceneSpeed();
  const place = "absolute top-[max(0.5rem,env(safe-area-inset-top))]";
  const look = `${TEXT_BUTTON} ${speed === 1 ? "text-white/70" : "text-white"} flex min-h-11 min-w-11 items-center px-2 text-base font-medium tabular-nums hp-big:min-h-12 hp-big:text-lg`;
  const common = {
    type: "button" as const,
    "data-testid": "hp-scene-speed",
    "data-speed": speed,
    "aria-label": `Playing at ${speed} times speed. Change speed`,
    onClick: nextSceneSpeed,
  };
  if (isCorner) {
    return (
      <button
        {...common}
        className={`${place} right-[max(0.5rem,env(safe-area-inset-right))] z-10 justify-end ${look}`}
      >
        {speed}×
      </button>
    );
  }
  return (
    <button
      {...common}
      // safe-area-ok: the whole picture is the button; its label pads itself
      className="absolute inset-0 z-[5] h-full w-full touch-manipulation [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white/60"
    >
      <span
        aria-hidden="true"
        className={`${place} left-[max(0.5rem,env(safe-area-inset-left))] ${look}`}
      >
        {speed}×
      </span>
    </button>
  );
}
