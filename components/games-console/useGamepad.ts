"use client";

import { useEffect, useEffectEvent } from "react";

export type PadPress =
  "left" | "right" | "up" | "down" | "a" | "b" | "y" | "lb" | "rb";

/** The standard mapping's buttons. */
const BUTTONS: readonly (readonly [number, PadPress])[] = [
  [0, "a"],
  [1, "b"],
  [3, "y"],
  [4, "lb"],
  [5, "rb"],
  [12, "up"],
  [13, "down"],
  [14, "left"],
  [15, "right"],
];

const REPEAT_AFTER_MS = 380;
const REPEAT_MS = 130;
const ARROWS: readonly PadPress[] = ["left", "right", "up", "down"];

function pressedOn(pad: Gamepad): PadPress[] {
  const out = BUTTONS.filter(([i]) => pad.buttons[i]?.pressed).map(
    ([, press]) => press
  );
  const [x = 0, y = 0] = pad.axes;
  if (x < -0.6) out.push("left");
  if (x > 0.6) out.push("right");
  if (y < -0.6) out.push("up");
  if (y > 0.6) out.push("down");
  return out;
}

/** Game controllers: looked at each frame, but only while one is there. */
export function useGamepad(onPress: (press: PadPress) => void): void {
  const press = useEffectEvent(onPress);
  useEffect(() => {
    if (typeof navigator.getGamepads !== "function") return;
    let frame = 0;
    /** When each held button may next count. */
    const held = new Map<PadPress, number>();
    const look = (now: number) => {
      const pads = navigator.getGamepads().filter((p) => p?.connected);
      if (pads.length === 0) {
        frame = 0;
        return;
      }
      const down = new Set(pads.flatMap((p) => (p ? pressedOn(p) : [])));
      for (const button of held.keys())
        if (!down.has(button)) held.delete(button);
      for (const button of down) {
        const next = held.get(button);
        if (next !== undefined && (now < next || !ARROWS.includes(button)))
          continue;
        held.set(
          button,
          now + (next === undefined ? REPEAT_AFTER_MS : REPEAT_MS)
        );
        press(button);
      }
      frame = requestAnimationFrame(look);
    };
    const start = () => {
      if (!frame) frame = requestAnimationFrame(look);
    };
    start();
    window.addEventListener("gamepadconnected", start);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("gamepadconnected", start);
    };
  }, []);
}
